import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  House, SquaresFour, Package, NotePencil, ChartPie, Star,
  IdentificationCard, QrCode, Scan, Bell, SpeakerHigh, Gear,
  CaretDown, Plus, Minus, Trash, PencilSimple, X, Check,
  Warning, Info, UserCircle, SignIn, SignOut, Clock, ArrowLeft,
  ToggleLeft, Crown, MagnifyingGlass, Receipt, Barcode, List,
  FilePlus, PlusCircle, XCircle, CheckCircle, ArrowClockwise,
  Cube, Graph, UserPlus, ArrowSquareOut, ChartBar, TrendUp,
  Coins, Lightbulb, ArrowDown, Clipboard, Fire, ArrowUp,
  Gift, ThumbsUp, HandGrabbing
} from "@phosphor-icons/react";
import { toast } from "sonner";

import type { AppMode, AppData, Product, Purchase, Sale, Worker, Notification, AttendanceLog, WeeklyDataPoint, Withdrawal } from "../types";
import { BRAND_NAME, STORAGE_KEY } from "../constants";
import {
  loadData, saveData, genId, getStock, getDailySummary, getWeeklyData,
  getBestSellers, getMostProfitable, getLowStockProducts,
  formatCurrency, formatDate, formatTime, formatDateTime, isToday,
  calcProfit, calcProfitPerUnit, calcMargin, getProfitBadgeClass, speak
} from "../utils/helpers";

/* ─────────────── Tabs ─────────────── */
type TabId = "dashboard" | "purchases" | "sales" | "products" | "inventory" | "rankings" | "workers" | "scanner" | "analytics";

interface TabDef {
  id: TabId;
  label: string;
  icon: React.ElementType;
  pro: boolean;
}

const TABS: TabDef[] = [
  { id: "dashboard", label: "Dashboard", icon: House, pro: false },
  { id: "purchases", label: "Purchases", icon: Receipt, pro: false },
  { id: "sales", label: "Sales", icon: Cube, pro: false },
  { id: "products", label: "Products", icon: Package, pro: false },
  { id: "inventory", label: "Inventory", icon: SquaresFour, pro: true },
  { id: "rankings", label: "Rankings", icon: Star, pro: true },
  { id: "workers", label: "Workers", icon: IdentificationCard, pro: true },
  { id: "scanner", label: "Scanner", icon: Scan, pro: true },
  { id: "analytics", label: "Analytics", icon: ChartBar, pro: true },
];

/* ─────────────── Modal Shell ─────────────── */
function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-emerald-100 dark:border-emerald-900/50 p-6"
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">{title}</h3>
              <button onClick={onClose} className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                <X size={20} className="text-slate-500" />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ─────────────── Confirm Dialog ─────────────── */
function ConfirmDialog({ open, onClose, onConfirm, title, message }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; message: string }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-slate-600 dark:text-slate-400 mb-6">{message}</p>
      <div className="flex gap-3 justify-end">
        <button onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">Cancel</button>
        <button onClick={onConfirm} className="px-4 py-2 rounded-lg bg-red-500 text-white hover:bg-red-600 transition-colors font-medium">Delete</button>
      </div>
    </Modal>
  );
}

/* ─────────────── Input Group ─────────────── */
function Input({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</label>
      <input
        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
        {...props}
      />
    </div>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
      >
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

/* ─────────────── Stat Card ─────────────── */
function StatCard({ label, value, sub, color }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <motion.div
      className="rounded-xl bg-white dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/50 p-4 shadow-sm hover:shadow-md transition-shadow"
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 200, damping: 18 }}
    >
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${color || "text-slate-800 dark:text-slate-100"}`}>{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
    </motion.div>
  );
}

/* ─────────────── Badge ─────────────── */
function ProfitBadge({ profit }: { profit: number }) {
  const isProfit = profit >= 0;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${getProfitBadgeClass(profit)}`}>
      {isProfit ? <Check size={12} weight="bold" /> : <Warning size={12} weight="bold" />}
      {isProfit ? "+" : ""}{formatCurrency(profit)}
    </span>
  );
}

