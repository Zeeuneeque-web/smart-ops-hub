import type { AppData, Product, Purchase, Sale, WeeklyDataPoint, DailySummary } from "../types";
import { STORAGE_KEY } from "../constants";

export function genId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as AppData;
  } catch {}
  return {
    products: [],
    purchases: [],
    sales: [],
    workers: [],
    notifications: [],
    attendanceLogs: [],
    withdrawals: [],
  };
}

export function saveData(data: AppData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function getStock(productId: string, purchases: Purchase[], sales: Sale[]): number {
  const bought = purchases
    .filter((p) => p.productId === productId)
    .reduce((sum, p) => sum + p.quantity, 0);
  const sold = sales
    .filter((s) => s.productId === productId)
    .reduce((sum, s) => sum + s.quantity, 0);
  return bought - sold;
}

export function getDailySummary(dateStr: string, sales: Sale[], purchases: Purchase[]): DailySummary {
  const daySales = sales.filter((s) => s.date.startsWith(dateStr));
  const dayPurchases = purchases.filter((p) => p.date.startsWith(dateStr));
  const totalSales = daySales.reduce((s, v) => s + v.totalRevenue, 0);
  const totalPurchases = dayPurchases.reduce((s, v) => s + v.totalCost, 0);
  const netProfit = daySales.reduce((s, v) => s + v.profit, 0);
  const marginPercent = totalSales > 0 ? ((totalSales - totalPurchases) / totalSales) * 100 : 0;
  return {
    totalSales,
    totalPurchases,
    netProfit,
    marginPercent,
    saleCount: daySales.length,
    purchaseCount: dayPurchases.length,
  };
}

export function getWeeklyData(sales: Sale[], purchases: Purchase[]): WeeklyDataPoint[] {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const now = new Date();
  const result: WeeklyDataPoint[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split("T")[0];
    const daySales = sales.filter((s) => s.date.startsWith(key));
    const dayPurchases = purchases.filter((p) => p.date.startsWith(key));
    result.push({
      day: key,
      label: days[d.getDay()],
      sales: daySales.reduce((s, v) => s + v.totalRevenue, 0),
      purchases: dayPurchases.reduce((s, v) => s + v.totalCost, 0),
    });
  }
  return result;
}

export function getBestSellers(sales: Sale[]): { productId: string; productName: string; totalQuantity: number; totalRevenue: number }[] {
  const map = new Map<string, { productId: string; productName: string; totalQuantity: number; totalRevenue: number }>();
  for (const s of sales) {
    const existing = map.get(s.productId);
    if (existing) {
      existing.totalQuantity += s.quantity;
      existing.totalRevenue += s.totalRevenue;
    } else {
      map.set(s.productId, { productId: s.productId, productName: s.productName, totalQuantity: s.quantity, totalRevenue: s.totalRevenue });
    }
  }
  return Array.from(map.values()).sort((a, b) => b.totalQuantity - a.totalQuantity);
}

export function getMostProfitable(sales: Sale[]): { productId: string; productName: string; totalProfit: number; margin: number }[] {
  const map = new Map<string, { productId: string; productName: string; totalProfit: number; totalRevenue: number; totalCost: number }>();
  for (const s of sales) {
    const existing = map.get(s.productId);
    if (existing) {
      existing.totalProfit += s.profit;
      existing.totalRevenue += s.totalRevenue;
      existing.totalCost += s.purchaseCost * s.quantity;
    } else {
      map.set(s.productId, { productId: s.productId, productName: s.productName, totalProfit: s.profit, totalRevenue: s.totalRevenue, totalCost: s.purchaseCost * s.quantity });
    }
  }
  return Array.from(map.values())
    .map((item) => ({
      ...item,
      margin: item.totalRevenue > 0 ? ((item.totalRevenue - item.totalCost) / item.totalRevenue) * 100 : 0,
    }))
    .sort((a, b) => b.totalProfit - a.totalProfit);
}

export function getLowStockProducts(products: Product[], purchases: Purchase[], sales: Sale[]): Product[] {
  return products.filter((p) => getStock(p.id, purchases, sales) <= p.lowStockThreshold);
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

export function formatDateTime(iso: string): string {
  return `${formatDate(iso)} ${formatTime(iso)}`;
}

export function isToday(iso: string): boolean {
  return new Date(iso).toISOString().split("T")[0] === new Date().toISOString().split("T")[0];
}

export function calcProfit(salePrice: number, purchaseCost: number, quantity: number): number {
  return (salePrice - purchaseCost) * quantity;
}

export function calcProfitPerUnit(salePrice: number, purchaseCost: number): number {
  return salePrice - purchaseCost;
}

export function calcMargin(salePrice: number, purchaseCost: number): number {
  return purchaseCost > 0 ? ((salePrice - purchaseCost) / salePrice) * 100 : 0;
}

export function getProfitBadgeClass(profit: number): string {
  if (profit >= 0) return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300";
  return "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300";
}

export function speak(text: string): void {
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  }
}