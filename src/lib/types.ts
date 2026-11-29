export type DishCategory = 'Starters' | 'Main Course' | 'Breads & Rice' | 'Beverages' | 'Desserts';

export interface MenuItem {
  id: string;
  name: string;
  category: DishCategory | string;
  price: number;
  isVeg: boolean;
  description: string;
  isBestseller?: boolean;
  inStock: boolean;
  imageUrl?: string;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  isVeg: boolean;
}

export type OrderStatus = 'pending' | 'preparing' | 'served' | 'paid';

export interface Order {
  id: string;
  tableNumber: number;
  items: OrderItem[];
  cookingInstructions?: string;
  status: OrderStatus;
  totalAmount: number;
  createdAt: string;
  updatedAt: string;
}

export type TableStatus = 'available' | 'occupied' | 'bill_requested';

export interface TableInfo {
  tableNumber: number;
  status: TableStatus;
  waiterCalled: boolean;
  billRequested: boolean;
  currentBill?: number;
}

export type StaffRole = 'Manager' | 'Chef' | 'Waiter';

export interface StaffMember {
  id: string;
  name: string;
  role: StaffRole;
  phone: string;
  isOnDuty: boolean;
}

export interface RestaurantSettings {
  name: string;
  upiId: string;
  gstPercentage: number;
  address: string;
}

export interface AppDatabase {
  settings: RestaurantSettings;
  tables: TableInfo[];
  menu: MenuItem[];
  orders: Order[];
  staff: StaffMember[];
}
