import fs from 'fs';
import path from 'path';
import {
  AppDatabase,
  MenuItem,
  Order,
  OrderItem,
  OrderStatus,
  RestaurantSettings,
  StaffMember,
  TableInfo,
} from './types';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'db.json');

const INITIAL_SETTINGS: RestaurantSettings = {
  name: 'Hotel Annpurna',
  upiId: 'hotelannpurna@upi',
  gstPercentage: 5,
  address: 'Block M-14, Outer Circle, Connaught Place, New Delhi - 110001',
};

const INITIAL_MENU: MenuItem[] = [
  // Starters
  {
    id: 'dish-1',
    name: 'Paneer Tikka',
    category: 'Starters',
    price: 240,
    isVeg: true,
    description: 'Fresh cottage cheese cubes marinated in spiced hung yogurt, carom seeds & char-grilled in tandoor.',
    isBestseller: true,
    inStock: true,
    imageUrl: 'https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?w=500&auto=format&fit=crop&q=80',
  },
  {
    id: 'dish-2',
    name: 'Crispy Corn Salt & Pepper',
    category: 'Starters',
    price: 180,
    isVeg: true,
    description: 'Crunchy golden sweet corn tossed with freshly cracked black pepper, bell peppers, and scallions.',
    isBestseller: false,
    inStock: true,
    imageUrl: 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?w=500&auto=format&fit=crop&q=80',
  },
  {
    id: 'dish-3',
    name: 'Tandoori Chicken Tikka',
    category: 'Starters',
    price: 290,
    isVeg: false,
    description: 'Tender boneless chicken thigh chunks steeped in mustard oil, Kashmiri chilli, and roasted spices.',
    isBestseller: true,
    inStock: true,
    imageUrl: 'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?w=500&auto=format&fit=crop&q=80',
  },
  {
    id: 'dish-4',
    name: 'Dahi Ke Sholay',
    category: 'Starters',
    price: 220,
    isVeg: true,
    description: 'Silky spiced hung curd filling with crushed dry fruits encased in a crispy fried bread pouch.',
    isBestseller: false,
    inStock: true,
    imageUrl: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=500&auto=format&fit=crop&q=80',
  },

  // Main Course
  {
    id: 'dish-5',
    name: 'Old Delhi Butter Chicken',
    category: 'Main Course',
    price: 340,
    isVeg: false,
    description: 'Clay-oven charred succulent chicken simmered in a slow-simmered silky tomato, cashew & white butter makhani gravy.',
    isBestseller: true,
    inStock: true,
    imageUrl: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=500&auto=format&fit=crop&q=80',
  },
  {
    id: 'dish-6',
    name: 'Dal Makhani Bukhara',
    category: 'Main Course',
    price: 260,
    isVeg: true,
    description: 'Whole black lentils slow-simmered for 24 hours on gentle charcoal heat with fresh tomato puree and creamy churned butter.',
    isBestseller: true,
    inStock: true,
    imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&auto=format&fit=crop&q=80',
  },
  {
    id: 'dish-7',
    name: 'Paneer Lababdar',
    category: 'Main Course',
    price: 280,
    isVeg: true,
    description: 'Melt-in-mouth cottage cheese cooked in a rich onion-tomato gravy laced with crushed paneer & kasuri methi.',
    isBestseller: false,
    inStock: true,
    imageUrl: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=500&auto=format&fit=crop&q=80',
  },
  {
    id: 'dish-8',
    name: 'Kadhai Murg Masala',
    category: 'Main Course',
    price: 330,
    isVeg: false,
    description: 'Succulent chicken tossed in an iron wok with coarsely pounded coriander, whole red chillies, and crisp bell peppers.',
    isBestseller: false,
    inStock: true,
    imageUrl: 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?w=500&auto=format&fit=crop&q=80',
  },

  // Breads & Rice
  {
    id: 'dish-9',
    name: 'Butter Naan',
    category: 'Breads & Rice',
    price: 50,
    isVeg: true,
    description: 'Fluffy tandoor-baked leavened bread generously glazed with creamy Amul salted butter.',
    isBestseller: true,
    inStock: true,
    imageUrl: 'https://images.unsplash.com/photo-1626074353765-517a681e40be?w=500&auto=format&fit=crop&q=80',
  },
  {
    id: 'dish-10',
    name: 'Garlic Chur Chur Naan',
    category: 'Breads & Rice',
    price: 70,
    isVeg: true,
    description: 'Crisp layered naan infused with chopped roasted garlic, coriander leaves, and sea salt.',
    isBestseller: true,
    inStock: true,
    imageUrl: 'https://images.unsplash.com/photo-1596797038530-2c107229654b?w=500&auto=format&fit=crop&q=80',
  },
  {
    id: 'dish-11',
    name: 'Tandoori Roti',
    category: 'Breads & Rice',
    price: 30,
    isVeg: true,
    description: 'Traditional crisp stone-ground whole wheat flatbread roasted inside our clay tandoor.',
    isBestseller: false,
    inStock: true,
    imageUrl: 'https://images.unsplash.com/photo-1617692855027-33b14f061079?w=500&auto=format&fit=crop&q=80',
  },
  {
    id: 'dish-12',
    name: 'Shahi Jeera Rice',
    category: 'Breads & Rice',
    price: 150,
    isVeg: true,
    description: 'Aromatic aged long-grain basmati rice tempered with roasted cumin seeds and desi cow ghee.',
    isBestseller: false,
    inStock: true,
    imageUrl: 'https://images.unsplash.com/photo-1539136788836-5699e78bfc75?w=500&auto=format&fit=crop&q=80',
  },
  {
    id: 'dish-13',
    name: 'Dum Pukht Chicken Biryani',
    category: 'Breads & Rice',
    price: 360,
    isVeg: false,
    description: 'Slow-dum cooked long grain basmati rice layered with marinated chicken, brown onions, mint, and saffron.',
    isBestseller: true,
    inStock: true,
    imageUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&auto=format&fit=crop&q=80',
  },

  // Beverages
  {
    id: 'dish-14',
    name: 'Amritsari Kulhad Sweet Lassi',
    category: 'Beverages',
    price: 90,
    isVeg: true,
    description: 'Traditional thick churned sweet yogurt topped with malai, crushed green cardamom, and slivered pistachios.',
    isBestseller: true,
    inStock: true,
    imageUrl: 'https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=500&auto=format&fit=crop&q=80',
  },
  {
    id: 'dish-15',
    name: 'Shikanji Fresh Lime Soda',
    category: 'Beverages',
    price: 60,
    isVeg: true,
    description: 'Refreshing sparkling soda with fresh squeezed Key lime juice, roasted cumin rock salt, and mint.',
    isBestseller: false,
    inStock: true,
    imageUrl: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500&auto=format&fit=crop&q=80',
  },

  // Desserts
  {
    id: 'dish-16',
    name: 'Hot Gulab Jamun (2 Pcs)',
    category: 'Desserts',
    price: 80,
    isVeg: true,
    description: 'Golden fried reduced milk mawa dumplings soaked in aromatic cardamom and saffron sugar syrup.',
    isBestseller: true,
    inStock: true,
    imageUrl: 'https://images.unsplash.com/photo-1541832676-9b763b0239ab?w=500&auto=format&fit=crop&q=80',
  },
  {
    id: 'dish-17',
    name: 'Kesar Pista Rasmalai (2 Pcs)',
    category: 'Desserts',
    price: 110,
    isVeg: true,
    description: 'Soft cottage cheese dumplings poached in sweet cardamom rabri infused with saffron and pistachios.',
    isBestseller: true,
    inStock: true,
    imageUrl: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=500&auto=format&fit=crop&q=80',
  },
];

