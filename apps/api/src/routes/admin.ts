import { Router, Request, Response } from 'express';
import QRCode from 'qrcode';
import { prisma } from '../lib/prisma';
import { authenticate, authorizeRoles } from '../middleware/auth';
import { StaffRole } from '@prisma/client';

const router = Router();

// Protect all admin routes with JWT and ADMIN role
router.use(authenticate);
router.use(authorizeRoles(StaffRole.ADMIN));

// 1. GET /api/admin/tables (List tables + generate QR code Data URLs)
router.get('/tables', async (_req: Request, res: Response) => {
  try {
    const tables = await prisma.table.findMany({
      orderBy: { tableNumber: 'asc' },
      include: {
        _count: {
          select: { orders: true },
        },
      },
    });

    const webBaseUrl = process.env.CORS_ORIGIN || 'http://localhost:3000';

    // Generate high-res QR codes for each table
    const tablesWithQRs = await Promise.all(
      tables.map(async (table) => {
        const qrUrl = `${webBaseUrl}/menu?table=${table.qrToken}`;
        const qrDataUrl = await QRCode.toDataURL(qrUrl, {
          width: 400,
          margin: 2,
          color: {
            dark: '#1A1A1A',
            light: '#FFFFFF',
          },
        });
        const qrSvg = await QRCode.toString(qrUrl, {
          type: 'svg',
          margin: 2,
          color: {
            dark: '#1A1A1A',
            light: '#FFFFFF',
          },
        });

        return {
          ...table,
          targetUrl: qrUrl,
          qrDataUrl,
          qrSvg,
        };
      })
    );

    res.json({ success: true, tables: tablesWithQRs });
  } catch (error) {
    console.error('Error fetching tables:', error);
    res.status(500).json({ error: 'Failed to fetch tables.' });
  }
});

// POST /api/admin/tables (Add new table)
router.post('/tables', async (req: Request, res: Response) => {
  try {
    const { tableNumber } = req.body;
    if (!tableNumber) {
      return res.status(400).json({ error: 'tableNumber is required.' });
    }

    const cleanNumber = String(tableNumber).trim().toUpperCase();
    const qrToken = cleanNumber.startsWith('T') ? cleanNumber : `T${cleanNumber}`;

    const existing = await prisma.table.findFirst({
      where: {
        OR: [{ tableNumber: cleanNumber }, { qrToken }],
      },
    });

    if (existing) {
      return res.status(400).json({ error: `Table "${cleanNumber}" already exists.` });
    }

    const newTable = await prisma.table.create({
      data: {
        tableNumber: cleanNumber,
        qrToken,
        isActive: true,
      },
    });

    res.status(201).json({ success: true, table: newTable });
  } catch (error) {
    console.error('Error creating table:', error);
    res.status(500).json({ error: 'Failed to create table.' });
  }
});

// PATCH /api/admin/tables/:id/toggle (Toggle active state)
router.patch('/tables/:id/toggle', async (req: Request, res: Response) => {
  try {
    const table = await prisma.table.findUnique({
      where: { id: req.params.id },
    });
    if (!table) return res.status(404).json({ error: 'Table not found.' });

    const updated = await prisma.table.update({
      where: { id: req.params.id },
      data: { isActive: !table.isActive },
    });

    res.json({ success: true, table: updated });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update table.' });
  }
});

// 2. MENU MANAGEMENT
// GET /api/admin/menu (All categories and menu items)
router.get('/menu', async (_req: Request, res: Response) => {
  try {
    const categories = await prisma.menuCategory.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        items: {
          orderBy: { name: 'asc' },
        },
      },
    });

    res.json({ success: true, categories });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch menu.' });
  }
});

// POST /api/admin/categories
router.post('/categories', async (req: Request, res: Response) => {
  try {
    const { name, sortOrder } = req.body;
    if (!name) return res.status(400).json({ error: 'Category name is required.' });

    const category = await prisma.menuCategory.create({
      data: {
        name: name.trim(),
        sortOrder: parseInt(sortOrder, 10) || 0,
      },
    });
    res.status(201).json({ success: true, category });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create category.' });
  }
});

// POST /api/admin/menu-items (Create or Update menu item)
router.post('/menu-items', async (req: Request, res: Response) => {
  try {
    const { id, categoryId, name, description, priceInr, isVeg, isAvailable, imageUrl } = req.body;

    if (!categoryId || !name || priceInr === undefined) {
      return res.status(400).json({ error: 'categoryId, name, and priceInr are required.' });
    }

    if (id) {
      // Update existing
      const updated = await prisma.menuItem.update({
        where: { id },
        data: {
          categoryId,
          name: name.trim(),
          description: description?.trim() || null,
          priceInr: parseFloat(priceInr),
          isVeg: Boolean(isVeg),
          isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : true,
          imageUrl: imageUrl?.trim() || null,
        },
      });
      return res.json({ success: true, item: updated });
    }

    // Create new
    const created = await prisma.menuItem.create({
      data: {
        categoryId,
        name: name.trim(),
        description: description?.trim() || null,
        priceInr: parseFloat(priceInr),
        isVeg: Boolean(isVeg),
        isAvailable: isAvailable !== undefined ? Boolean(isAvailable) : true,
        imageUrl: imageUrl?.trim() || null,
      },
    });

    res.status(201).json({ success: true, item: created });
  } catch (error) {
    console.error('Error saving menu item:', error);
    res.status(500).json({ error: 'Failed to save menu item.' });
  }
});

// PATCH /api/admin/menu-items/:id/stock (Instant 1-Tap Out-of-Stock Toggle)
router.patch('/menu-items/:id/stock', async (req: Request, res: Response) => {
  try {
    const item = await prisma.menuItem.findUnique({
      where: { id: req.params.id },
    });
    if (!item) return res.status(404).json({ error: 'Menu item not found.' });

    const updated = await prisma.menuItem.update({
      where: { id: req.params.id },
      data: { isAvailable: !item.isAvailable },
    });

    console.log(`📦 Stock toggled for "${item.name}": ${updated.isAvailable ? 'IN STOCK' : 'OUT OF STOCK'}`);
    res.json({ success: true, item: updated });
  } catch (error) {
    res.status(500).json({ error: 'Failed to toggle stock status.' });
  }
});

// DELETE /api/admin/menu-items/:id
router.delete('/menu-items/:id', async (req: Request, res: Response) => {
  try {
    await prisma.menuItem.delete({
      where: { id: req.params.id },
    });
    res.json({ success: true, message: 'Item deleted successfully.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete menu item.' });
  }
});

// GET /api/admin/orders (Live floor orders list)
router.get('/orders', async (_req: Request, res: Response) => {
  try {
    const orders = await prisma.order.findMany({
      take: 50,
      orderBy: { createdAt: 'desc' },
      include: {
        table: true,
        items: {
          include: { menuItem: true },
        },
      },
    });
    res.json({ success: true, orders });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch floor orders.' });
  }
});

export default router;
