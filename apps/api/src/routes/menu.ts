import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';

const router = Router();

// GET /api/menu?table={token}
router.get('/', async (req: Request, res: Response) => {
  try {
    const tableToken = req.query.table as string;

    if (!tableToken) {
      return res.status(400).json({ error: 'Table token query parameter (?table=...) is required.' });
    }

    // 1. Verify Table
    const table = await prisma.table.findUnique({
      where: { qrToken: tableToken },
    });

    if (!table) {
      return res.status(404).json({ error: `Table with token "${tableToken}" not found.` });
    }

    if (!table.isActive) {
      return res.status(403).json({ error: `Table ${table.tableNumber} is currently marked inactive.` });
    }

    // 2. Fetch Active Categories with available items
    const categories = await prisma.menuCategory.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: {
        items: {
          orderBy: { name: 'asc' },
        },
      },
    });

    res.json({
      success: true,
      table: {
        id: table.id,
        tableNumber: table.tableNumber,
        qrToken: table.qrToken,
      },
      categories,
    });
  } catch (error) {
    console.error('Error fetching menu:', error);
    res.status(500).json({ error: 'Failed to fetch menu items.' });
  }
});

export default router;