const INITIAL_TABLES: TableInfo[] = [
  { tableNumber: 1, status: 'available', waiterCalled: false, billRequested: false },
  { tableNumber: 2, status: 'occupied', waiterCalled: false, billRequested: false, currentBill: 530 },
  { tableNumber: 3, status: 'available', waiterCalled: false, billRequested: false },
  { tableNumber: 4, status: 'available', waiterCalled: false, billRequested: false },
  { tableNumber: 5, status: 'bill_requested', waiterCalled: false, billRequested: true, currentBill: 720 },
  { tableNumber: 6, status: 'available', waiterCalled: false, billRequested: false },
  { tableNumber: 7, status: 'available', waiterCalled: true, billRequested: false },
  { tableNumber: 8, status: 'available', waiterCalled: false, billRequested: false },
  { tableNumber: 9, status: 'available', waiterCalled: false, billRequested: false },
  { tableNumber: 10, status: 'available', waiterCalled: false, billRequested: false },
];

const now = new Date();
const tenMinutesAgo = new Date(now.getTime() - 10 * 60 * 1000).toISOString();
const twentyFiveMinutesAgo = new Date(now.getTime() - 25 * 60 * 1000).toISOString();

const INITIAL_ORDERS: Order[] = [
  {
    id: 'ORD-101',
    tableNumber: 2,
    status: 'preparing',
    totalAmount: 530,
    cookingInstructions: 'Butter chicken medium spicy, please serve naans piping hot.',
    createdAt: tenMinutesAgo,
    updatedAt: tenMinutesAgo,
    items: [
      { menuItemId: 'dish-5', name: 'Old Delhi Butter Chicken', price: 340, quantity: 1, isVeg: false },
      { menuItemId: 'dish-9', name: 'Butter Naan', price: 50, quantity: 2, isVeg: true },
      { menuItemId: 'dish-14', name: 'Amritsari Kulhad Sweet Lassi', price: 90, quantity: 1, isVeg: true },
    ],
  },
  {
    id: 'ORD-102',
    tableNumber: 5,
    status: 'served',
    totalAmount: 720,
    cookingInstructions: 'Extra green mint chutney and sliced onions with lemon.',
    createdAt: twentyFiveMinutesAgo,
    updatedAt: tenMinutesAgo,
    items: [
      { menuItemId: 'dish-1', name: 'Paneer Tikka', price: 240, quantity: 1, isVeg: true },
      { menuItemId: 'dish-6', name: 'Dal Makhani Bukhara', price: 260, quantity: 1, isVeg: true },
      { menuItemId: 'dish-10', name: 'Garlic Chur Chur Naan', price: 70, quantity: 2, isVeg: true },
      { menuItemId: 'dish-16', name: 'Hot Gulab Jamun (2 Pcs)', price: 80, quantity: 1, isVeg: true },
    ],
  },
];

