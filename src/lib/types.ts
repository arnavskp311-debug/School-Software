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
  id?: number;
  orderId?: string;
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  isVeg: boolean;
}

export type OrderStatus = 'pending' | 'preparing' | 'served' | 'paid';
export type PaymentStatus = 'unpaid' | 'under_review' | 'paid' | 'rejected';

export interface Order {
  id: string;
  tableNumber: number;
  items: OrderItem[];
  cookingInstructions?: string;
  status: OrderStatus;
  paymentStatus?: PaymentStatus;
  utrNumber?: string;
  upiVpaUsed?: string;
  paymentExpiresAt?: string;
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
  paymentStatus?: PaymentStatus;
  activeUtr?: string;
  paymentExpiresAt?: string;
  upiVpaUsed?: string;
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
  adminPin?: string;
  hasAdminPin?: boolean;
}

export interface UpiAccount {
  id: string;
  label: string;
  vpa: string;
  dailyLimit: number;
  isDefault: boolean;
  isActive: boolean;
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
  paymentStatus?: PaymentStatus;
  utrNumber?: string;
  paymentExpiresAt?: string;
}

export interface PaymentSession {
  tableNumber: number;
  restaurantName: string;
  activeVpa: string;
  paymentStatus: PaymentStatus;
  utrNumber?: string;
  rejectionReason?: string;
  paymentExpiresAt: string;
  itemsAggregated: { name: string; quantity: number; price: number; amount: number; isVeg: boolean }[];
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  grandTotal: number;
  upiUri: string;
}

export interface AppDatabase {
  settings: RestaurantSettings;
  tables: TableInfo[];
  menu: MenuItem[];
  orders: Order[];
  staff: StaffMember[];
  upiAccounts: UpiAccount[];
}