/* ─────────────── Mini Bar Chart (recharts-free) ─────────────── */
function MiniBar({ data, color }: { data: number[]; color: string }) {
  const max = Math.max(...data, 1);
  return (
    <div className="flex items-end gap-1 h-8">
      {data.map((v, i) => (
        <div key={i} className="w-3 rounded-t-sm transition-all" style={{ height: `${(v / max) * 100}%`, backgroundColor: color }} />
      ))}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   MAIN APP COMPONENT
   ═══════════════════════════════════════════════ */
export default function BatchIQApp() {
  const [mode, setMode] = useState<AppMode>("simple");
  const [tab, setTab] = useState<TabId>("dashboard");
  const [data, setData] = useState<AppData>(() => loadData());

  const persist = useCallback((d: AppData) => { setData(d); saveData(d); }, []);

  // ── helpers ──
  const addNotification = useCallback((type: Notification["type"], message: string) => {
    const n: Notification = { id: genId(), type, message, timestamp: new Date().toISOString(), read: false };
    const next = { ...data, notifications: [n, ...data.notifications] };
    persist(next);
  }, [data, persist]);

  // ── Products ──
  const [productForm, setProductForm] = useState({ name: "", category: "General", unit: "pcs", purchasePrice: 0, salePrice: 0, lowStock: 10 });
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [deleteProduct, setDeleteProduct] = useState<Product | null>(null);

  const handleSaveProduct = () => {
    if (!productForm.name.trim()) { toast.error("Product name is required"); return; }
    if (editProduct) {
      const next = { ...data, products: data.products.map((p) => p.id === editProduct.id ? { ...p, name: productForm.name, category: productForm.category, unit: productForm.unit, defaultPurchasePrice: productForm.purchasePrice, defaultSalePrice: productForm.salePrice, lowStockThreshold: productForm.lowStock } : p) };
      persist(next); toast.success("Product updated"); setEditProduct(null);
    } else {
      const p: Product = { id: genId(), name: productForm.name, category: productForm.category, unit: productForm.unit, defaultPurchasePrice: productForm.purchasePrice, defaultSalePrice: productForm.salePrice, lowStockThreshold: productForm.lowStock, createdAt: new Date().toISOString() };
      persist({ ...data, products: [...data.products, p] }); toast.success("Product added");
    }
    setProductForm({ name: "", category: "General", unit: "pcs", purchasePrice: 0, salePrice: 0, lowStock: 10 });
  };

  const handleEditProduct = (p: Product) => {
    setProductForm({ name: p.name, category: p.category, unit: p.unit, purchasePrice: p.defaultPurchasePrice, salePrice: p.defaultSalePrice, lowStock: p.lowStockThreshold });
    setEditProduct(p);
  };

  const handleDeleteProduct = () => {
    if (!deleteProduct) return;
    persist({ ...data, products: data.products.filter((p) => p.id !== deleteProduct.id) });
    toast.success("Product deleted"); setDeleteProduct(null);
  };

  // ── Purchases ──
  const [purchaseForm, setPurchaseForm] = useState({ productId: "", cost: 0, quantity: 0, notes: "" });
  const [editPurchase, setEditPurchase] = useState<Purchase | null>(null);
  const [deletePurchase, setDeletePurchase] = useState<Purchase | null>(null);

  const handleSavePurchase = () => {
    if (!purchaseForm.productId || purchaseForm.cost <= 0 || purchaseForm.quantity <= 0) { toast.error("Fill all required fields"); return; }
    const product = data.products.find((p) => p.id === purchaseForm.productId);
    if (!product) return;
    if (editPurchase) {
      const next = { ...data, purchases: data.purchases.map((p) => p.id === editPurchase.id ? { ...p, productId: product.id, productName: product.name, cost: purchaseForm.cost, quantity: purchaseForm.quantity, totalCost: purchaseForm.cost * purchaseForm.quantity, notes: purchaseForm.notes } : p) };
      persist(next); toast.success("Purchase updated"); setEditPurchase(null);
    } else {
      const pu: Purchase = { id: genId(), productId: product.id, productName: product.name, cost: purchaseForm.cost, quantity: purchaseForm.quantity, totalCost: purchaseForm.cost * purchaseForm.quantity, date: new Date().toISOString(), notes: purchaseForm.notes || undefined };
      persist({ ...data, purchases: [pu, ...data.purchases] }); toast.success("Purchase logged");
    }
    setPurchaseForm({ productId: "", cost: 0, quantity: 0, notes: "" });
  };

  const handleEditPurchase = (p: Purchase) => {
    setPurchaseForm({ productId: p.productId, cost: p.cost, quantity: p.quantity, notes: p.notes || "" });
    setEditPurchase(p);
  };

  const handleDeletePurchase = () => {
    if (!deletePurchase) return;
    persist({ ...data, purchases: data.purchases.filter((p) => p.id !== deletePurchase.id) });
    toast.success("Purchase deleted"); setDeletePurchase(null);
  };

  // ── Sales ──
  const [saleForm, setSaleForm] = useState({ productId: "", salePrice: 0, quantity: 0, notes: "" });
  const [editSale, setEditSale] = useState<Sale | null>(null);
  const [deleteSale, setDeleteSale] = useState<Sale | null>(null);

  const handleSaveSale = () => {
    if (!saleForm.productId || saleForm.salePrice <= 0 || saleForm.quantity <= 0) { toast.error("Fill all required fields"); return; }
    const product = data.products.find((p) => p.id === saleForm.productId);
    if (!product) return;
    if (editSale) {
      const profit = calcProfit(saleForm.salePrice, product.defaultPurchasePrice, saleForm.quantity);
      const pU = calcProfitPerUnit(saleForm.salePrice, product.defaultPurchasePrice);
      const next = { ...data, sales: data.sales.map((s) => s.id === editSale.id ? { ...s, productId: product.id, productName: product.name, salePrice: saleForm.salePrice, purchaseCost: product.defaultPurchasePrice, quantity: saleForm.quantity, totalRevenue: saleForm.salePrice * saleForm.quantity, profit, profitPerUnit: pU } : s) };
      persist(next); toast.success("Sale updated"); setEditSale(null);
    } else {
      const profit = calcProfit(saleForm.salePrice, product.defaultPurchasePrice, saleForm.quantity);
      const pU = calcProfitPerUnit(saleForm.salePrice, product.defaultPurchasePrice);
      const s: Sale = { id: genId(), productId: product.id, productName: product.name, salePrice: saleForm.salePrice, purchaseCost: product.defaultPurchasePrice, quantity: saleForm.quantity, totalRevenue: saleForm.salePrice * saleForm.quantity, profit, profitPerUnit: pU, date: new Date().toISOString(), notes: saleForm.notes || undefined };
      persist({ ...data, sales: [s, ...data.sales] }); toast.success("Sale logged");
    }
    setSaleForm({ productId: "", salePrice: 0, quantity: 0, notes: "" });
  };

  const handleEditSale = (s: Sale) => {
    setSaleForm({ productId: s.productId, salePrice: s.salePrice, quantity: s.quantity, notes: s.notes || "" });
    setEditSale(s);
  };

  const handleDeleteSale = () => {
    if (!deleteSale) return;
    persist({ ...data, sales: data.sales.filter((s) => s.id !== deleteSale.id) });
    toast.success("Sale deleted"); setDeleteSale(null);
  };

  // ── Workers ──
  const [workerForm, setWorkerForm] = useState({ name: "", role: "", phone: "" });
  const [editWorker, setEditWorker] = useState<Worker | null>(null);
  const [deleteWorker, setDeleteWorker] = useState<Worker | null>(null);
  const [qrWorker, setQrWorker] = useState<Worker | null>(null);

  const handleSaveWorker = () => {
    if (!workerForm.name.trim() || !workerForm.role.trim()) { toast.error("Name and role are required"); return; }
    if (editWorker) {
      const next = { ...data, workers: data.workers.map((w) => w.id === editWorker.id ? { ...w, name: workerForm.name, role: workerForm.role, phone: workerForm.phone } : w) };
      persist(next); toast.success("Worker updated"); setEditWorker(null);
    } else {
      const w: Worker = { id: genId(), name: workerForm.name, role: workerForm.role, phone: workerForm.phone, avatar: workerForm.name.split(" ").map((s) => s[0]).join("").toUpperCase().slice(0, 2), isActive: true, createdAt: new Date().toISOString() };
      persist({ ...data, workers: [...data.workers, w] }); toast.success("Worker added");
    }
    setWorkerForm({ name: "", role: "", phone: "" });
  };

  const handleEditWorker = (w: Worker) => {
    setWorkerForm({ name: w.name, role: w.role, phone: w.phone });
    setEditWorker(w);
  };

  const handleDeleteWorker = () => {
    if (!deleteWorker) return;
    persist({ ...data, workers: data.workers.filter((w) => w.id !== deleteWorker.id) });
    toast.success("Worker deleted"); setDeleteWorker(null);
  };

  const handleToggleWorker = (workerId: string) => {
    const worker = data.workers.find((w) => w.id === workerId);
    if (!worker) return;
    const action = worker.isActive ? "sign-out" : "sign-in";
    const log: AttendanceLog = { id: genId(), workerId: worker.id, workerName: worker.name, action, timestamp: new Date().toISOString() };
    const next = { ...data, workers: data.workers.map((w) => w.id === workerId ? { ...w, isActive: !w.isActive } : w), attendanceLogs: [log, ...data.attendanceLogs] };
    persist(next);
    const msg = `${worker.name} ${action === "sign-in" ? "signed in" : "signed out"}`;
    toast.success(msg);
    addNotification(action === "sign-in" ? "success" : "info", msg);
    if (mode === "pro") speak(msg);
  };

  // ── Scanner ──
  const [scanning, setScanning] = useState(false);
  const [scanInput, setScanInput] = useState("");
  const scannerRef = useRef<HTMLVideoElement>(null);

  const handleScan = useCallback(() => {
    const worker = data.workers.find((w) => w.name.toLowerCase().includes(scanInput.toLowerCase()) || w.id.toLowerCase() === scanInput.toLowerCase());
    if (worker) {
      handleToggleWorker(worker.id);
      setScanInput("");
      setScanning(false);
    } else {
      toast.error("Worker not found");
    }
  }, [scanInput, data.workers, handleToggleWorker]);

  // ── Withdrawals (Pro) ──
  const [withdrawalForm, setWithdrawalForm] = useState({ productId: "", quantity: 0, workerName: "" });
  const [showWithdrawalForm, setShowWithdrawalForm] = useState(false);

  const handleAddWithdrawal = () => {
    if (!withdrawalForm.productId || withdrawalForm.quantity <= 0 || !withdrawalForm.workerName.trim()) {
      toast.error("Fill all required fields");
      return;
    }
    const product = data.products.find((p) => p.id === withdrawalForm.productId);
    if (!product) return;
    const stock = getStock(product.id, data.purchases, data.sales);
    if (withdrawalForm.quantity > stock) {
      toast.error(`Not enough stock. Only ${stock} ${product.unit} available`);
      return;
    }
    const w: Withdrawal = {
      id: genId(),
      productId: product.id,
      productName: product.name,
      unit: product.unit,
      workerName: withdrawalForm.workerName.trim(),
      quantity: withdrawalForm.quantity,
      timestamp: new Date().toISOString(),
    };
    persist({ ...data, withdrawals: [w, ...data.withdrawals] });
    toast.success(`Withdrawal logged: ${w.quantity} ${w.unit} of ${w.productName}`);
    addNotification("info", `${w.workerName} withdrew ${w.quantity} ${w.unit} of ${w.productName}`);
    if (mode === "pro") speak(`Withdrawal logged for ${w.productName}`);
    setWithdrawalForm({ productId: "", quantity: 0, workerName: "" });
    setShowWithdrawalForm(false);
  };

  // ── Advice Engine (Pro) ──
  const getAdvice = useCallback(() => {
    const cards: { id: string; icon: React.ElementType; title: string; description: string; color: string; bg: string }[] = [];
    const lowStock = getLowStockProducts(data.products, data.purchases, data.sales);
    const bestSellers = getBestSellers(data.sales);
    const mostProfitable = getMostProfitable(data.sales);
    const totalStock = data.products.reduce((s, p) => s + getStock(p.id, data.purchases, data.sales), 0);
    const totalSalesRev = data.sales.reduce((s, v) => s + v.totalRevenue, 0);
    const totalProfit = data.sales.reduce((s, v) => s + v.profit, 0);

    // Low stock advice
    if (lowStock.length > 0) {
      cards.push({
        id: "restock",
        icon: Warning,
        title: "Restock Alert",
        description: `${lowStock.length} product${lowStock.length > 1 ? "s are" : " is"} running low on stock. Consider restocking soon.`,
        color: "text-amber-600 dark:text-amber-400",
        bg: "bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800/50",
      });
    }

    // Top seller advice
    if (bestSellers.length > 0) {
      const top = bestSellers[0];
      cards.push({
        id: "top-seller",
        icon: ThumbsUp,
        title: "Top Performer",
        description: `"${top.productName}" is your best seller with ${top.totalQuantity} units sold. Keep it well-stocked!`,
        color: "text-emerald-600 dark:text-emerald-400",
        bg: "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800/50",
      });
    }

    // Profit margin advice
    if (mostProfitable.length > 0) {
      const topProfit = mostProfitable[0];
      if (topProfit.margin > 50) {
        cards.push({
          id: "high-margin",
          icon: Fire,
          title: "High Margin Star",
          description: `"${topProfit.productName}" has a ${topProfit.margin.toFixed(0)}% margin — your most profitable product!`,
          color: "text-rose-600 dark:text-rose-400",
          bg: "bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800/50",
        });
      }
    }

    // Inventory health advice
    if (totalStock > 0 && totalSalesRev > 0) {
      const turnover = totalSalesRev / totalStock;
      if (turnover < 1) {
        cards.push({
          id: "turnover",
          icon: TrendUp,
          title: "Inventory Turnover",
          description: `Your inventory turnover ratio is low (${turnover.toFixed(2)}). Consider promotions to move slow stock.`,
          color: "text-blue-600 dark:text-blue-400",
          bg: "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800/50",
        });
      }
    }

    // Worker activity advice
    const activeWorkers = data.workers.filter((w) => w.isActive);
    if (activeWorkers.length > 0 && data.workers.length > 0) {
      const pct = (activeWorkers.length / data.workers.length) * 100;
      if (pct < 50) {
        cards.push({
          id: "attendance",
          icon: UserCircle,
          title: "Low Attendance",
          description: `Only ${pct.toFixed(0)}% of workers are currently active. Consider checking in with your team.`,
          color: "text-purple-600 dark:text-purple-400",
          bg: "bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800/50",
        });
      }
    }

    // Profit summary
    if (totalProfit > 0) {
      cards.push({
        id: "profit-summary",
        icon: Coins,
        title: "Profit Snapshot",
        description: `Total profit across all sales: ${formatCurrency(totalProfit)}. Keep up the great work!`,
        color: "text-emerald-600 dark:text-emerald-400",
        bg: "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800/50",
      });
    } else if (totalProfit < 0) {
      cards.push({
        id: "profit-warning",
        icon: Warning,
        title: "Profit Warning",
        description: `You're running at a loss of ${formatCurrency(Math.abs(totalProfit))}. Review your pricing strategy.`,
        color: "text-red-600 dark:text-red-400",
        bg: "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800/50",
      });
    }

    // General positive advice
    if (data.products.length === 0) {
      cards.push({
        id: "get-started",
        icon: Lightbulb,
        title: "Get Started",
        description: "Add your first product to start tracking purchases, sales, and inventory.",
        color: "text-sky-600 dark:text-sky-400",
        bg: "bg-sky-50 dark:bg-sky-900/20 border-sky-200 dark:border-sky-800/50",
      });
    }

    return cards;
  }, [data, mode, addNotification]);

  // ── Notifications Feed ──
  const [showNotifications, setShowNotifications] = useState(false);
  const unreadCount = data.notifications.filter((n) => !n.read).length;

  const dismissNotification = (id: string) => {
    persist({ ...data, notifications: data.notifications.map((n) => n.id === id ? { ...n, read: true } : n) });
  };

  // ── Computed ──
  const today = getDailySummary(new Date().toISOString().split("T")[0], data.sales, data.purchases);
  const weeklyData = getWeeklyData(data.sales, data.purchases);
  const lowStock = getLowStockProducts(data.products, data.purchases, data.sales);
  const bestSellers = getBestSellers(data.sales);
  const mostProfitable = getMostProfitable(data.sales);

  const visibleTabs = TABS.filter((t) => !t.pro || mode === "pro");

  // ── Render ──
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100">
      {/* ════ HEADER ════ */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg border-b border-slate-100 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center shadow-sm">
              <span className="text-white text-xs font-bold tracking-tight">IQ</span>
            </div>
            <div>
              <h1 className="text-sm font-bold text-slate-800 dark:text-slate-100 leading-tight">{BRAND_NAME}</h1>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 leading-tight">{mode === "pro" ? "Professional" : "Simple"}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Notifications Bell */}
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Bell size={20} className="text-slate-500" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>
            {/* Mode Toggle */}
            <button
              onClick={() => setMode(mode === "simple" ? "pro" : "simple")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                mode === "pro"
                  ? "bg-emerald-500 text-white shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
              }`}
            >
              <ToggleLeft size={14} weight={mode === "pro" ? "fill" : "regular"} />
              {mode === "pro" ? "Pro" : "Simple"}
            </button>
          </div>
        </div>
      </header>

      {/* ════ NOTIFICATIONS PANEL ════ */}
      <AnimatePresence>
        {showNotifications && (
          <motion.div
            className="fixed right-4 top-16 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
          >
            <div className="p-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-sm font-semibold">Notifications</span>
              <button
                onClick={() => {
                  const next = { ...data, notifications: data.notifications.map((n) => ({ ...n, read: true })) };
                  persist(next);
                }}
                className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Mark all read
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto">
              {data.notifications.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-400">No notifications yet</div>
              ) : (
                data.notifications.map((n) => (
                  <div key={n.id} className={`flex items-start gap-3 p-3 border-b border-slate-50 dark:border-slate-800/50 ${!n.read ? "bg-emerald-50/50 dark:bg-emerald-900/10" : ""}`}>
                    <div className={`mt-0.5 w-2 h-2 rounded-full flex-shrink-0 ${
                      n.type === "success" ? "bg-emerald-500" : n.type === "warning" ? "bg-amber-500" : n.type === "error" ? "bg-red-500" : "bg-blue-500"
                    }`} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-slate-700 dark:text-slate-300">{n.message}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{formatTime(n.timestamp)}</p>
                    </div>
                    <button onClick={() => dismissNotification(n.id)} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                      <X size={12} className="text-slate-400" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ════ MAIN CONTENT ════ */}
      <main className="max-w-6xl mx-auto px-4 pb-24 pt-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ type: "spring", stiffness: 200, damping: 22 }}
          >
            {/* ─── DASHBOARD ─── */}
            {tab === "dashboard" && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">Today's Overview</h2>
                  <span className="text-xs text-slate-400">{formatDate(new Date().toISOString())}</span>
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <StatCard label="Sales" value={formatCurrency(today.totalSales)} color="text-emerald-600 dark:text-emerald-400" sub={`${today.saleCount} transactions`} />
                  <StatCard label="Purchases" value={formatCurrency(today.totalPurchases)} sub={`${today.purchaseCount} orders`} />
                  <StatCard label="Net Profit" value={formatCurrency(today.netProfit)} color={today.netProfit >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-500"} />
                  <StatCard label="Margin" value={`${today.marginPercent.toFixed(1)}%`} color={today.marginPercent >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-500"} />
                </div>

                {/* Weekly Trend */}
                <div className="rounded-xl bg-white dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/50 p-4">
                  <h3 className="text-sm font-semibold mb-4">Weekly Trend</h3>
                  <div className="space-y-3">
                    {weeklyData.map((d) => (
                      <div key={d.day} className="flex items-center gap-3">
                        <span className="w-8 text-xs font-medium text-slate-500">{d.label}</span>
                        <div className="flex-1 flex items-center gap-1">
                          <div className="flex-1 h-3 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-emerald-500 transition-all"
                              style={{ width: `${Math.min((d.sales / Math.max(...weeklyData.map((w) => w.sales), 1)) * 100, 100)}%` }}
                            />
                          </div>
                          <span className="w-16 text-right text-xs font-medium text-emerald-600 dark:text-emerald-400">{formatCurrency(d.sales)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Low Stock Alert (Pro) */}
                {mode === "pro" && lowStock.length > 0 && (
                  <motion.div
                    className="rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 p-4"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Warning size={18} className="text-amber-600 dark:text-amber-400" weight="fill" />
                      <h3 className="text-sm font-semibold text-amber-800 dark:text-amber-300">Low Stock Alert</h3>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {lowStock.slice(0, 5).map((p) => (
                        <span key={p.id} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-800/40 text-amber-700 dark:text-amber-300 text-xs font-medium">
                          {p.name}
                          <span className="text-amber-500">({getStock(p.id, data.purchases, data.sales)} left)</span>
                        </span>
                      ))}
                      {lowStock.length > 5 && <span className="text-xs text-amber-500 self-center">+{lowStock.length - 5} more</span>}
                    </div>
                  </motion.div>
                )}
              </div>
            )}

            {/* ─── PURCHASES ─── */}
            {tab === "purchases" && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold">Purchases</h2>
                {/* Form */}
                <div className="rounded-xl bg-white dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/50 p-4 space-y-3">
                  <h3 className="text-sm font-semibold">{editPurchase ? "Edit Purchase" : "Log New Purchase"}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Select
                      label="Product"
                      value={purchaseForm.productId}
                      onChange={(v) => setPurchaseForm({ ...purchaseForm, productId: v })}
                      options={[{ value: "", label: "Select product..." }, ...data.products.map((p) => ({ value: p.id, label: p.name }))]}
                    />
                    <Input label="Cost per unit" type="number" step="0.01" min="0" value={purchaseForm.cost || ""} onChange={(e) => setPurchaseForm({ ...purchaseForm, cost: parseFloat(e.target.value) || 0 })} />
                    <Input label="Quantity" type="number" min="1" value={purchaseForm.quantity || ""} onChange={(e) => setPurchaseForm({ ...purchaseForm, quantity: parseInt(e.target.value) || 0 })} />
                    <Input label="Notes (optional)" value={purchaseForm.notes} onChange={(e) => setPurchaseForm({ ...purchaseForm, notes: e.target.value })} />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={handleSavePurchase} className="px-4 py-2 rounded-lg bg-emerald-500 text-white text-sm font-medium hover:bg-emerald-600 transition-colors">
                      {editPurchase ? "Update" : "Add Purchase"}
                    </button>
                    {editPurchase && (
                      <button onClick={() => { setEditPurchase(null); setPurchaseForm({ productId: "", cost: 0, quantity: 0, notes: "" }); }} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
                {/* List */}
                <div className="space-y-2">
                  {data.purchases.map((p) => (
                    <motion.div key={p.id} layout className="rounded-xl bg-white dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/50 p-4 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center flex-shrink-0">
                        <Receipt size={20} className="text-slate-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{p.productName}</p>
                        <p className="text-xs text-slate-400">{p.quantity} × {formatCurrency(p.cost)} = <span className="font-medium text-slate-600 dark:text-slate-300">{formatCurrency(p.totalCost)}</span></p>
                        <p className="text-[10px] text-slate-400 mt-0.5">{formatDate(p.date)}</p>
                      </div>
                      {mode === "pro" && (
                        <div className="flex gap-1">
                          <button onClick={() => handleEditPurchase(p)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                            <PencilSimple size={16} className="text-slate-400" />
                          </button>
                          <button onClick={() => setDeletePurchase(p)} className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                            <Trash size={16} className="text-red-400" />
                          </button>
                        </div>
                      )}
                    </motion.div>
                  ))}
                  {data.purchases.length === 0 && (
                    <div className="text-center py-10 text-sm text-slate-400">No purchases logged yet</div>
                  )}
                </div>
              </div>
            )}

            {/* ─── SALES ─── */}
            {tab === "sales" && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold">Sales</h2>
                {/* Form */}
                <div className="rounded-xl bg-white dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/50 p-4 space-y-3">
                  <h3 className="text-sm font-semibold">{editSale ? "Edit Sale" : "Log New Sale"}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Select
                      label="Product"
                      value={saleForm.productId}
                      onChange={(v) => {
                        const product = data.products.find((p) => p.id === v);
                        setSaleForm({ ...saleForm, productId: v, salePrice: product?.defaultSalePrice || 0 });
                      }}
                      options={[{ value: "", label: "Select product..." }, ...data.products.map((p) => ({ value: p.id, label: p.name }))]}
                    />
                    <Input label="Sale Price" type="number" step="0.01" min="0" value={saleForm.salePrice || ""} onChange={(e) => setSaleForm({ ...saleForm, salePrice: parseFloat(e.target.value) || 0 })} />
                    <Input label="Quantity" type="number" min="1" value={saleForm.quantity || ""} onChange={(e) => setSaleForm({ ...saleForm, quantity: parseInt(e.target.value) || 0 })} />
                    <Input label="Notes (optional)" value={saleForm.notes} onChange={(e) => setSaleForm({ ...saleForm, notes: e.target.value })} />
                  </div>
                  {saleForm.productId && saleForm.salePrice > 0 && saleForm.quantity > 0 && (() => {
                    const product = data.products.find((p) => p.id === saleForm.productId);
                    if (!product) return null;
                    const profit = calcProfit(saleForm.salePrice, product.defaultPurchasePrice, saleForm.quantity);
                    return (
                      <div className="flex items-center gap-2 text-sm">
                        <span className="text-slate-500">Profit:</span>
                        <ProfitBadge profit={profit} />
                        <span className="text-xs text-slate-400">(Margin: {calcMargin(saleForm.salePrice, product.defaultPurchasePrice).toFixed(0)}%)</span>
                      </div>
                    );
                  })()}
                  <div className="flex gap-2">
                    <button onClick={handleSaveSale} className="px-4 py-2 rounded-lg bg-emerald-500 text-white text-sm font-medium hover:bg-emerald-600 transition-colors">
                      {editSale ? "Update" : "Add Sale"}
                    </button>
                    {editSale && (
                      <button onClick={() => { setEditSale(null); setSaleForm({ productId: "", salePrice: 0, quantity: 0, notes: "" }); }} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
                {/* List */}
                <div className="space-y-2">
                  {data.sales.map((s) => (
                    <motion.div key={s.id} layout className="rounded-xl bg-white dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/50 p-4 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center flex-shrink-0">
                        <Cube size={20} className="text-slate-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{s.productName}</p>
                        <p className="text-xs text-slate-400">{s.quantity} × {formatCurrency(s.salePrice)} = <span className="font-medium text-slate-600 dark:text-slate-300">{formatCurrency(s.totalRevenue)}</span></p>
                        <div className="flex items-center gap-2 mt-1">
                          <ProfitBadge profit={s.profit} />
                          <span className="text-[10px] text-slate-400">{formatDate(s.date)}</span>
                        </div>
                      </div>
                      {mode === "pro" && (
                        <div className="flex gap-1">
                          <button onClick={() => handleEditSale(s)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                            <PencilSimple size={16} className="text-slate-400" />
                          </button>
                          <button onClick={() => setDeleteSale(s)} className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                            <Trash size={16} className="text-red-400" />
                          </button>
                        </div>
                      )}
                    </motion.div>
                  ))}
                  {data.sales.length === 0 && (
                    <div className="text-center py-10 text-sm text-slate-400">No sales logged yet</div>
                  )}
                </div>
              </div>
            )}

            {/* ─── PRODUCTS ─── */}
            {tab === "products" && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold">Products</h2>
                {/* Form */}
                <div className="rounded-xl bg-white dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/50 p-4 space-y-3">
                  <h3 className="text-sm font-semibold">{editProduct ? "Edit Product" : "Add New Product"}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label="Product Name" value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} />
                    <Select
                      label="Category"
                      value={productForm.category}
                      onChange={(v) => setProductForm({ ...productForm, category: v })}
                      options={["Bakery", "Beverages", "Dairy", "Produce", "Meat", "Chemicals", "Crafts", "General"].map((c) => ({ value: c, label: c }))}
                    />
                    <Select
                      label="Unit"
                      value={productForm.unit}
                      onChange={(v) => setProductForm({ ...productForm, unit: v })}
                      options={["pcs", "kg", "L", "box", "pack", "bottle", "bag"].map((u) => ({ value: u, label: u }))}
                    />
                    <Input label="Purchase Price" type="number" step="0.01" min="0" value={productForm.purchasePrice || ""} onChange={(e) => setProductForm({ ...productForm, purchasePrice: parseFloat(e.target.value) || 0 })} />
                    <Input label="Sale Price" type="number" step="0.01" min="0" value={productForm.salePrice || ""} onChange={(e) => setProductForm({ ...productForm, salePrice: parseFloat(e.target.value) || 0 })} />
                    <Input label="Low Stock Threshold" type="number" min="0" value={productForm.lowStock || ""} onChange={(e) => setProductForm({ ...productForm, lowStock: parseInt(e.target.value) || 0 })} />
                  </div>
                  {productForm.purchasePrice > 0 && productForm.salePrice > 0 && (
                    <div className="text-sm text-slate-500">
                      Margin: <span className="font-medium text-emerald-600 dark:text-emerald-400">{calcMargin(productForm.salePrice, productForm.purchasePrice).toFixed(0)}%</span>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <button onClick={handleSaveProduct} className="px-4 py-2 rounded-lg bg-emerald-500 text-white text-sm font-medium hover:bg-emerald-600 transition-colors">
                      {editProduct ? "Update" : "Add Product"}
                    </button>
                    {editProduct && (
                      <button onClick={() => { setEditProduct(null); setProductForm({ name: "", category: "General", unit: "pcs", purchasePrice: 0, salePrice: 0, lowStock: 10 }); }} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
                {/* List */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {data.products.map((p) => {
                    const stock = getStock(p.id, data.purchases, data.sales);
                    const isLow = stock <= p.lowStockThreshold;
                    return (
                      <motion.div key={p.id} layout className="rounded-xl bg-white dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/50 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{p.name}</p>
                            <p className="text-xs text-slate-400">{p.category} · {p.unit}</p>
                          </div>
                          {mode === "pro" && (
                            <div className="flex gap-1">
                              <button onClick={() => handleEditProduct(p)} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                                <PencilSimple size={14} className="text-slate-400" />
                              </button>
                              <button onClick={() => setDeleteProduct(p)} className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                                <Trash size={14} className="text-red-400" />
                              </button>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-2 text-xs">
                          <span className="text-slate-500">Buy: {formatCurrency(p.defaultPurchasePrice)}</span>
                          <span className="text-slate-500">Sell: {formatCurrency(p.defaultSalePrice)}</span>
                          <span className={`font-medium ${isLow ? "text-red-500" : "text-emerald-500"}`}>
                            Stock: {stock}
                          </span>
                        </div>
                        {isLow && (
                          <div className="mt-2 flex items-center gap-1 text-[10px] text-red-500 font-medium">
                            <Warning size={10} weight="fill" /> Low stock
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ─── INVENTORY (Pro) ─── */}
            {tab === "inventory" && mode === "pro" && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold">Inventory</h2>
                {lowStock.length > 0 && (
                  <motion.div
                    className="rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 p-4"
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Warning size={18} className="text-red-500" weight="fill" />
                      <h3 className="text-sm font-semibold text-red-700 dark:text-red-300">Low Stock Items</h3>
                    </div>
                    <div className="space-y-1.5">
                      {lowStock.map((p) => (
                        <div key={p.id} className="flex items-center justify-between text-sm">
                          <span className="text-red-700 dark:text-red-300">{p.name}</span>
                          <span className="text-red-500 font-medium">{getStock(p.id, data.purchases, data.sales)} {p.unit} remaining</span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {data.products.map((p) => {
                    const stock = getStock(p.id, data.purchases, data.sales);
                    const isLow = stock <= p.lowStockThreshold;
                    return (
                      <motion.div key={p.id} layout className={`rounded-xl border p-4 ${
                        isLow
                          ? "bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800/50"
                          : "bg-white dark:bg-slate-800/80 border-slate-100 dark:border-slate-700/50"
                      }`}>
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium">{p.name}</p>
                          <span className={`text-xs font-bold ${isLow ? "text-red-500" : "text-emerald-500"}`}>
                            {stock} {p.unit}
                          </span>
                        </div>
                        <div className="mt-2 h-2 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${isLow ? "bg-red-500" : "bg-emerald-500"}`}
                            style={{ width: `${Math.min((stock / 50) * 100, 100)}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                          <span>Threshold: {p.lowStockThreshold}</span>
                          <span>Buy: {formatCurrency(p.defaultPurchasePrice)}</span>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>

                {/* ─── Withdrawal Form ─── */}
                <div className="rounded-xl bg-white dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/50 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Clipboard size={16} className="text-slate-400" />
                      <h3 className="text-sm font-semibold">Withdrawals</h3>
                    </div>
                    <button
                      onClick={() => setShowWithdrawalForm(!showWithdrawalForm)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 text-xs font-medium hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors"
                    >
                      <Plus size={14} />
                      {showWithdrawalForm ? "Cancel" : "New Withdrawal"}
                    </button>
                  </div>

                  <AnimatePresence>
                    {showWithdrawalForm && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-700/50">
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <Select
                              label="Product"
                              value={withdrawalForm.productId}
                              onChange={(v) => setWithdrawalForm({ ...withdrawalForm, productId: v })}
                              options={[{ value: "", label: "Select product..." }, ...data.products.map((p) => ({ value: p.id, label: p.name }))]}
                            />
                            <Input
                              label="Quantity"
                              type="number"
                              min="1"
                              value={withdrawalForm.quantity || ""}
                              onChange={(e) => setWithdrawalForm({ ...withdrawalForm, quantity: parseInt(e.target.value) || 0 })}
                            />
                            <Input
                              label="Worker Name"
                              value={withdrawalForm.workerName}
                              onChange={(e) => setWithdrawalForm({ ...withdrawalForm, workerName: e.target.value })}
                              placeholder="e.g. John"
                            />
                          </div>
                          <div className="flex gap-2">
                            <button onClick={handleAddWithdrawal} className="px-4 py-2 rounded-lg bg-emerald-500 text-white text-sm font-medium hover:bg-emerald-600 transition-colors">
                              <ArrowDown size={16} className="inline mr-1" />
                              Log Withdrawal
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Withdrawal Activity Stream */}
                  <div className="mt-3 space-y-1.5 max-h-48 overflow-y-auto">
                    {data.withdrawals.slice(0, 20).map((w) => (
                      <div key={w.id} className="flex items-center gap-2 text-xs text-slate-500 py-1.5 border-b border-slate-50 dark:border-slate-800/50 last:border-0">
                        <div className="w-6 h-6 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center flex-shrink-0">
                          <HandGrabbing size={12} className="text-amber-600 dark:text-amber-400" />
                        </div>
                        <span className="font-medium text-slate-700 dark:text-slate-300">{w.workerName}</span>
                        <span>withdrew</span>
                        <span className="font-medium text-amber-600 dark:text-amber-400">{w.quantity} {w.unit}</span>
                        <span className="text-slate-400">of {w.productName}</span>
                        <span className="text-slate-400 ml-auto">· {formatTime(w.timestamp)}</span>
                      </div>
                    ))}
                    {data.withdrawals.length === 0 && (
                      <p className="text-xs text-slate-400 text-center py-4">No withdrawals recorded yet</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ─── RANKINGS (Pro) ─── */}
            {tab === "rankings" && mode === "pro" && (
              <div className="space-y-6">
                <h2 className="text-lg font-bold">Rankings</h2>
                {/* Best Sellers */}
                <div className="rounded-xl bg-white dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/50 p-4">
                  <div className="flex items-center gap-2 mb-4">
                    <Crown size={18} className="text-amber-500" weight="fill" />
                    <h3 className="text-sm font-semibold">Best Sellers</h3>
                  </div>
                  <div className="space-y-2">
                    {bestSellers.map((item, i) => (
                      <div key={item.productId} className="flex items-center gap-3">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                          i === 0 ? "bg-amber-100 text-amber-700 dark:bg-amber-800/40 dark:text-amber-300" :
                          i === 1 ? "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300" :
                          i === 2 ? "bg-orange-100 text-orange-700 dark:bg-orange-800/40 dark:text-orange-300" :
                          "bg-slate-50 text-slate-400 dark:bg-slate-800 dark:text-slate-500"
                        }`}>{i + 1}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{item.productName}</p>
                          <p className="text-xs text-slate-400">{item.totalQuantity} units sold</p>
                        </div>
                        <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">{formatCurrency(item.totalRevenue)}</span>
                      </div>
                    ))}
                    {bestSellers.length === 0 && <p className="text-center text-sm text-slate-400 py-4">No sales data yet</p>}
                  </div>
                </div>
                {/* Most Profitable */}
                <div className="rounded-xl bg-white dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/50 p-4">
                  <div className="flex items-center gap-2 mb-4">
                    <Star size={18} className="text-emerald-500" weight="fill" />
                    <h3 className="text-sm font-semibold">Most Profitable Products</h3>
                  </div>
                  <div className="space-y-2">
                    {mostProfitable.map((item, i) => (
                      <div key={item.productId} className="flex items-center gap-3">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                          i === 0 ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-800/40 dark:text-emerald-300" :
                          i === 1 ? "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300" :
                          i === 2 ? "bg-blue-100 text-blue-700 dark:bg-blue-800/40 dark:text-blue-300" :
                          "bg-slate-50 text-slate-400 dark:bg-slate-800 dark:text-slate-500"
                        }`}>{i + 1}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{item.productName}</p>
                          <p className="text-xs text-slate-400">Margin: {item.margin.toFixed(0)}%</p>
                        </div>
                        <ProfitBadge profit={item.totalProfit} />
                      </div>
                    ))}
                    {mostProfitable.length === 0 && <p className="text-center text-sm text-slate-400 py-4">No sales data yet</p>}
                  </div>
                </div>
              </div>
            )}

            {/* ─── WORKERS (Pro) ─── */}
            {tab === "workers" && mode === "pro" && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold">Workers</h2>
                {/* Form */}
                <div className="rounded-xl bg-white dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/50 p-4 space-y-3">
                  <h3 className="text-sm font-semibold">{editWorker ? "Edit Worker" : "Add New Worker"}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label="Full Name" value={workerForm.name} onChange={(e) => setWorkerForm({ ...workerForm, name: e.target.value })} />
                    <Input label="Role" value={workerForm.role} onChange={(e) => setWorkerForm({ ...workerForm, role: e.target.value })} />
                    <Input label="Phone" value={workerForm.phone} onChange={(e) => setWorkerForm({ ...workerForm, phone: e.target.value })} />
                  </div>
                  <div className="flex gap-2">
                    <button onClick={handleSaveWorker} className="px-4 py-2 rounded-lg bg-emerald-500 text-white text-sm font-medium hover:bg-emerald-600 transition-colors">
                      {editWorker ? "Update" : "Add Worker"}
                    </button>
                    {editWorker && (
                      <button onClick={() => { setEditWorker(null); setWorkerForm({ name: "", role: "", phone: "" }); }} className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-sm text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
                {/* List */}
                <div className="space-y-2">
                  {data.workers.map((w) => (
                    <motion.div key={w.id} layout className="rounded-xl bg-white dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/50 p-4 flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${
                        w.isActive
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                          : "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400"
                      }`}>
                        {w.avatar}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{w.name}</p>
                          <span className={`w-2 h-2 rounded-full ${w.isActive ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"}`} />
                        </div>
                        <p className="text-xs text-slate-400">{w.role} · {w.phone}</p>
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => { setQrWorker(w); }} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors" title="Show QR Code">
                          <QrCode size={16} className="text-slate-400" />
                        </button>
                        <button onClick={() => handleToggleWorker(w.id)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors" title={w.isActive ? "Sign Out" : "Sign In"}>
                          {w.isActive ? <SignOut size={16} className="text-amber-500" /> : <SignIn size={16} className="text-emerald-500" />}
                        </button>
                        <button onClick={() => handleEditWorker(w)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                          <PencilSimple size={16} className="text-slate-400" />
                        </button>
                        <button onClick={() => setDeleteWorker(w)} className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                          <Trash size={16} className="text-red-400" />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                  {data.workers.length === 0 && (
                    <div className="text-center py-10 text-sm text-slate-400">No workers added yet</div>
                  )}
                </div>
                {/* Attendance Log */}
                <div className="rounded-xl bg-white dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/50 p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Clock size={16} className="text-slate-400" />
                    <h3 className="text-sm font-semibold">Attendance Log</h3>
                  </div>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {data.attendanceLogs.slice(0, 20).map((log) => (
                      <div key={log.id} className="flex items-center gap-2 text-xs text-slate-500">
                        <span className={`w-1.5 h-1.5 rounded-full ${log.action === "sign-in" ? "bg-emerald-500" : "bg-amber-500"}`} />
                        <span className="font-medium text-slate-700 dark:text-slate-300">{log.workerName}</span>
                        <span>{log.action === "sign-in" ? "signed in" : "signed out"}</span>
                        <span className="text-slate-400">· {formatTime(log.timestamp)}</span>
                      </div>
                    ))}
                    {data.attendanceLogs.length === 0 && (
                      <p className="text-xs text-slate-400 text-center py-4">No attendance records yet</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ─── SCANNER (Pro) ─── */}
            {tab === "scanner" && mode === "pro" && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold">QR Scanner</h2>
                <div className="rounded-xl bg-white dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/50 p-6 text-center space-y-4">
                  <div className="mx-auto w-24 h-24 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 border-2 border-dashed border-emerald-300 dark:border-emerald-700 flex items-center justify-center">
                    <Scan size={40} className="text-emerald-500" />
                  </div>
                  <p className="text-sm text-slate-500">Enter worker name or ID to scan them in/out</p>
                  <div className="flex gap-2 max-w-sm mx-auto">
                    <input
                      value={scanInput}
                      onChange={(e) => setScanInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleScan()}
                      placeholder="Worker name or ID..."
                      className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                    />
                    <button onClick={handleScan} className="px-4 py-2.5 rounded-lg bg-emerald-500 text-white text-sm font-medium hover:bg-emerald-600 transition-colors">
                      Scan
                    </button>
                  </div>
                  <p className="text-xs text-slate-400">On mobile, use the camera to scan worker QR codes</p>
                </div>
                {/* Recent Scanner Activity */}
                <div className="rounded-xl bg-white dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/50 p-4">
                  <h3 className="text-sm font-semibold mb-3">Recent Activity</h3>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {data.attendanceLogs.slice(0, 10).map((log) => (
                      <div key={log.id} className="flex items-center gap-2 text-xs">
                        <span className={`w-1.5 h-1.5 rounded-full ${log.action === "sign-in" ? "bg-emerald-500" : "bg-amber-500"}`} />
                        <span className="font-medium text-slate-700 dark:text-slate-300">{log.workerName}</span>
                        <span className="text-slate-500">{log.action === "sign-in" ? "signed in" : "signed out"}</span>
                        <span className="text-slate-400">· {formatTime(log.timestamp)}</span>
                      </div>
                    ))}
                    {data.attendanceLogs.length === 0 && (
                      <p className="text-xs text-slate-400 text-center py-4">No activity yet</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ─── ANALYTICS (Pro) ─── */}
            {tab === "analytics" && mode === "pro" && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">Analytics & Advice</h2>
                  <span className="text-xs text-slate-400">{formatDate(new Date().toISOString())}</span>
                </div>

                {/* Advice Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {getAdvice().map((card) => (
                    <motion.div
                      key={card.id}
                      className={`rounded-xl border p-4 ${card.bg}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ type: "spring", stiffness: 200, damping: 18 }}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 bg-white dark:bg-slate-800 shadow-sm`}>
                          <card.icon size={22} className={card.color} weight="fill" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className={`text-sm font-semibold ${card.color}`}>{card.title}</h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{card.description}</p>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Income vs Expenses Chart */}
                <div className="rounded-xl bg-white dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/50 p-4">
                  <div className="flex items-center gap-2 mb-4">
                    <TrendUp size={18} className="text-emerald-500" />
                    <h3 className="text-sm font-semibold">Income vs Expenses (Weekly)</h3>
                  </div>
                  <div className="space-y-3">
                    {weeklyData.map((d) => (
                      <div key={d.day} className="flex items-center gap-3">
                        <span className="w-8 text-xs font-medium text-slate-500">{d.label}</span>
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-emerald-500 w-12 text-right">{formatCurrency(d.sales)}</span>
                            <div className="flex-1 h-2 rounded-full bg-emerald-100 dark:bg-emerald-900/30 overflow-hidden">
                              <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${Math.min((d.sales / Math.max(...weeklyData.map((w) => w.sales), 1)) * 100, 100)}%` }} />
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-rose-500 w-12 text-right">{formatCurrency(d.purchases)}</span>
                            <div className="flex-1 h-2 rounded-full bg-rose-100 dark:bg-rose-900/30 overflow-hidden">
                              <div className="h-full rounded-full bg-rose-500 transition-all" style={{ width: `${Math.min((d.purchases / Math.max(...weeklyData.map((w) => w.purchases), 1)) * 100, 100)}%` }} />
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-4 mt-3 text-xs text-slate-400">
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Income</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500" /> Expenses</span>
                  </div>
                </div>

                {/* Top Sold Products */}
                <div className="rounded-xl bg-white dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/50 p-4">
                  <div className="flex items-center gap-2 mb-4">
                    <Fire size={18} className="text-amber-500" />
                    <h3 className="text-sm font-semibold">Top Sold Products</h3>
                  </div>
                  <div className="space-y-2">
                    {bestSellers.slice(0, 5).map((item, i) => (
                      <div key={item.productId} className="flex items-center gap-3">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                          i === 0 ? "bg-amber-100 text-amber-700 dark:bg-amber-800/40 dark:text-amber-300" :
                          i === 1 ? "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300" :
                          "bg-slate-50 text-slate-400 dark:bg-slate-800 dark:text-slate-500"
                        }`}>{i + 1}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{item.productName}</p>
                          <p className="text-xs text-slate-400">{item.totalQuantity} units sold</p>
                        </div>
                        <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">{formatCurrency(item.totalRevenue)}</span>
                      </div>
                    ))}
                    {bestSellers.length === 0 && <p className="text-center text-sm text-slate-400 py-4">No sales data yet</p>}
                  </div>
                </div>

                {/* Most Profitable Products */}
                <div className="rounded-xl bg-white dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700/50 p-4">
                  <div className="flex items-center gap-2 mb-4">
                    <Gift size={18} className="text-emerald-500" />
                    <h3 className="text-sm font-semibold">Most Profitable Products</h3>
                  </div>
                  <div className="space-y-2">
                    {mostProfitable.slice(0, 5).map((item, i) => (
                      <div key={item.productId} className="flex items-center gap-3">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                          i === 0 ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-800/40 dark:text-emerald-300" :
                          i === 1 ? "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300" :
                          "bg-slate-50 text-slate-400 dark:bg-slate-800 dark:text-slate-500"
                        }`}>{i + 1}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{item.productName}</p>
                          <p className="text-xs text-slate-400">Margin: {item.margin.toFixed(0)}%</p>
                        </div>
                        <ProfitBadge profit={item.totalProfit} />
                      </div>
                    ))}
                    {mostProfitable.length === 0 && <p className="text-center text-sm text-slate-400 py-4">No sales data yet</p>}
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* ════ BOTTOM NAV ════ */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-lg border-t border-slate-100 dark:border-slate-800">
        <div className="max-w-6xl mx-auto flex items-center justify-around px-2">
          {visibleTabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex flex-col items-center gap-0.5 py-2 px-2 min-w-0 transition-colors ${
                  tab === t.id
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-slate-400 dark:text-slate-500"
                }`}
              >
                <Icon size={20} weight={tab === t.id ? "fill" : "regular"} />
                <span className="text-[10px] font-medium truncate max-w-full">{t.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ════ MODALS ════ */}
      <ConfirmDialog open={deleteProduct !== null} onClose={() => setDeleteProduct(null)} onConfirm={handleDeleteProduct} title="Delete Product" message={`Are you sure you want to delete "${deleteProduct?.name}"?`} />
      <ConfirmDialog open={deletePurchase !== null} onClose={() => setDeletePurchase(null)} onConfirm={handleDeletePurchase} title="Delete Purchase" message={`Are you sure you want to delete this purchase?`} />
      <ConfirmDialog open={deleteSale !== null} onClose={() => setDeleteSale(null)} onConfirm={handleDeleteSale} title="Delete Sale" message={`Are you sure you want to delete this sale?`} />
      <ConfirmDialog open={deleteWorker !== null} onClose={() => setDeleteWorker(null)} onConfirm={handleDeleteWorker} title="Delete Worker" message={`Are you sure you want to delete "${deleteWorker?.name}"?`} />

      {/* QR Code Modal */}
      <Modal open={qrWorker !== null} onClose={() => setQrWorker(null)} title={`${qrWorker?.name || ""} QR Code`}>
        {qrWorker && (
          <div className="text-center space-y-4">
            <div className="inline-flex items-center justify-center w-48 h-48 rounded-2xl bg-white border-2 border-emerald-100 dark:border-emerald-900/50 p-4">
              <div className="w-full h-full bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-xl flex items-center justify-center">
                <div className="text-center text-white">
                  <QrCode size={64} weight="fill" className="mx-auto mb-2 opacity-80" />
                  <p className="text-xs font-bold">{qrWorker.avatar}</p>
                  <p className="text-[10px] opacity-70">{qrWorker.name}</p>
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-400">Show this QR code to the scanner for quick sign-in/out</p>
            <button
              onClick={() => {
                const canvas = document.createElement("canvas");
                canvas.width = 200; canvas.height = 200;
                const ctx = canvas.getContext("2d");
                if (ctx) {
                  ctx.fillStyle = "#10B981";
                  ctx.fillRect(0, 0, 200, 200);
                  ctx.fillStyle = "#ffffff";
                  ctx.font = "bold 16px sans-serif";
                  ctx.textAlign = "center";
                  ctx.fillText(qrWorker.avatar, 100, 100);
                  ctx.font = "12px sans-serif";
                  ctx.fillText(qrWorker.name, 100, 130);
                  const link = document.createElement("a");
                  link.download = `${qrWorker.name.replace(/\s+/g, "_")}_QR.png`;
                  link.href = canvas.toDataURL();
                  link.click();
                }
              }}
              className="px-4 py-2 rounded-lg bg-emerald-500 text-white text-sm font-medium hover:bg-emerald-600 transition-colors"
            >
              <ArrowSquareOut size={16} className="inline mr-1" /> Download QR
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}