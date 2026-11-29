import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';
import {
  AppDatabase,
  BillCalculation,
  MenuItem,
  Order,
  OrderItem,
  OrderStatus,
  PaymentSession,
  PaymentStatus,
  RestaurantSettings,
  StaffMember,
  TableInfo,
  UpiAccount,
} from './types';
import { broadcastPosEvent } from './events';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'restaurant.db');
const BACKUP_DIR = path.join(DB_DIR, 'backups');

// Global database instance singleton
const globalForDb = globalThis as unknown as { sqliteDbInstance?: Database.Database; backupInitialized?: boolean };

function getDbInstance(): Database.Database {
  if (globalForDb.sqliteDbInstance) {
    return globalForDb.sqliteDbInstance;
  }

  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }

  const db = new Database(DB_FILE);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  initSchema(db);

  if (!globalForDb.backupInitialized) {
    globalForDb.backupInitialized = true;
    try {
      createRollingDatabaseBackup(db);
    } catch (e) {
      console.warn('Initial rolling backup warning:', e);
    }
  }

  if (process.env.NODE_ENV !== 'production') {
    globalForDb.sqliteDbInstance = db;
  }
  return db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS restaurant_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT NOT NULL,
      upi_id TEXT NOT NULL,
      gst_percentage REAL NOT NULL DEFAULT 5.0,
      address TEXT NOT NULL,
      admin_pin TEXT NOT NULL DEFAULT '1234'
    );

    CREATE TABLE IF NOT EXISTS upi_accounts (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      vpa TEXT NOT NULL,
      daily_limit REAL DEFAULT 0,
      is_default INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS tables (
      table_number INTEGER PRIMARY KEY,
      status TEXT NOT NULL DEFAULT 'available',
      waiter_called INTEGER NOT NULL DEFAULT 0,
      bill_requested INTEGER NOT NULL DEFAULT 0,
      current_bill REAL NOT NULL DEFAULT 0,
      payment_status TEXT NOT NULL DEFAULT 'unpaid',
      active_utr TEXT,
      payment_expires_at TEXT,
      upi_vpa_used TEXT,
      rejection_reason TEXT
    );

    CREATE TABLE IF NOT EXISTS menu_items (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      price REAL NOT NULL,
      is_veg INTEGER NOT NULL DEFAULT 1,
      description TEXT,
      is_bestseller INTEGER NOT NULL DEFAULT 0,
      in_stock INTEGER NOT NULL DEFAULT 1,
      image_url TEXT
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      table_number INTEGER NOT NULL,
      cooking_instructions TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      payment_status TEXT NOT NULL DEFAULT 'unpaid',
      utr_number TEXT,
      upi_vpa_used TEXT,
      payment_expires_at TEXT,
      total_amount REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      menu_item_id TEXT NOT NULL,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      quantity INTEGER NOT NULL,
      is_veg INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS staff_members (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      phone TEXT,
      is_on_duty INTEGER NOT NULL DEFAULT 1
    );
  `);

  // Migrate tables if existing database didn't have payment columns
  try {
    db.exec(`
      ALTER TABLE tables ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'unpaid';
      ALTER TABLE tables ADD COLUMN active_utr TEXT;
      ALTER TABLE tables ADD COLUMN payment_expires_at TEXT;
      ALTER TABLE tables ADD COLUMN upi_vpa_used TEXT;
      ALTER TABLE tables ADD COLUMN rejection_reason TEXT;
    `);
  } catch {
    // Columns already exist
  }

  try {
    db.exec(`
      ALTER TABLE orders ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'unpaid';
      ALTER TABLE orders ADD COLUMN utr_number TEXT;
      ALTER TABLE orders ADD COLUMN upi_vpa_used TEXT;
      ALTER TABLE orders ADD COLUMN payment_expires_at TEXT;
    `);
  } catch {
    // Columns already exist
  }

  // Check if initial seeding is needed
  const settingsCount = (db.prepare('SELECT COUNT(*) as count FROM restaurant_settings').get() as { count: number }).count;
  if (settingsCount === 0) {
    seedInitialData(db);
  }

  // Ensure default UPI account exists
  const upiCount = (db.prepare('SELECT COUNT(*) as count FROM upi_accounts').get() as { count: number }).count;
  if (upiCount === 0) {
    db.prepare(`
      INSERT INTO upi_accounts (id, label, vpa, daily_limit, is_default, is_active)
      VALUES ('upi-1', 'Main Billing Counter UPI', '9718227495@fam', 100000, 1, 1),
             ('upi-2', 'Backup Manager UPI', 'hotelannpurna.backup@upi', 50000, 0, 1)
    `).run();
  }
}

function seedInitialData(db: Database.Database) {
  const seedTx = db.transaction(() => {
    // 1. Settings
    db.prepare(`
      INSERT INTO restaurant_settings (id, name, upi_id, gst_percentage, address, admin_pin)
      VALUES (1, 'Hotel Annpurna', '9718227495@fam', 5.0, 'Block M-14, Outer Circle, Connaught Place, New Delhi - 110001', '1234')
    `).run();

    // 2. 10 Tables
    const insertTable = db.prepare(`
      INSERT INTO tables (table_number, status, waiter_called, bill_requested, current_bill, payment_status)
      VALUES (?, ?, ?, ?, ?, 'unpaid')
    `);

    for (let t = 1; t <= 10; t++) {
      if (t === 2) {
        insertTable.run(2, 'occupied', 0, 0, 530);
      } else if (t === 5) {
        insertTable.run(5, 'bill_requested', 0, 1, 720);
      } else if (t === 7) {
        insertTable.run(7, 'available', 1, 0, 0);
      } else {
        insertTable.run(t, 'available', 0, 0, 0);
      }
    }

    // 3. Menu Items
    const insertMenu = db.prepare(`
      INSERT INTO menu_items (id, name, category, price, is_veg, description, is_bestseller, in_stock, image_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const dishes = [
      ['dish-1', 'Paneer Tikka', 'Starters', 240, 1, 'Fresh cottage cheese cubes marinated in spiced hung yogurt, carom seeds & char-grilled in tandoor.', 1, 1, 'https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?w=500&auto=format&fit=crop&q=80'],
      ['dish-2', 'Crispy Corn Salt & Pepper', 'Starters', 180, 1, 'Crunchy golden sweet corn tossed with freshly cracked black pepper, bell peppers, and scallions.', 0, 1, 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?w=500&auto=format&fit=crop&q=80'],
      ['dish-3', 'Tandoori Chicken Tikka', 'Starters', 290, 0, 'Tender boneless chicken thigh chunks steeped in mustard oil, Kashmiri chilli, and roasted spices.', 1, 1, 'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?w=500&auto=format&fit=crop&q=80'],
      ['dish-4', 'Dahi Ke Sholay', 'Starters', 220, 1, 'Silky spiced hung curd filling with crushed dry fruits encased in a crispy fried bread pouch.', 0, 1, 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=500&auto=format&fit=crop&q=80'],
      ['dish-5', 'Old Delhi Butter Chicken', 'Main Course', 340, 0, 'Clay-oven charred succulent chicken simmered in a slow-simmered silky tomato, cashew & white butter makhani gravy.', 1, 1, 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=500&auto=format&fit=crop&q=80'],
      ['dish-6', 'Dal Makhani Bukhara', 'Main Course', 260, 1, 'Whole black lentils slow-simmered for 24 hours on gentle charcoal heat with fresh tomato puree and creamy churned butter.', 1, 1, 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&auto=format&fit=crop&q=80'],
      ['dish-7', 'Paneer Lababdar', 'Main Course', 280, 1, 'Melt-in-mouth cottage cheese cooked in a rich onion-tomato gravy laced with crushed paneer & kasuri methi.', 0, 1, 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=500&auto=format&fit=crop&q=80'],
      ['dish-8', 'Kadhai Murg Masala', 'Main Course', 330, 0, 'Succulent chicken tossed in an iron wok with coarsely pounded coriander, whole red chillies, and crisp bell peppers.', 0, 1, 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?w=500&auto=format&fit=crop&q=80'],
      ['dish-9', 'Butter Naan', 'Breads & Rice', 50, 1, 'Fluffy tandoor-baked leavened bread generously glazed with creamy Amul salted butter.', 1, 1, 'https://images.unsplash.com/photo-1626074353765-517a681e40be?w=500&auto=format&fit=crop&q=80'],
      ['dish-10', 'Garlic Chur Chur Naan', 'Breads & Rice', 70, 1, 'Crisp layered naan infused with chopped roasted garlic, coriander leaves, and sea salt.', 1, 1, 'https://images.unsplash.com/photo-1596797038530-2c107229654b?w=500&auto=format&fit=crop&q=80'],
      ['dish-11', 'Tandoori Roti', 'Breads & Rice', 30, 1, 'Traditional crisp stone-ground whole wheat flatbread roasted inside our clay tandoor.', 0, 1, 'https://images.unsplash.com/photo-1617692855027-33b14f061079?w=500&auto=format&fit=crop&q=80'],
      ['dish-12', 'Shahi Jeera Rice', 'Breads & Rice', 150, 1, 'Aromatic aged long-grain basmati rice tempered with roasted cumin seeds and desi cow ghee.', 0, 1, 'https://images.unsplash.com/photo-1539136788836-5699e78bfc75?w=500&auto=format&fit=crop&q=80'],
      ['dish-13', 'Dum Pukht Chicken Biryani', 'Breads & Rice', 360, 0, 'Slow-dum cooked long grain basmati rice layered with marinated chicken, brown onions, mint, and saffron.', 1, 1, 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&auto=format&fit=crop&q=80'],
      ['dish-14', 'Amritsari Kulhad Sweet Lassi', 'Beverages', 90, 1, 'Traditional thick churned sweet yogurt topped with malai, crushed green cardamom, and slivered pistachios.', 1, 1, 'https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=500&auto=format&fit=crop&q=80'],
      ['dish-15', 'Shikanji Fresh Lime Soda', 'Beverages', 60, 1, 'Refreshing sparkling soda with fresh squeezed Key lime juice, roasted cumin rock salt, and mint.', 0, 1, 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500&auto=format&fit=crop&q=80'],
      ['dish-16', 'Hot Gulab Jamun (2 Pcs)', 'Desserts', 80, 1, 'Golden fried reduced milk mawa dumplings soaked in aromatic cardamom and saffron sugar syrup.', 1, 1, 'https://images.unsplash.com/photo-1541832676-9b763b0239ab?w=500&auto=format&fit=crop&q=80'],
      ['dish-17', 'Kesar Pista Rasmalai (2 Pcs)', 'Desserts', 110, 1, 'Soft cottage cheese dumplings poached in sweet cardamom rabri infused with saffron and pistachios.', 1, 1, 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=500&auto=format&fit=crop&q=80'],
    ];

    for (const d of dishes) {
      insertMenu.run(...d);
    }

    // 4. Sample Orders
    const now = new Date();
    const tenMinAgo = new Date(now.getTime() - 10 * 60 * 1000).toISOString();
    const twentyFiveMinAgo = new Date(now.getTime() - 25 * 60 * 1000).toISOString();

    const insertOrder = db.prepare(`
      INSERT INTO orders (id, table_number, cooking_instructions, status, payment_status, total_amount, created_at, updated_at)
      VALUES (?, ?, ?, ?, 'unpaid', ?, ?, ?)
    `);

    const insertOrderItem = db.prepare(`
      INSERT INTO order_items (order_id, menu_item_id, name, price, quantity, is_veg)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    insertOrder.run('ORD-101', 2, 'Butter chicken medium spicy, please serve naans piping hot.', 'preparing', 530, tenMinAgo, tenMinAgo);
    insertOrderItem.run('ORD-101', 'dish-5', 'Old Delhi Butter Chicken', 340, 1, 0);
    insertOrderItem.run('ORD-101', 'dish-9', 'Butter Naan', 50, 2, 1);
    insertOrderItem.run('ORD-101', 'dish-14', 'Amritsari Kulhad Sweet Lassi', 90, 1, 1);

    insertOrder.run('ORD-102', 5, 'Extra green mint chutney and sliced onions with lemon.', 'served', 720, twentyFiveMinAgo, tenMinAgo);
    insertOrderItem.run('ORD-102', 'dish-1', 'Paneer Tikka', 240, 1, 1);
    insertOrderItem.run('ORD-102', 'dish-6', 'Dal Makhani Bukhara', 260, 1, 1);
    insertOrderItem.run('ORD-102', 'dish-10', 'Garlic Chur Chur Naan', 70, 2, 1);
    insertOrderItem.run('ORD-102', 'dish-16', 'Hot Gulab Jamun (2 Pcs)', 80, 1, 1);

    // 5. Staff Members
    const insertStaff = db.prepare(`
      INSERT INTO staff_members (id, name, role, phone, is_on_duty)
      VALUES (?, ?, ?, ?, ?)
    `);

    insertStaff.run('st-1', 'Rajesh Sharma', 'Manager', '+91 98101 23456', 1);
    insertStaff.run('st-2', 'Chef Vikram Rawat', 'Chef', '+91 98712 34567', 1);
    insertStaff.run('st-3', 'Amit Kumar', 'Waiter', '+91 98993 45678', 1);
    insertStaff.run('st-4', 'Sunil Verma', 'Waiter', '+91 98114 56789', 0);
  });

  seedTx();
}

// ---------------- MULTI-UPI ACCOUNTS ----------------
export function getUpiAccounts(): UpiAccount[] {
  const db = getDbInstance();
  const rows = db.prepare('SELECT * FROM upi_accounts ORDER BY is_default DESC, label ASC').all() as any[];
  return rows.map((r) => ({
    id: r.id,
    label: r.label,
    vpa: r.vpa,
    dailyLimit: r.daily_limit || 0,
    isDefault: Boolean(r.is_default),
    isActive: Boolean(r.is_active),
  }));
}

export function getActiveUpiAccount(): UpiAccount {
  const accounts = getUpiAccounts();
  const activeDefault = accounts.find((a) => a.isActive && a.isDefault);
  if (activeDefault) return activeDefault;
  const anyActive = accounts.find((a) => a.isActive);
  if (anyActive) return anyActive;

  const settings = getSettings();
  return {
    id: 'default-fallback',
    label: 'Default Merchant UPI',
    vpa: settings.upiId || 'hotelannpurna@upi',
    dailyLimit: 100000,
    isDefault: true,
    isActive: true,
  };
}

export function addUpiAccount(data: { label: string; vpa: string; dailyLimit?: number; isDefault?: boolean }): UpiAccount {
  const db = getDbInstance();
  const id = `upi-${Date.now()}`;
  const isDefault = data.isDefault ? 1 : 0;

  const tx = db.transaction(() => {
    if (isDefault) {
      db.prepare('UPDATE upi_accounts SET is_default = 0').run();
    }
    db.prepare(`
      INSERT INTO upi_accounts (id, label, vpa, daily_limit, is_default, is_active)
      VALUES (?, ?, ?, ?, ?, 1)
    `).run(id, data.label, data.vpa, data.dailyLimit || 0, isDefault);
  });

  tx();
  const newAccount: UpiAccount = {
    id,
    label: data.label,
    vpa: data.vpa,
    dailyLimit: data.dailyLimit || 0,
    isDefault: Boolean(isDefault),
    isActive: true,
  };
  broadcastPosEvent('upi_accounts_updated', newAccount);
  return newAccount;
}

export function updateUpiAccount(id: string, updates: Partial<UpiAccount>): UpiAccount | null {
  const db = getDbInstance();
  const existing = db.prepare('SELECT * FROM upi_accounts WHERE id = ?').get(id) as any;
  if (!existing) return null;

  const label = updates.label !== undefined ? updates.label : existing.label;
  const vpa = updates.vpa !== undefined ? updates.vpa : existing.vpa;
  const dailyLimit = updates.dailyLimit !== undefined ? updates.dailyLimit : existing.daily_limit;
  const isActive = updates.isActive !== undefined ? (updates.isActive ? 1 : 0) : existing.is_active;

  db.prepare(`
    UPDATE upi_accounts
    SET label = ?, vpa = ?, daily_limit = ?, is_active = ?
    WHERE id = ?
  `).run(label, vpa, dailyLimit, isActive, id);

  const updated: UpiAccount = {
    id,
    label,
    vpa,
    dailyLimit,
    isDefault: Boolean(existing.is_default),
    isActive: Boolean(isActive),
  };
  broadcastPosEvent('upi_accounts_updated', updated);
  return updated;
}

export function setDefaultUpiAccount(id: string): boolean {
  const db = getDbInstance();
  const tx = db.transaction(() => {
    db.prepare('UPDATE upi_accounts SET is_default = 0').run();
    db.prepare('UPDATE upi_accounts SET is_default = 1, is_active = 1 WHERE id = ?').run(id);
  });
  tx();
  broadcastPosEvent('upi_accounts_updated', { id, default: true });
  return true;
}

export function deleteUpiAccount(id: string): boolean {
  const db = getDbInstance();
  const res = db.prepare('DELETE FROM upi_accounts WHERE id = ?').run(id);
  if (res.changes > 0) {
    broadcastPosEvent('upi_accounts_updated', { id, deleted: true });
    return true;
  }
  return false;
}

// ---------------- MENU OPERATIONS ----------------
export function getMenu(): MenuItem[] {
  const db = getDbInstance();
  const rows = db.prepare('SELECT * FROM menu_items ORDER BY category ASC, name ASC').all() as any[];
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    category: r.category,
    price: r.price,
    isVeg: Boolean(r.is_veg),
    description: r.description || '',
    isBestseller: Boolean(r.is_bestseller),
    inStock: Boolean(r.in_stock),
    imageUrl: r.image_url || '',
  }));
}

export function addMenuItem(item: Omit<MenuItem, 'id'>): MenuItem {
  const db = getDbInstance();
  const id = `dish-${Date.now()}`;
  db.prepare(`
    INSERT INTO menu_items (id, name, category, price, is_veg, description, is_bestseller, in_stock, image_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    item.name,
    item.category,
    item.price,
    item.isVeg ? 1 : 0,
    item.description || '',
    item.isBestseller ? 1 : 0,
    item.inStock ? 1 : 0,
    item.imageUrl || ''
  );

  const created: MenuItem = { ...item, id };
  broadcastPosEvent('menu_updated', created);
  return created;
}

export function updateMenuItem(id: string, updates: Partial<MenuItem>): MenuItem | null {
  const db = getDbInstance();
  const existing = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(id) as any;
  if (!existing) return null;

  const name = updates.name !== undefined ? updates.name : existing.name;
  const category = updates.category !== undefined ? updates.category : existing.category;
  const price = updates.price !== undefined ? updates.price : existing.price;
  const isVeg = updates.isVeg !== undefined ? (updates.isVeg ? 1 : 0) : existing.is_veg;
  const description = updates.description !== undefined ? updates.description : existing.description;
  const isBestseller = updates.isBestseller !== undefined ? (updates.isBestseller ? 1 : 0) : existing.is_bestseller;
  const inStock = updates.inStock !== undefined ? (updates.inStock ? 1 : 0) : existing.in_stock;
  const imageUrl = updates.imageUrl !== undefined ? updates.imageUrl : existing.image_url;

  db.prepare(`
    UPDATE menu_items
    SET name = ?, category = ?, price = ?, is_veg = ?, description = ?, is_bestseller = ?, in_stock = ?, image_url = ?
    WHERE id = ?
  `).run(name, category, price, isVeg, description, isBestseller, inStock, imageUrl, id);

  const updated: MenuItem = {
    id,
    name,
    category,
    price,
    isVeg: Boolean(isVeg),
    description,
    isBestseller: Boolean(isBestseller),
    inStock: Boolean(inStock),
    imageUrl,
  };
  broadcastPosEvent('menu_updated', updated);
  return updated;
}

export function deleteMenuItem(id: string): boolean {
  const db = getDbInstance();
  const result = db.prepare('DELETE FROM menu_items WHERE id = ?').run(id);
  const deleted = result.changes > 0;
  if (deleted) broadcastPosEvent('menu_updated', { id, deleted: true });
  return deleted;
}

export function toggleMenuItemStock(id: string): MenuItem | null {
  const db = getDbInstance();
  const item = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(id) as any;
  if (!item) return null;
  const newStock = item.in_stock ? 0 : 1;
  db.prepare('UPDATE menu_items SET in_stock = ? WHERE id = ?').run(newStock, id);

  const updated: MenuItem = {
    id: item.id,
    name: item.name,
    category: item.category,
    price: item.price,
    isVeg: Boolean(item.is_veg),
    description: item.description,
    isBestseller: Boolean(item.is_bestseller),
    inStock: Boolean(newStock),
    imageUrl: item.image_url,
  };
  broadcastPosEvent('menu_updated', updated);
  return updated;
}

// ---------------- ORDERS OPERATIONS ----------------
export function getOrders(statusFilter?: OrderStatus, tableFilter?: number): Order[] {
  const db = getDbInstance();
  let query = 'SELECT * FROM orders';
  const params: any[] = [];
  const conditions: string[] = [];

  if (statusFilter) {
    conditions.push('status = ?');
    params.push(statusFilter);
  }
  if (tableFilter) {
    conditions.push('table_number = ?');
    params.push(tableFilter);
  }
  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }
  query += ' ORDER BY created_at DESC';

  const orderRows = db.prepare(query).all(...params) as any[];
  const getItemsStmt = db.prepare('SELECT * FROM order_items WHERE order_id = ?');

  return orderRows.map((o) => {
    const itemRows = getItemsStmt.all(o.id) as any[];
    return {
      id: o.id,
      tableNumber: o.table_number,
      cookingInstructions: o.cooking_instructions || '',
      status: o.status as OrderStatus,
      paymentStatus: (o.payment_status || 'unpaid') as PaymentStatus,
      utrNumber: o.utr_number || undefined,
      upiVpaUsed: o.upi_vpa_used || undefined,
      paymentExpiresAt: o.payment_expires_at || undefined,
      totalAmount: o.total_amount,
      createdAt: o.created_at,
      updatedAt: o.updated_at,
      items: itemRows.map((it) => ({
        id: it.id,
        orderId: it.order_id,
        menuItemId: it.menu_item_id,
        name: it.name,
        price: it.price,
        quantity: it.quantity,
        isVeg: Boolean(it.is_veg),
      })),
    };
  });
}

export function createOrder(data: {
  tableNumber: number;
  items: OrderItem[];
  cookingInstructions?: string;
}): Order {
  const db = getDbInstance();
  const totalAmount = data.items.reduce((sum, it) => sum + it.price * it.quantity, 0);
  const orderId = `ORD-${Math.floor(100 + Math.random() * 900)}`;
  const nowIso = new Date().toISOString();

  const orderTx = db.transaction(() => {
    db.prepare(`
      INSERT INTO orders (id, table_number, cooking_instructions, status, payment_status, total_amount, created_at, updated_at)
      VALUES (?, ?, ?, 'pending', 'unpaid', ?, ?, ?)
    `).run(orderId, data.tableNumber, data.cookingInstructions || '', totalAmount, nowIso, nowIso);

    const insertItem = db.prepare(`
      INSERT INTO order_items (order_id, menu_item_id, name, price, quantity, is_veg)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    for (const item of data.items) {
      insertItem.run(orderId, item.menuItemId, item.name, item.price, item.quantity, item.isVeg ? 1 : 0);
    }

    const activeOrders = db.prepare("SELECT total_amount FROM orders WHERE table_number = ? AND status != 'paid'").all(data.tableNumber) as { total_amount: number }[];
    const currentBill = activeOrders.reduce((sum, o) => sum + o.total_amount, 0);

    db.prepare(`
      UPDATE tables
      SET status = 'occupied', current_bill = ?
      WHERE table_number = ?
    `).run(currentBill, data.tableNumber);
  });

  orderTx();

  const newOrder: Order = {
    id: orderId,
    tableNumber: data.tableNumber,
    items: data.items,
    cookingInstructions: data.cookingInstructions,
    status: 'pending',
    paymentStatus: 'unpaid',
    totalAmount,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  broadcastPosEvent('order_created', newOrder);
  broadcastPosEvent('table_updated', { tableNumber: data.tableNumber, status: 'occupied' });
  return newOrder;
}

export function updateOrderStatus(id: string, status: OrderStatus): Order | null {
  const db = getDbInstance();
  const nowIso = new Date().toISOString();

  const updateTx = db.transaction(() => {
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as any;
    if (!order) return null;

    db.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').run(status, nowIso, id);

    const activeOrders = db.prepare("SELECT total_amount FROM orders WHERE table_number = ? AND status != 'paid'").all(order.table_number) as { total_amount: number }[];
    const currentBill = activeOrders.reduce((sum, o) => sum + o.total_amount, 0);

    const table = db.prepare('SELECT * FROM tables WHERE table_number = ?').get(order.table_number) as any;
    let nextTableStatus = table.status;
    if (activeOrders.length === 0 && !table.bill_requested && !table.waiter_called) {
      nextTableStatus = 'available';
    }

    db.prepare('UPDATE tables SET current_bill = ?, status = ? WHERE table_number = ?').run(
      currentBill,
      nextTableStatus,
      order.table_number
    );

    return order;
  });

  const res = updateTx();
  if (!res) return null;

  const updatedOrder = getOrders().find((o) => o.id === id) || null;
  if (updatedOrder) {
    broadcastPosEvent('order_updated', updatedOrder);
    broadcastPosEvent('table_updated', { tableNumber: updatedOrder.tableNumber });
  }
  return updatedOrder;
}

// ---------------- TABLES OPERATIONS ----------------
export function getTables(): TableInfo[] {
  const db = getDbInstance();
  const rows = db.prepare('SELECT * FROM tables ORDER BY table_number ASC').all() as any[];

  return rows.map((t) => {
    const activeOrders = db.prepare("SELECT total_amount FROM orders WHERE table_number = ? AND status != 'paid'").all(t.table_number) as { total_amount: number }[];
    const calculatedBill = activeOrders.reduce((sum, o) => sum + o.total_amount, 0);
    const currentBill = calculatedBill > 0 ? calculatedBill : (t.current_bill || 0);

    let status: any = t.status;
    if (activeOrders.length > 0 || currentBill > 0 || t.bill_requested) {
      status = t.bill_requested ? 'bill_requested' : 'occupied';
    } else if (!t.waiter_called && !t.bill_requested) {
      status = 'available';
    }

    return {
      tableNumber: t.table_number,
      status,
      waiterCalled: Boolean(t.waiter_called),
      billRequested: Boolean(t.bill_requested),
      currentBill,
      paymentStatus: (t.payment_status || 'unpaid') as PaymentStatus,
      activeUtr: t.active_utr || undefined,
      paymentExpiresAt: t.payment_expires_at || undefined,
      upiVpaUsed: t.upi_vpa_used || undefined,
    };
  });
}

export function getTable(tableNumber: number): TableInfo | null {
  const tables = getTables();
  return tables.find((t) => t.tableNumber === tableNumber) || null;
}

export function callWaiter(tableNumber: number): TableInfo | null {
  const db = getDbInstance();
  db.prepare('UPDATE tables SET waiter_called = 1 WHERE table_number = ?').run(tableNumber);
  const table = getTable(tableNumber);
  broadcastPosEvent('table_updated', { tableNumber, waiterCalled: true });
  return table;
}

export function dismissWaiter(tableNumber: number): TableInfo | null {
  const db = getDbInstance();
  db.prepare('UPDATE tables SET waiter_called = 0 WHERE table_number = ?').run(tableNumber);
  const table = getTable(tableNumber);
  broadcastPosEvent('table_updated', { tableNumber, waiterCalled: false });
  return table;
}

export function requestBill(tableNumber: number): TableInfo | null {
  const db = getDbInstance();
  db.prepare("UPDATE tables SET bill_requested = 1, status = 'bill_requested' WHERE table_number = ?").run(tableNumber);
  const table = getTable(tableNumber);
  broadcastPosEvent('table_updated', { tableNumber, billRequested: true, status: 'bill_requested' });
  return table;
}

export function getTableOrders(tableNumber: number, includePaid = false): Order[] {
  return getOrders(undefined, tableNumber).filter((o) => includePaid || o.status !== 'paid');
}

export function generateBillData(tableNumber: number, discountPercentage = 0): BillCalculation | null {
  const db = getDbInstance();
  const activeOrders = getTableOrders(tableNumber, false);
  const settings = getSettings();
  const activeUpi = getActiveUpiAccount();

  const itemMap = new Map<string, { name: string; quantity: number; price: number; amount: number; isVeg: boolean }>();

  for (const ord of activeOrders) {
    for (const itm of ord.items) {
      const existing = itemMap.get(itm.name);
      if (existing) {
        existing.quantity += itm.quantity;
        existing.amount += itm.price * itm.quantity;
      } else {
        itemMap.set(itm.name, {
          name: itm.name,
          quantity: itm.quantity,
          price: itm.price,
          amount: itm.price * itm.quantity,
          isVeg: itm.isVeg,
        });
      }
    }
  }

  const itemsAggregated = Array.from(itemMap.values());
  let subtotal = itemsAggregated.reduce((sum, item) => sum + item.amount, 0);

  const tableRow = db.prepare('SELECT * FROM tables WHERE table_number = ?').get(tableNumber) as any;
  if (subtotal === 0 && tableRow && tableRow.current_bill > 0) {
    subtotal = tableRow.current_bill;
  }

  const discountAmount = Math.round((subtotal * discountPercentage) / 100);
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxPercentage = settings.gstPercentage || 5;
  const taxAmount = Math.round((taxableAmount * taxPercentage) / 100);
  const grandTotal = taxableAmount + taxAmount;

  const encodedName = encodeURIComponent(settings.name);
  const upiUri = `upi://pay?pa=${activeUpi.vpa}&pn=${encodedName}&am=${grandTotal}&cu=INR&tn=Table_${tableNumber}_Bill`;

  return {
    tableNumber,
    restaurantName: settings.name,
    upiId: activeUpi.vpa,
    orders: activeOrders,
    itemsAggregated,
    subtotal,
    discountPercentage,
    discountAmount,
    taxPercentage,
    taxAmount,
    grandTotal,
    upiUri,
    paymentStatus: tableRow?.payment_status || 'unpaid',
    utrNumber: tableRow?.active_utr || undefined,
    paymentExpiresAt: tableRow?.payment_expires_at || undefined,
  };
}

export function markTablePaidAndFree(tableNumber: number): boolean {
  const db = getDbInstance();
  const nowIso = new Date().toISOString();

  const payTx = db.transaction(() => {
    db.prepare("UPDATE orders SET status = 'paid', payment_status = 'paid', updated_at = ? WHERE table_number = ? AND status != 'paid'").run(
      nowIso,
      tableNumber
    );

    db.prepare(`
      UPDATE tables
      SET status = 'available', waiter_called = 0, bill_requested = 0, current_bill = 0, payment_status = 'paid', active_utr = NULL, rejection_reason = NULL
      WHERE table_number = ?
    `).run(tableNumber);
  });

  payTx();
  broadcastPosEvent('table_updated', { tableNumber, status: 'available', currentBill: 0, paymentStatus: 'paid' });
  broadcastPosEvent('utr_approved', { tableNumber });
  return true;
}

// ---------------- CUSTOMER PAYMENT SESSION & UTR VERIFICATION ----------------
export function getPaymentSession(tableNumber: number): PaymentSession | null {
  const db = getDbInstance();
  const bill = generateBillData(tableNumber, 0);
  if (!bill) return null;

  const tableRow = db.prepare('SELECT * FROM tables WHERE table_number = ?').get(tableNumber) as any;
  const now = new Date();
  let expiresAt = tableRow?.payment_expires_at;

  // Set 10-minute session expiry if not set or expired
  if (!expiresAt || new Date(expiresAt).getTime() < now.getTime()) {
    expiresAt = new Date(now.getTime() + 10 * 60 * 1000).toISOString();
    db.prepare('UPDATE tables SET payment_expires_at = ?, upi_vpa_used = ? WHERE table_number = ?').run(
      expiresAt,
      bill.upiId,
      tableNumber
    );
  }

  return {
    tableNumber,
    restaurantName: bill.restaurantName,
    activeVpa: bill.upiId,
    paymentStatus: (tableRow?.payment_status || 'unpaid') as PaymentStatus,
    utrNumber: tableRow?.active_utr || undefined,
    rejectionReason: tableRow?.rejection_reason || undefined,
    paymentExpiresAt: expiresAt,
    itemsAggregated: bill.itemsAggregated,
    subtotal: bill.subtotal,
    taxAmount: bill.taxAmount,
    discountAmount: bill.discountAmount,
    grandTotal: bill.grandTotal,
    upiUri: bill.upiUri,
  };
}

export function submitUtr(tableNumber: number, utrNumber: string): { success: boolean; error?: string } {
  const cleanUtr = utrNumber.trim();
  if (!/^\d{12}$/.test(cleanUtr)) {
    return { success: false, error: 'UTR must be a valid 12-digit numeric reference' };
  }

  const db = getDbInstance();
  const table = db.prepare('SELECT * FROM tables WHERE table_number = ?').get(tableNumber) as any;
  if (!table) return { success: false, error: 'Table not found' };

  const activeOrders = db.prepare("SELECT * FROM orders WHERE table_number = ? AND status != 'paid'").all(tableNumber) as any[];
  if (activeOrders.length === 0 && (!table.current_bill || table.current_bill === 0)) {
    return { success: false, error: 'No active orders or bill found for this table' };
  }

  const activeVpa = getActiveUpiAccount().vpa;

  const tx = db.transaction(() => {
    db.prepare(`
      UPDATE tables
      SET payment_status = 'under_review', active_utr = ?, rejection_reason = NULL, upi_vpa_used = ?
      WHERE table_number = ?
    `).run(cleanUtr, activeVpa, tableNumber);

    db.prepare(`
      UPDATE orders
      SET payment_status = 'under_review', utr_number = ?, upi_vpa_used = ?
      WHERE table_number = ? AND status != 'paid'
    `).run(cleanUtr, activeVpa, tableNumber);
  });

  tx();

  broadcastPosEvent('utr_submitted', {
    tableNumber,
    utrNumber: cleanUtr,
    vpa: activeVpa,
    currentBill: table.current_bill,
  });
  broadcastPosEvent('table_updated', { tableNumber, paymentStatus: 'under_review', activeUtr: cleanUtr });

  return { success: true };
}

export function rejectUtr(tableNumber: number, reason = 'Invalid UTR reference'): boolean {
  const db = getDbInstance();
  const tx = db.transaction(() => {
    db.prepare(`
      UPDATE tables
      SET payment_status = 'rejected', rejection_reason = ?
      WHERE table_number = ?
    `).run(reason, tableNumber);

    db.prepare(`
      UPDATE orders
      SET payment_status = 'rejected'
      WHERE table_number = ? AND status != 'paid'
    `).run(tableNumber);
  });

  tx();

  broadcastPosEvent('utr_rejected', { tableNumber, reason });
  broadcastPosEvent('table_updated', { tableNumber, paymentStatus: 'rejected' });
  return true;
}

// ---------------- SETTINGS & STAFF ----------------
export function getSettings(): RestaurantSettings {
  const db = getDbInstance();
  const row = db.prepare('SELECT * FROM restaurant_settings WHERE id = 1').get() as any;
  if (!row) {
    return {
      name: 'Hotel Annpurna',
      upiId: 'hotelannpurna@upi',
      gstPercentage: 5,
      address: 'Connaught Place, New Delhi',
      adminPin: '1234',
    };
  }
  return {
    name: row.name,
    upiId: row.upi_id,
    gstPercentage: row.gst_percentage,
    address: row.address,
    adminPin: row.admin_pin || '1234',
  };
}

export function updateSettings(updates: Partial<RestaurantSettings>): RestaurantSettings {
  const db = getDbInstance();
  const existing = getSettings();
  const name = updates.name !== undefined ? updates.name : existing.name;
  const upiId = updates.upiId !== undefined ? updates.upiId : existing.upiId;
  const gstPercentage = updates.gstPercentage !== undefined ? updates.gstPercentage : existing.gstPercentage;
  const address = updates.address !== undefined ? updates.address : existing.address;
  const adminPin = updates.adminPin !== undefined ? updates.adminPin : (existing.adminPin || '1234');

  db.prepare(`
    UPDATE restaurant_settings
    SET name = ?, upi_id = ?, gst_percentage = ?, address = ?, admin_pin = ?
    WHERE id = 1
  `).run(name, upiId, gstPercentage, address, adminPin);

  const updated: RestaurantSettings = { name, upiId, gstPercentage, address, adminPin };
  broadcastPosEvent('settings_updated', updated);
  return updated;
}

export function verifyAdminPin(pin: string): boolean {
  const settings = getSettings();
  return (settings.adminPin || '1234') === pin;
}

export function getStaff(): StaffMember[] {
  const db = getDbInstance();
  const rows = db.prepare('SELECT * FROM staff_members ORDER BY name ASC').all() as any[];
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    role: r.role,
    phone: r.phone || '',
    isOnDuty: Boolean(r.is_on_duty),
  }));
}

export function addStaff(staff: Omit<StaffMember, 'id'>): StaffMember {
  const db = getDbInstance();
  const id = `st-${Date.now()}`;
  db.prepare(`
    INSERT INTO staff_members (id, name, role, phone, is_on_duty)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, staff.name, staff.role, staff.phone || '', staff.isOnDuty ? 1 : 0);

  return { ...staff, id };
}

export function toggleStaffDuty(id: string): StaffMember | null {
  const db = getDbInstance();
  const member = db.prepare('SELECT * FROM staff_members WHERE id = ?').get(id) as any;
  if (!member) return null;
  const newDuty = member.is_on_duty ? 0 : 1;
  db.prepare('UPDATE staff_members SET is_on_duty = ? WHERE id = ?').run(newDuty, id);

  return {
    id: member.id,
    name: member.name,
    role: member.role,
    phone: member.phone,
    isOnDuty: Boolean(newDuty),
  };
}

export function deleteStaff(id: string): boolean {
  const db = getDbInstance();
  const res = db.prepare('DELETE FROM staff_members WHERE id = ?').run(id);
  return res.changes > 0;
}

// ---------------- BACKUP & REPORTING ----------------
export function getFullBackupJson(): AppDatabase {
  return {
    settings: getSettings(),
    tables: getTables(),
    menu: getMenu(),
    orders: getOrders(),
    staff: getStaff(),
    upiAccounts: getUpiAccounts(),
  };
}

export function getSalesReportCsv(): string {
  const paidOrders = getOrders('paid');
  const headers = ['Order ID', 'Table Number', 'Date', 'Time', 'Items Breakdown', 'Total Items', 'Subtotal (INR)', 'Payment Status', 'UTR Number', 'UPI VPA'];
  const rows = paidOrders.map((o) => {
    const d = new Date(o.createdAt);
    const dateStr = d.toLocaleDateString('en-IN');
    const timeStr = d.toLocaleTimeString('en-IN');
    const itemsStr = o.items.map((it) => `${it.name} (x${it.quantity})`).join('; ');
    const totalQty = o.items.reduce((s, it) => s + it.quantity, 0);

    return [
      o.id,
      `Table ${o.tableNumber}`,
      dateStr,
      timeStr,
      `"${itemsStr}"`,
      totalQty,
      o.totalAmount,
      (o.paymentStatus || 'PAID').toUpperCase(),
      o.utrNumber ? `"${o.utrNumber}"` : 'N/A',
      o.upiVpaUsed || 'hotelannpurna@upi',
    ].join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

export async function createRollingDatabaseBackup(dbInstance?: Database.Database): Promise<string> {
  const db = dbInstance || getDbInstance();
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }

  try {
    db.pragma('wal_checkpoint(PASSIVE)');
  } catch {}

  const now = new Date();
  const pad = (n: number) => n.toString().padStart(2, '0');
  const timestamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const backupFileName = `restaurant-backup-${timestamp}.db`;
  const backupFilePath = path.join(BACKUP_DIR, backupFileName);

  await db.backup(backupFilePath);

  // Keep last 10 rolling backups
  try {
    const files = fs
      .readdirSync(BACKUP_DIR)
      .filter((f) => f.startsWith('restaurant-backup-') && f.endsWith('.db'))
      .map((f) => ({
        name: f,
        path: path.join(BACKUP_DIR, f),
        mtime: fs.statSync(path.join(BACKUP_DIR, f)).mtimeMs,
      }))
      .sort((a, b) => b.mtime - a.mtime);

    if (files.length > 10) {
      for (const oldFile of files.slice(10)) {
        try {
          fs.unlinkSync(oldFile.path);
        } catch {}
      }
    }
  } catch (err) {
    console.error('Error pruning rolling backups:', err);
  }

  return backupFileName;
}

export function listRollingBackups(): { filename: string; sizeBytes: number; createdAt: string }[] {
  try {
    if (!fs.existsSync(BACKUP_DIR)) {
      return [];
    }
    return fs
      .readdirSync(BACKUP_DIR)
      .filter((f) => f.startsWith('restaurant-backup-') && f.endsWith('.db'))
      .map((f) => {
        const stat = fs.statSync(path.join(BACKUP_DIR, f));
        return {
          filename: f,
          sizeBytes: stat.size,
          createdAt: new Date(stat.mtimeMs).toISOString(),
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (err) {
    console.error('Error listing rolling backups:', err);
    return [];
  }
}

