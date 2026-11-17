import { Router, Request, Response } from 'express';
import { OrderStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { emitOrderCreated, emitOrderStatusUpdated, emitWaiterOrderReady } from '../lib/socket';

const router = Router();

// POST /api/orders (Public diner order submission)
router.post('/', async (req: Request, res: Response) => {
  try {
    const { tableToken, items, idempotencyKey } = req.body;

    if (!tableToken) {
      return res.status(400).json({ error: 'tableToken is required.' });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'At least one menu item is required.' });
    }

    // 1. Check idempotency (prevent duplicate submissions on flaky 4G)
    if (idempotencyKey) {
      const existingOrder = await prisma.order.findUnique({
        where: { idempotencyKey },
        include: {
          table: true,
          items: { include: { menuItem: true } },
        },
      });
      if (existingOrder) {
        return res.status(200).json({
          success: true,
          message: 'Order already processed (idempotent replay).',
          order: existingOrder,
        });
      }
    }

    // 2. Validate Table
    const table = await prisma.table.findUnique({
      where: { qrToken: tableToken },
    });

    if (!table || !table.isActive) {
      return res.status(404).json({ error: 'Valid active table not found.' });
    }

    // 3. Fetch Menu Items to calculate price securely on server
    const menuItemIds = items.map((i: any) => i.menuItemId);
    const dbMenuItems = await prisma.menuItem.findMany({
      where: { id: { in: menuItemIds } },
    });

    const itemMap = new Map(dbMenuItems.map((item) => [item.id, item]));

    let calculatedTotal = 0;
    const orderItemsData = [];

    for (const item of items) {
      const dbItem = itemMap.get(item.menuItemId);
      if (!dbItem) {
        return res.status(400).json({ error: `Menu item with ID ${item.menuItemId} does not exist.` });
      }
      if (!dbItem.isAvailable) {
        return res.status(400).json({ error: `Dish "${dbItem.name}" is currently sold out!` });
      }

      const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
      const linePrice = dbItem.priceInr * qty;
      calculatedTotal += linePrice;

      orderItemsData.push({
        menuItemId: dbItem.id,
        quantity: qty,
        notes: item.notes ? String(item.notes).trim() : null,
        priceInr: dbItem.priceInr,
      });
    }

    // 4. ACID Database Commit First (Guaranteed Order Delivery)
    const newOrder = await prisma.order.create({
      data: {
        tableId: table.id,
        totalInr: calculatedTotal,
        idempotencyKey: idempotencyKey || null,
        status: OrderStatus.PENDING,
        items: {
          create: orderItemsData,
        },
      },
      include: {
        table: true,
        items: {
          include: {
            menuItem: true,
          },
        },
      },
    });

    console.log(`✅ [Order Created] #${newOrder.id.slice(0, 8)} for Table ${table.tableNumber} - Total: ₹${newOrder.totalInr}`);

    // 5. Broadcast Socket.IO Events
    emitOrderCreated(newOrder);

    res.status(201).json({
      success: true,
      order: newOrder,
    });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ error: 'Failed to place order. Database transaction failed.' });
  }
});

// GET /api/orders/active (KDS, Waiter, and Admin live queue sync)
router.get('/active', async (_req: Request, res: Response) => {
  try {
    const activeOrders = await prisma.order.findMany({
      where: {
        status: {
          in: [OrderStatus.PENDING, OrderStatus.PREPARING, OrderStatus.READY],
        },
      },
      orderBy: {
        createdAt: 'asc', // FIFO (Oldest first for kitchen urgency)
      },
      include: {
        table: true,
        items: {
          include: {
            menuItem: true,
          },
        },
      },
    });

    res.json({
      success: true,
      orders: activeOrders,
    });
  } catch (error) {
    console.error('Error fetching active orders:', error);
    res.status(500).json({ error: 'Failed to fetch active orders.' });
  }
});

// GET /api/orders/:id (Customer Live Tracker)
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: {
        table: true,
        items: {
          include: {
            menuItem: true,
          },
        },
      },
    });

    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    res.json({
      success: true,
      order,
    });
  } catch (error) {
    console.error('Error fetching order details:', error);
    res.status(500).json({ error: 'Failed to fetch order.' });
  }
});

// PATCH /api/orders/:id/status (Transition status: PREPARING, READY, SERVED, CANCELLED)
router.patch('/:id/status', async (req: Request, res: Response) => {
  try {
    const { status } = req.body;

    if (!status || !Object.values(OrderStatus).includes(status)) {
      return res.status(400).json({
        error: `Invalid status. Valid values: ${Object.values(OrderStatus).join(', ')}`,
      });
    }

    const updatedOrder = await prisma.order.update({
      where: { id: req.params.id },
      data: { status },
      include: {
        table: true,
        items: {
          include: {
            menuItem: true,
          },
        },
      },
    });

    const statusPayload = {
      orderId: updatedOrder.id,
      tableId: updatedOrder.tableId,
      tableNumber: updatedOrder.table.tableNumber,
      status: updatedOrder.status,
      updatedAt: updatedOrder.updatedAt.toISOString(),
    };

    // Broadcast status update to diner room & kitchen & admin
    emitOrderStatusUpdated(statusPayload);

    // If order became READY, alert the waiters!
    if (status === OrderStatus.READY) {
      emitWaiterOrderReady(updatedOrder);
    }

    res.json({
      success: true,
      order: updatedOrder,
    });
  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(500).json({ error: 'Failed to update order status.' });
  }
});

export default router;
