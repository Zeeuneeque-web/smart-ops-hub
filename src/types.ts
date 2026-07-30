export type AppMode = "simple" | "pro";

export interface Product {
  id: string;
  name: string;
  category: string;
  unit: string;
  defaultPurchasePrice: number;
  defaultSalePrice: number;
  lowStockThreshold: number;
  createdAt: string;
}

export interface Purchase {
  id: string;
  productId: string;
  productName: string;
  cost: number;
  quantity: number;
  totalCost: number;
  date: string;
  notes?: string;
}

export interface Sale {
  id: string;
  productId: string;
  productName: string;
  salePrice: number;
  purchaseCost: number;
  quantity: number;
  totalRevenue: number;
  profit: number;
  profitPerUnit: number;
  date: string;
  notes?: string;
}

export interface Worker {
  id: string;
  name: string;
  role: string;
  phone: string;
  avatar: string;
  isActive: boolean;
  createdAt: string;
}

export interface Notification {
  id: string;
  type: "success" | "warning" | "error" | "info";
  message: string;
  timestamp: string;
  read: boolean;
}

export interface AttendanceLog {
  id: string;
  workerId: string;
  workerName: string;
  action: "sign-in" | "sign-out";
  timestamp: string;
}

export interface Withdrawal {
  id: string;
  productId: string;
  productName: string;
  unit: string;
  workerName: string;
  quantity: number;
  timestamp: string;
}

export interface WeeklyDataPoint {
  day: string;
  label: string;
  sales: number;
  purchases: number;
}

export interface DailySummary {
  totalSales: number;
  totalPurchases: number;
  netProfit: number;
  marginPercent: number;
  saleCount: number;
  purchaseCount: number;
}

export interface AppData {
  products: Product[];
  purchases: Purchase[];
  sales: Sale[];
  workers: Worker[];
  notifications: Notification[];
  attendanceLogs: AttendanceLog[];
  withdrawals: Withdrawal[];
}