const INITIAL_STAFF: StaffMember[] = [
  { id: 'st-1', name: 'Rajesh Sharma', role: 'Manager', phone: '+91 98101 23456', isOnDuty: true },
  { id: 'st-2', name: 'Chef Vikram Rawat', role: 'Chef', phone: '+91 98712 34567', isOnDuty: true },
  { id: 'st-3', name: 'Amit Kumar', role: 'Waiter', phone: '+91 98993 45678', isOnDuty: true },
  { id: 'st-4', name: 'Sunil Verma', role: 'Waiter', phone: '+91 98114 56789', isOnDuty: false },
];

function ensureDbExists(): AppDatabase {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }

  if (!fs.existsSync(DB_FILE)) {
    const initialDb: AppDatabase = {
      settings: INITIAL_SETTINGS,
      tables: INITIAL_TABLES,
      menu: INITIAL_MENU,
      orders: INITIAL_ORDERS,
      staff: INITIAL_STAFF,
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialDb, null, 2), 'utf-8');
    return initialDb;
  }

  try {
    const content = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(content) as AppDatabase;
    return parsed;
  } catch (err) {
    console.error('Error reading db.json, re-initializing:', err);
    const initialDb: AppDatabase = {
      settings: INITIAL_SETTINGS,
      tables: INITIAL_TABLES,
      menu: INITIAL_MENU,
      orders: INITIAL_ORDERS,
      staff: INITIAL_STAFF,
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialDb, null, 2), 'utf-8');
    return initialDb;
  }
}

export function getDatabase(): AppDatabase {
  return ensureDbExists();
}

export function saveDatabase(data: AppDatabase): void {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

// ---------------- MENU OPERATIONS ----------------
export function getMenu(): MenuItem[] {
  const db = getDatabase();
  return db.menu;
}

export function addMenuItem(item: Omit<MenuItem, 'id'>): MenuItem {
  const db = getDatabase();
  const newItem: MenuItem = {
    ...item,
    id: `dish-${Date.now()}`,
  };
  db.menu.push(newItem);
  saveDatabase(db);
  return newItem;
}

export function updateMenuItem(id: string, updates: Partial<MenuItem>): MenuItem | null {
  const db = getDatabase();
  const index = db.menu.findIndex((m) => m.id === id);
  if (index === -1) return null;
  db.menu[index] = { ...db.menu[index], ...updates };
  saveDatabase(db);
  return db.menu[index];
}

export function deleteMenuItem(id: string): boolean {
  const db = getDatabase();
  const initialLen = db.menu.length;
  db.menu = db.menu.filter((m) => m.id !== id);
  if (db.menu.length !== initialLen) {
    saveDatabase(db);
    return true;
  }
  return false;
}

export function toggleMenuItemStock(id: string): MenuItem | null {
  const db = getDatabase();
  const item = db.menu.find((m) => m.id === id);
  if (!item) return null;
  item.inStock = !item.inStock;
  saveDatabase(db);
  return item;
}

// ---------------- ORDERS OPERATIONS ----------------
export function getOrders(statusFilter?: OrderStatus, tableFilter?: number): Order[] {
  const db = getDatabase();
  let result = db.orders;
  if (statusFilter) {
    result = result.filter((o) => o.status === statusFilter);
  }
  if (tableFilter) {
    result = result.filter((o) => o.tableNumber === tableFilter);
  }
  return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function createOrder(data: {
  tableNumber: number;
  items: OrderItem[];
  cookingInstructions?: string;
}): Order {
  const db = getDatabase();
  const totalAmount = data.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const orderId = `ORD-${Math.floor(100 + Math.random() * 900)}`;
  const nowIso = new Date().toISOString();

  const newOrder: Order = {
    id: orderId,
    tableNumber: data.tableNumber,
    items: data.items,
    cookingInstructions: data.cookingInstructions,
    status: 'pending',
    totalAmount,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  db.orders.push(newOrder);

  // Update table state
  const table = db.tables.find((t) => t.tableNumber === data.tableNumber);
  if (table) {
    table.status = 'occupied';
    // recalculate active running total for table
    const activeOrders = db.orders.filter(
      (o) => o.tableNumber === data.tableNumber && o.status !== 'paid'
    );
    table.currentBill = activeOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  }

  saveDatabase(db);
  return newOrder;
}

export function updateOrderStatus(id: string, status: OrderStatus): Order | null {
  const db = getDatabase();
  const order = db.orders.find((o) => o.id === id);
  if (!order) return null;

  order.status = status;
  order.updatedAt = new Date().toISOString();

  // If status changed, recalculate table currentBill
  const table = db.tables.find((t) => t.tableNumber === order.tableNumber);
  if (table) {
    const activeOrders = db.orders.filter(
      (o) => o.tableNumber === order.tableNumber && o.status !== 'paid'
    );
    table.currentBill = activeOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    if (activeOrders.length === 0 && table.status !== 'bill_requested') {
      table.status = 'available';
    }
  }

  saveDatabase(db);
  return order;
}

// ---------------- TABLES OPERATIONS ----------------
export function getTables(): TableInfo[] {
  const db = getDatabase();
  // Ensure current bill and occupancy matches live orders
  db.tables.forEach((t) => {
    const activeOrders = db.orders.filter(
      (o) => o.tableNumber === t.tableNumber && o.status !== 'paid'
    );
    t.currentBill = activeOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    if (activeOrders.length > 0) {
      if (t.billRequested) {
        t.status = 'bill_requested';
      } else {
        t.status = 'occupied';
      }
    } else if (!t.waiterCalled && !t.billRequested) {
      t.status = 'available';
    }
  });
  return db.tables;
}

export function getTable(tableNumber: number): TableInfo | null {
  const tables = getTables();
  return tables.find((t) => t.tableNumber === tableNumber) || null;
}

export function callWaiter(tableNumber: number): TableInfo | null {
  const db = getDatabase();
  const table = db.tables.find((t) => t.tableNumber === tableNumber);
  if (!table) return null;
  table.waiterCalled = true;
  saveDatabase(db);
  return table;
}

export function dismissWaiter(tableNumber: number): TableInfo | null {
  const db = getDatabase();
  const table = db.tables.find((t) => t.tableNumber === tableNumber);
  if (!table) return null;
  table.waiterCalled = false;
  saveDatabase(db);
  return table;
}

export function requestBill(tableNumber: number): TableInfo | null {
  const db = getDatabase();
  const table = db.tables.find((t) => t.tableNumber === tableNumber);
  if (!table) return null;
  table.billRequested = true;
  table.status = 'bill_requested';
  saveDatabase(db);
  return table;
}

export function getTableOrders(tableNumber: number, includePaid = false): Order[] {
  const db = getDatabase();
  return db.orders.filter((o) => {
    if (o.tableNumber !== tableNumber) return false;
    if (!includePaid && o.status === 'paid') return false;
    return true;
  });
}

export interface BillCalculation {
  tableNumber: number;
  restaurantName: string;
  upiId: string;
  orders: Order[];
  itemsAggregated: { name: string; quantity: number; price: number; amount: number; isVeg: boolean }[];
  subtotal: number;
  discountPercentage: number;
  discountAmount: number;
  taxPercentage: number;
  taxAmount: number;
  grandTotal: number;
  upiUri: string;
}

export function generateBillData(
  tableNumber: number,
  discountPercentage = 0
): BillCalculation | null {
  const db = getDatabase();
  const activeOrders = db.orders.filter(
    (o) => o.tableNumber === tableNumber && o.status !== 'paid'
  );

  const itemMap = new Map<
    string,
    { name: string; quantity: number; price: number; amount: number; isVeg: boolean }
  >();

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
  const subtotal = itemsAggregated.reduce((sum, item) => sum + item.amount, 0);

  const discountAmount = Math.round((subtotal * discountPercentage) / 100);
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxPercentage = db.settings.gstPercentage || 5;
  const taxAmount = Math.round((taxableAmount * taxPercentage) / 100);
  const grandTotal = taxableAmount + taxAmount;

  // Construct exact UPI URI:
  // upi://pay?pa=<UPI_ID>&pn=<URL_ENCODED_RESTAURANT_NAME>&am=<GRAND_TOTAL>&cu=INR&tn=Table_<N>_Bill
  const encodedName = encodeURIComponent(db.settings.name);
  const upiUri = `upi://pay?pa=${db.settings.upiId}&pn=${encodedName}&am=${grandTotal}&cu=INR&tn=Table_${tableNumber}_Bill`;

  return {
    tableNumber,
    restaurantName: db.settings.name,
    upiId: db.settings.upiId,
    orders: activeOrders,
    itemsAggregated,
    subtotal,
    discountPercentage,
    discountAmount,
    taxPercentage,
    taxAmount,
    grandTotal,
    upiUri,
  };
}

export function markTablePaidAndFree(tableNumber: number): boolean {
  const db = getDatabase();
  const nowIso = new Date().toISOString();

  // Mark all active orders for this table as paid
  db.orders.forEach((o) => {
    if (o.tableNumber === tableNumber && o.status !== 'paid') {
      o.status = 'paid';
      o.updatedAt = nowIso;
    }
  });

  // Free table
  const table = db.tables.find((t) => t.tableNumber === tableNumber);
  if (table) {
    table.status = 'available';
    table.waiterCalled = false;
    table.billRequested = false;
    table.currentBill = 0;
  }

  saveDatabase(db);
  return true;
}

// ---------------- SETTINGS & STAFF ----------------
export function getSettings(): RestaurantSettings {
  const db = getDatabase();
  return db.settings;
}

export function updateSettings(updates: Partial<RestaurantSettings>): RestaurantSettings {
  const db = getDatabase();
  db.settings = { ...db.settings, ...updates };
  saveDatabase(db);
  return db.settings;
}

export function getStaff(): StaffMember[] {
  const db = getDatabase();
  return db.staff;
}

export function addStaff(staff: Omit<StaffMember, 'id'>): StaffMember {
  const db = getDatabase();
  const newStaff: StaffMember = {
    ...staff,
    id: `st-${Date.now()}`,
  };
  db.staff.push(newStaff);
  saveDatabase(db);
  return newStaff;
}

export function toggleStaffDuty(id: string): StaffMember | null {
  const db = getDatabase();
  const member = db.staff.find((s) => s.id === id);
  if (!member) return null;
  member.isOnDuty = !member.isOnDuty;
  saveDatabase(db);
  return member;
}

export function deleteStaff(id: string): boolean {
  const db = getDatabase();
  const initialLen = db.staff.length;
  db.staff = db.staff.filter((s) => s.id !== id);
  if (db.staff.length !== initialLen) {
    saveDatabase(db);
    return true;
  }
  return false;
}
