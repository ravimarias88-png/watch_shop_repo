import React, { useState, useMemo, useEffect } from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  RotateCcw,
  BookOpen,
  BarChart3,
  Settings,
  Sparkles,
  Smartphone,
  Monitor,
  Barcode,
  Search,
  Plus,
  Trash2,
  Printer,
  ShieldCheck,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Wallet,
  UserCheck,
  Store,
  CheckCircle2,
  X,
  ArrowUpRight,
  Receipt,
  Tag,
  CreditCard,
  Banknote,
  Building2,
  Menu,
  Watch,
  Users,
  Lock,
  Mail,
  Eye,
  EyeOff,
  LogOut,
  Award,
  Zap,
  ChevronRight,
  Check
} from 'lucide-react';

// --- SVG FALLBACK DATA URI FOR WATCH IMAGES ---
const WATCH_FALLBACK_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450" viewBox="0 0 600 450">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fffbeb"/>
          <stop offset="100%" stop-color="#fef3c7"/>
        </linearGradient>
      </defs>
      <rect width="600" height="450" fill="url(#bg)"/>
      <circle cx="300" cy="215" r="88" fill="none" stroke="#d97706" stroke-width="5"/>
      <circle cx="300" cy="215" r="74" fill="#ffffff" stroke="#fcd34d" stroke-width="2"/>
      <line x1="300" y1="215" x2="300" y2="162" stroke="#d97706" stroke-width="4" stroke-linecap="round"/>
      <line x1="300" y1="215" x2="342" y2="215" stroke="#475569" stroke-width="3" stroke-linecap="round"/>
      <text x="300" y="345" font-family="sans-serif" font-size="16" font-weight="bold" fill="#b45309" text-anchor="middle" letter-spacing="3">CAPITAL WATCH</text>
    </svg>`
  );

// --- SAAS SHOWCASE SLIDES FOR LOGIN LEFT PANEL ---
const LOGIN_SHOWCASE_SLIDES = [
  {
    id: 'pos',
    badge: 'DUAL-TIER POS ENGINE',
    title: 'Dual Wholesale & Retail POS',
    description:
      'Switch between Island-Wide Dealer pricing (e.g., LKR 3,500) and Walk-In Retail pricing (e.g., LKR 7,500) across 3 Cashier Counters in 1 click.',
    metric: '3 Counters Synced Live',
    highlight: 'Zero Price Confusion'
  },
  {
    id: 'ledgers',
    badge: 'CREDIT & RMA CONTROL',
    title: 'Debtors, Creditors & Returns Control',
    description:
      'Track island-wide dealer credit limits, partial settlements, importer payables, and wholesale credit notes with zero revenue leakage.',
    metric: '100% Ledger Accuracy',
    highlight: 'Instant Credit Notes'
  },
  {
    id: 'mobile-ai',
    badge: 'OWNER COMMAND + GEMINI AI',
    title: 'Owner Mobile Command & Toggleable AI',
    description:
      'Monitor live counter sales from anywhere on your phone with toggleable AI restock alerts, margin guardrails, and daily P&L forecasts.',
    metric: 'Real-Time Mobile PWA',
    highlight: '1-Click AI Toggle'
  }
];

// --- SAAS PRICING PLANS FOR PROSPECTIVE BUYERS MODAL ---
const SAAS_PLANS = [
  {
    name: 'Single Shop Starter',
    price: 'LKR 4,900',
    period: '/ month',
    desc: 'Ideal for boutique watch & accessory retailers.',
    features: ['1 POS Cashier Counter', 'Retail & Wholesale Pricing', '80mm Thermal Receipts', 'Basic Stock & Barcode Tags'],
    popular: false
  },
  {
    name: 'Pettah Wholesale Pro',
    price: 'LKR 9,500',
    period: '/ month',
    desc: 'Built for high-volume Pettah & island-wide watch hubs.',
    features: [
      'Up to 3 Concurrent Cashier Counters',
      'Full Debtors & Creditors Ledgers',
      'Wholesale Returns & Credit Notes',
      'Owner Mobile Live Dashboard',
      'Toggleable Gemini AI Assistant'
    ],
    popular: true
  },
  {
    name: 'Multi-Branch Enterprise',
    price: 'LKR 18,000',
    period: '/ month',
    desc: 'For multi-showroom chains and watch importers.',
    features: [
      'Unlimited Cashier Counters',
      'Inter-Branch Stock Transfers',
      'Custom Branded Warranty Cards',
      'Dedicated Cloud Backup & Priority Support'
    ],
    popular: false
  }
];

// --- INITIAL WATCH CATALOG WITH HIGH-RES UNSPLASH PHOTOS ---
const INITIAL_WATCHES = [
  {
    id: 'w1',
    sku: 'CW-MN-101',
    barcode: '8901101',
    brand: 'Casio',
    model: "Men's Classic Stainless Chronograph",
    category: 'MEN',
    costPrice: 2450,
    wholesalePrice: 3500,
    retailPrice: 7500,
    stock: 48,
    lowStockThreshold: 12,
    warrantyMonths: 12,
    sold30d: 148,
    imageUrl: 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'w2',
    sku: 'CW-MN-102',
    barcode: '8901102',
    brand: 'Curren',
    model: 'Gold Mesh Minimalist Quartz',
    category: 'MEN',
    costPrice: 1500,
    wholesalePrice: 2200,
    retailPrice: 4800,
    stock: 6,
    lowStockThreshold: 10,
    warrantyMonths: 12,
    sold30d: 112,
    imageUrl: 'https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'w3',
    sku: 'CW-SP-103',
    barcode: '8901103',
    brand: 'Naviforce',
    model: 'Diver Pro 200M Silicone Strap',
    category: 'MEN',
    costPrice: 2900,
    wholesalePrice: 4100,
    retailPrice: 8900,
    stock: 29,
    lowStockThreshold: 8,
    warrantyMonths: 12,
    sold30d: 94,
    imageUrl: 'https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'w4',
    sku: 'CW-WM-104',
    barcode: '8901104',
    brand: 'Citizen',
    model: 'Ladies Rose Gold Crystal Dial',
    category: 'WOMEN',
    costPrice: 3900,
    wholesalePrice: 5400,
    retailPrice: 11500,
    stock: 4,
    lowStockThreshold: 8,
    warrantyMonths: 24,
    sold30d: 81,
    imageUrl: 'https://images.unsplash.com/photo-1539874754764-5a96559165b0?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'w5',
    sku: 'CW-MN-105',
    barcode: '8901105',
    brand: 'Seiko',
    model: 'Executive Leather Dress Watch',
    category: 'MEN',
    costPrice: 4950,
    wholesalePrice: 6800,
    retailPrice: 14200,
    stock: 19,
    lowStockThreshold: 6,
    warrantyMonths: 24,
    sold30d: 67,
    imageUrl: 'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'w6',
    sku: 'CW-SP-106',
    barcode: '8901106',
    brand: 'Skmei',
    model: 'Rugged Dual-Time Sport Digital',
    category: 'MEN',
    costPrice: 1250,
    wholesalePrice: 1850,
    retailPrice: 3900,
    stock: 54,
    lowStockThreshold: 15,
    warrantyMonths: 6,
    sold30d: 130,
    imageUrl: 'https://images.unsplash.com/photo-1542496658-e33a6d0d50f6?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'w7',
    sku: 'CW-AU-107',
    barcode: '8901107',
    brand: 'Orient',
    model: 'Silver Automatic Open-Heart',
    category: 'MEN',
    costPrice: 7100,
    wholesalePrice: 9500,
    retailPrice: 19500,
    stock: 5,
    lowStockThreshold: 6,
    warrantyMonths: 24,
    sold30d: 38,
    imageUrl: 'https://images.unsplash.com/photo-1614164185128-e4ec99c436d7?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'w8',
    sku: 'CW-SM-108',
    barcode: '8901108',
    brand: 'Haylou',
    model: 'AMOLED Smart Calling Watch',
    category: 'SMART',
    costPrice: 3250,
    wholesalePrice: 4600,
    retailPrice: 9800,
    stock: 36,
    lowStockThreshold: 10,
    warrantyMonths: 12,
    sold30d: 119,
    imageUrl: 'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=600&q=80'
  }
];

const INITIAL_INVOICES = [
  {
    id: 'inv-1042',
    invoiceNo: 'CW-2026-1042',
    date: '2026-12-01 18:45',
    counter: 'Cashier 02 - Wholesale',
    mode: 'WHOLESALE',
    partyName: 'Kandy Time Center (Mr. Nimal)',
    phone: '077 442 1902',
    items: [
      { productId: 'w1', sku: 'CW-MN-101', name: "Casio Men's Classic Stainless Chronograph", qty: 15, unitPrice: 3500, discount: 1500 },
      { productId: 'w8', sku: 'CW-SM-108', name: 'Haylou AMOLED Smart Calling Watch', qty: 10, unitPrice: 4600, discount: 1000 }
    ],
    cartDiscount: 0,
    grandTotal: 96000,
    paymentMethod: 'CREDIT',
    status: 'COMPLETED'
  },
  {
    id: 'inv-1041',
    invoiceNo: 'CW-2026-1041',
    date: '2026-12-01 17:20',
    counter: 'Cashier 01 - Front Desk',
    mode: 'RETAIL',
    partyName: 'Kasun Perera (Walk-in)',
    phone: '071 889 3310',
    items: [
      { productId: 'w1', sku: 'CW-MN-101', name: "Casio Men's Classic Stainless Chronograph", qty: 1, unitPrice: 7500, discount: 500 }
    ],
    cartDiscount: 0,
    grandTotal: 7000,
    paymentMethod: 'CASH',
    status: 'COMPLETED'
  },
  {
    id: 'inv-1040',
    invoiceNo: 'CW-2026-1040',
    date: '2026-12-01 15:10',
    counter: 'Cashier 03 - Express',
    mode: 'WHOLESALE',
    partyName: 'Galle Fort Horology',
    phone: '076 901 2245',
    items: [
      { productId: 'w2', sku: 'CW-MN-102', name: 'Curren Gold Mesh Minimalist Quartz', qty: 20, unitPrice: 2200, discount: 2000 }
    ],
    cartDiscount: 0,
    grandTotal: 42000,
    paymentMethod: 'BANK_TRANSFER',
    status: 'COMPLETED'
  }
];

const INITIAL_DEBTORS = [
  { id: 'd1', name: 'Kandy Time Center', contact: 'Mr. Nimal', phone: '077 442 1902', city: 'Kandy', creditLimit: 350000, balance: 214000, lastActivity: 'Today' },
  { id: 'd2', name: 'Kurunegala Watch House', contact: 'Mr. Farook', phone: '075 312 8890', city: 'Kurunegala', creditLimit: 250000, balance: 148500, lastActivity: '2 days ago' },
  { id: 'd3', name: 'Jaffna Royal Timepieces', contact: 'Mr. Sutharsan', phone: '077 998 1120', city: 'Jaffna', creditLimit: 400000, balance: 185000, lastActivity: '5 days ago' },
  { id: 'd4', name: 'Matara City Gems & Watch', contact: 'Mr. Ruwan', phone: '071 223 4491', city: 'Matara', creditLimit: 150000, balance: 64500, lastActivity: '1 week ago' }
];

const INITIAL_CREDITORS = [
  { id: 'c1', name: 'Shenzhen Horology Exports Ltd', contact: 'David Chen', phone: '+86 138 2290 1102', city: 'Shenzhen / Air Cargo', creditLimit: 1000000, balance: 280000, dueDate: '2026-12-06' },
  { id: 'c2', name: 'Colombo Sea-Street Watch Imports', contact: 'Mr. Rizwan', phone: '077 771 2309', city: 'Colombo 11', creditLimit: 500000, balance: 150000, dueDate: '2026-12-09' },
  { id: 'c3', name: 'Lanka Strap & Battery Distributors', contact: 'Mr. Bandara', phone: '071 554 9087', city: 'Pettah', creditLimit: 150000, balance: 34500, dueDate: '2026-12-14' }
];

const INITIAL_EXPENSES = [
  { id: 'e1', title: 'Pettah Shop Electricity & AC Bill', category: 'Utilities', amount: 18500, date: '2026-12-01' },
  { id: 'e2', title: 'Staff Lunch & Tea (3 Cashiers + Helper)', category: 'Staff Welfare', amount: 4200, date: '2026-12-01' },
  { id: 'e3', title: 'PromptXP Courier — Kandy & Galle Wholesale Parcels', category: 'Logistics', amount: 3800, date: '2026-12-01' },
  { id: 'e4', title: 'Thermal Receipt Rolls & Barcode Stickers', category: 'Stationery', amount: 2600, date: '2026-11-30' }
];

const WEEKLY_CHART_DATA = [
  { day: 'Mon', wholesale: 145000, retail: 62000, expenses: 14000 },
  { day: 'Tue', wholesale: 182000, retail: 71000, expenses: 18500 },
  { day: 'Wed', wholesale: 128000, retail: 58000, expenses: 12000 },
  { day: 'Thu', wholesale: 210000, retail: 84000, expenses: 21000 },
  { day: 'Fri', wholesale: 265000, retail: 96000, expenses: 24500 },
  { day: 'Sat', wholesale: 310000, retail: 138000, expenses: 29000 },
  { day: 'Today', wholesale: 138000, retail: 7000, expenses: 29100 }
];

const ROLE_PRESETS = [
  {
    id: 'owner',
    label: 'Owner (Rasheed)',
    email: 'rasheed@capitalwatch.lk',
    pin: '771556949',
    counter: 'Cashier 01 - Front Desk',
    defaultTab: 'dashboard',
    roleTitle: 'Owner & Managing Director'
  },
  {
    id: 'c1',
    label: 'Cashier 01',
    email: 'counter1@capitalwatch.lk',
    pin: '1001',
    counter: 'Cashier 01 - Front Desk',
    defaultTab: 'pos',
    roleTitle: 'Front Desk Retail Cashier (Ahamed)'
  },
  {
    id: 'c2',
    label: 'Cashier 02',
    email: 'counter2@capitalwatch.lk',
    pin: '2002',
    counter: 'Cashier 02 - Wholesale',
    defaultTab: 'pos',
    roleTitle: 'Wholesale Dealer Desk (Fazil)'
  },
  {
    id: 'c3',
    label: 'Cashier 03',
    email: 'counter3@capitalwatch.lk',
    pin: '3003',
    counter: 'Cashier 03 - Express',
    defaultTab: 'pos',
    roleTitle: 'Express Counter & Returns (Nuwan)'
  }
];

const formatLKR = (amount) => `LKR ${Number(amount || 0).toLocaleString()}`;

export default function App() {
  // --- AUTHENTICATION & LOGIN PAGE STATE ---
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(ROLE_PRESETS[0]);
  const [selectedRolePreset, setSelectedRolePreset] = useState('owner');
  const [loginEmail, setLoginEmail] = useState(ROLE_PRESETS[0].email);
  const [loginPassword, setLoginPassword] = useState(ROLE_PRESETS[0].pin);
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [pricingModalOpen, setPricingModalOpen] = useState(false);
  const [demoLeadSubmitted, setDemoLeadSubmitted] = useState(false);

  // --- NAVIGATION & GLOBAL WORKSPACE STATE ---
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileOwnerPreview, setMobileOwnerPreview] = useState(false);
  const [aiEnabled, setAiEnabled] = useState(true);
  const [activeCounter, setActiveCounter] = useState('Cashier 01 - Front Desk');
  const [toastMessage, setToastMessage] = useState(null);

  // --- CORE DOMAIN DATA STATES ---
  const [watches, setWatches] = useState(INITIAL_WATCHES);
  const [invoices, setInvoices] = useState(INITIAL_INVOICES);
  const [debtors, setDebtors] = useState(INITIAL_DEBTORS);
  const [creditors, setCreditors] = useState(INITIAL_CREDITORS);
  const [expenses, setExpenses] = useState(INITIAL_EXPENSES);

  // --- POS STATE ---
  const [saleMode, setSaleMode] = useState('RETAIL');
  const [posSearch, setPosSearch] = useState('');
  const [cart, setCart] = useState([
    {
      ...INITIAL_WATCHES[0],
      qty: 1,
      itemDiscount: 0
    }
  ]);
  const [cartDiscount, setCartDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [selectedDebtorId, setSelectedDebtorId] = useState('d1');
  const [walkInCustomer, setWalkInCustomer] = useState('Walk-in Customer');
  const [walkInPhone, setWalkInPhone] = useState('');
  const [receiptModalInvoice, setReceiptModalInvoice] = useState(null);

  // --- INVENTORY & BARCODE STATE ---
  const [inventorySearch, setInventorySearch] = useState('');
  const [inventoryCategory, setInventoryCategory] = useState('ALL');
  const [addWatchModal, setAddWatchModal] = useState(false);
  const [barcodeModalWatch, setBarcodeModalWatch] = useState(null);
  const [newWatch, setNewWatch] = useState({
    sku: '',
    barcode: '',
    brand: '',
    model: '',
    category: 'MEN',
    wholesalePrice: '',
    retailPrice: '',
    stock: '',
    lowStockThreshold: 8,
    warrantyMonths: 12,
    imageUrl: 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=600&q=80'
  });

  // --- RETURNS, LEDGERS & EXPENSES STATE ---
  const [selectedReturnInvoiceId, setSelectedReturnInvoiceId] = useState(INITIAL_INVOICES[0].id);
  const [returnQuantities, setReturnQuantities] = useState({});
  const [returnRestock, setReturnRestock] = useState(true);
  const [settlementModal, setSettlementModal] = useState(null);
  const [settlementAmount, setSettlementAmount] = useState('');
  const [reportPeriod, setReportPeriod] = useState('WEEKLY');
  const [newExpenseTitle, setNewExpenseTitle] = useState('');
  const [newExpenseCategory, setNewExpenseCategory] = useState('Utilities');
  const [newExpenseAmount, setNewExpenseAmount] = useState('');

  // Auto-rotate Login Showcase Slides every 4.5 seconds
  useEffect(() => {
    if (isAuthenticated) return;
    const timer = setInterval(() => {
      setActiveSlideIndex((prev) => (prev + 1) % LOGIN_SHOWCASE_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [isAuthenticated]);

  // Toast Notification Helper
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // --- LOGIN HANDLERS ---
  const handleSelectRolePreset = (preset) => {
    setSelectedRolePreset(preset.id);
    setLoginEmail(preset.email);
    setLoginPassword(preset.pin);
  };

  const completeSignIn = (presetObj) => {
    const target = presetObj || ROLE_PRESETS.find((r) => r.id === selectedRolePreset) || ROLE_PRESETS[0];
    setCurrentUser(target);
    setActiveCounter(target.counter);
    setActiveTab(target.defaultTab);
    if (target.id === 'c2') {
      setSaleMode('WHOLESALE');
      setPaymentMethod('CREDIT');
    } else {
      setSaleMode('RETAIL');
      setPaymentMethod('CASH');
    }
    setIsAuthenticated(true);
    showToast(`Welcome back, ${target.label} (${target.counter})`);
  };

  const handleLoginFormSubmit = (e) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword.trim()) {
      showToast('Please enter your Email / Cashier ID and Password / PIN.');
      return;
    }
    completeSignIn();
  };

  const handleSignOut = () => {
    setIsAuthenticated(false);
    setMobileOwnerPreview(false);
    setMobileMenuOpen(false);
    showToast('Signed out of Capital Watch SaaS.');
  };

  // --- COMPUTED METRICS ---
  const todayStats = useMemo(() => {
    const totalSales = invoices.reduce((sum, inv) => sum + inv.grandTotal, 0);
    const wholesaleSales = invoices
      .filter((i) => i.mode === 'WHOLESALE')
      .reduce((sum, inv) => sum + inv.grandTotal, 0);
    const retailSales = invoices
      .filter((i) => i.mode === 'RETAIL')
      .reduce((sum, inv) => sum + inv.grandTotal, 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const totalDebtors = debtors.reduce((sum, d) => sum + d.balance, 0);
    const totalCreditors = creditors.reduce((sum, c) => sum + c.balance, 0);
    const lowStockItems = watches.filter((w) => w.stock <= w.lowStockThreshold);
    const fastMoving = [...watches].sort((a, b) => b.sold30d - a.sold30d);

    const counterBreakdown = {
      'Cashier 01 - Front Desk': invoices
        .filter((i) => i.counter === 'Cashier 01 - Front Desk')
        .reduce((s, i) => s + i.grandTotal, 0),
      'Cashier 02 - Wholesale': invoices
        .filter((i) => i.counter === 'Cashier 02 - Wholesale')
        .reduce((s, i) => s + i.grandTotal, 0),
      'Cashier 03 - Express': invoices
        .filter((i) => i.counter === 'Cashier 03 - Express')
        .reduce((s, i) => s + i.grandTotal, 0)
    };

    return {
      totalSales,
      wholesaleSales,
      retailSales,
      totalExpenses,
      netProfit: totalSales - totalExpenses,
      totalDebtors,
      totalCreditors,
      lowStockItems,
      fastMoving,
      counterBreakdown
    };
  }, [invoices, expenses, debtors, creditors, watches]);

  // --- POS CART CALCULATIONS ---
  const posTotals = useMemo(() => {
    const subtotal = cart.reduce((acc, item) => {
      const unitPrice = saleMode === 'WHOLESALE' ? item.wholesalePrice : item.retailPrice;
      return acc + Math.max(0, unitPrice * item.qty - item.itemDiscount);
    }, 0);
    const grandTotal = Math.max(0, subtotal - cartDiscount);
    const totalItems = cart.reduce((acc, item) => acc + item.qty, 0);
    return { subtotal, grandTotal, totalItems };
  }, [cart, saleMode, cartDiscount]);

  const addToCart = (watch) => {
    if (watch.stock <= 0) {
      showToast(`Out of stock: ${watch.brand} ${watch.model}`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((c) => c.id === watch.id);
      if (existing) {
        if (existing.qty >= watch.stock) {
          showToast(`Maximum available stock (${watch.stock}) reached.`);
          return prev;
        }
        return prev.map((c) => (c.id === watch.id ? { ...c, qty: c.qty + 1 } : c));
      }
      return [...prev, { ...watch, qty: 1, itemDiscount: 0 }];
    });
  };

  const handleBarcodeScanSubmit = (e) => {
    e.preventDefault();
    const query = posSearch.trim().toLowerCase();
    if (!query) return;
    const exactMatch = watches.find(
      (w) => w.barcode.toLowerCase() === query || w.sku.toLowerCase() === query
    );
    if (exactMatch) {
      addToCart(exactMatch);
      setPosSearch('');
      showToast(`Scanned: ${exactMatch.brand} (${exactMatch.barcode})`);
    }
  };

  const completePosSale = () => {
    if (cart.length === 0) return;
    const selectedDealer = debtors.find((d) => d.id === selectedDebtorId);
    const partyName =
      saleMode === 'WHOLESALE'
        ? `${selectedDealer?.name || 'Wholesale Dealer'} (${selectedDealer?.contact || ''})`
        : walkInCustomer || 'Walk-in Customer';

    const newInvoice = {
      id: `inv-${Date.now()}`,
      invoiceNo: `CW-2026-${1043 + invoices.length}`,
      date: '2026-12-01 20:46',
      counter: activeCounter,
      mode: saleMode,
      partyName,
      phone: saleMode === 'WHOLESALE' ? selectedDealer?.phone : walkInPhone || 'N/A',
      items: cart.map((c) => ({
        productId: c.id,
        sku: c.sku,
        name: `${c.brand} ${c.model}`,
        qty: c.qty,
        unitPrice: saleMode === 'WHOLESALE' ? c.wholesalePrice : c.retailPrice,
        discount: c.itemDiscount
      })),
      cartDiscount,
      grandTotal: posTotals.grandTotal,
      paymentMethod,
      status: 'COMPLETED'
    };

    setWatches((prev) =>
      prev.map((w) => {
        const soldItem = cart.find((c) => c.id === w.id);
        if (!soldItem) return w;
        return {
          ...w,
          stock: Math.max(0, w.stock - soldItem.qty),
          sold30d: w.sold30d + soldItem.qty
        };
      })
    );

    if (paymentMethod === 'CREDIT' && saleMode === 'WHOLESALE' && selectedDealer) {
      setDebtors((prev) =>
        prev.map((d) =>
          d.id === selectedDealer.id
            ? { ...d, balance: d.balance + posTotals.grandTotal, lastActivity: 'Just now' }
            : d
        )
      );
    }

    setInvoices((prev) => [newInvoice, ...prev]);
    setReceiptModalInvoice(newInvoice);
    setCart([]);
    setCartDiscount(0);
    showToast(`Invoice ${newInvoice.invoiceNo} completed on ${activeCounter}!`);
  };

  const handleAddWatch = (e) => {
    e.preventDefault();
    const created = {
      id: `w-${Date.now()}`,
      sku: newWatch.sku || `CW-${Math.floor(100 + Math.random() * 900)}`,
      barcode: newWatch.barcode || `${Math.floor(8901100 + Math.random() * 899)}`,
      brand: newWatch.brand,
      model: newWatch.model,
      category: newWatch.category,
      costPrice: Math.round((Number(newWatch.wholesalePrice) || 0) * 0.72),
      wholesalePrice: Number(newWatch.wholesalePrice) || 0,
      retailPrice: Number(newWatch.retailPrice) || 0,
      stock: Number(newWatch.stock) || 0,
      lowStockThreshold: Number(newWatch.lowStockThreshold) || 8,
      warrantyMonths: Number(newWatch.warrantyMonths) || 12,
      sold30d: 0,
      imageUrl: newWatch.imageUrl
    };
    setWatches((prev) => [created, ...prev]);
    setAddWatchModal(false);
    setNewWatch({
      sku: '',
      barcode: '',
      brand: '',
      model: '',
      category: 'MEN',
      wholesalePrice: '',
      retailPrice: '',
      stock: '',
      lowStockThreshold: 8,
      warrantyMonths: 12,
      imageUrl: 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=600&q=80'
    });
    showToast(`Added ${created.brand} ${created.model} to inventory.`);
  };

  const adjustWatchStock = (id, delta) => {
    setWatches((prev) =>
      prev.map((w) => (w.id === id ? { ...w, stock: Math.max(0, w.stock + delta) } : w))
    );
  };

  const handleProcessReturn = () => {
    const targetInv = invoices.find((i) => i.id === selectedReturnInvoiceId);
    if (!targetInv) return;

    let totalCreditNote = 0;
    targetInv.items.forEach((item) => {
      const retQty = Number(returnQuantities[item.productId] || 0);
      if (retQty > 0) {
        const effectiveUnit = item.unitPrice - item.discount / item.qty;
        totalCreditNote += effectiveUnit * retQty;
      }
    });

    if (totalCreditNote <= 0) {
      showToast('Enter at least 1 unit quantity to return.');
      return;
    }

    if (returnRestock) {
      setWatches((prev) =>
        prev.map((w) => {
          const retQty = Number(returnQuantities[w.id] || 0);
          return retQty > 0 ? { ...w, stock: w.stock + retQty } : w;
        })
      );
    }

    setDebtors((prev) =>
      prev.map((d) =>
        targetInv.partyName.includes(d.name)
          ? { ...d, balance: Math.max(0, d.balance - totalCreditNote), lastActivity: 'Credit Note Issued' }
          : d
      )
    );

    setInvoices((prev) =>
      prev.map((inv) =>
        inv.id === targetInv.id ? { ...inv, status: 'PARTIAL_RETURN' } : inv
      )
    );

    setReturnQuantities({});
    showToast(`Credit Note of ${formatLKR(totalCreditNote)} issued & ledger updated.`);
  };

  const handleRecordSettlement = (e) => {
    e.preventDefault();
    const amt = Number(settlementAmount);
    if (!settlementModal || amt <= 0) return;

    if (settlementModal.type === 'DEBTOR') {
      setDebtors((prev) =>
        prev.map((d) =>
          d.id === settlementModal.party.id
            ? { ...d, balance: Math.max(0, d.balance - amt), lastActivity: 'Payment Received' }
            : d
        )
      );
      showToast(`Received ${formatLKR(amt)} from ${settlementModal.party.name}`);
    } else {
      setCreditors((prev) =>
        prev.map((c) =>
          c.id === settlementModal.party.id
            ? { ...c, balance: Math.max(0, c.balance - amt) }
            : c
        )
      );
      showToast(`Paid ${formatLKR(amt)} to supplier ${settlementModal.party.name}`);
    }

    setSettlementModal(null);
    setSettlementAmount('');
  };

  const handleAddExpense = (e) => {
    e.preventDefault();
    const amt = Number(newExpenseAmount);
    if (!newExpenseTitle.trim() || amt <= 0) return;
    setExpenses((prev) => [
      {
        id: `exp-${Date.now()}`,
        title: newExpenseTitle.trim(),
        category: newExpenseCategory,
        amount: amt,
        date: '2026-12-01'
      },
      ...prev
    ]);
    setNewExpenseTitle('');
    setNewExpenseAmount('');
    showToast(`Logged shop expense: ${formatLKR(amt)}`);
  };

  // --- PERSISTENT 8-ITEM NAVIGATION CONFIG ---
  const navItems = [
    { id: 'dashboard', label: 'Live Dashboard', icon: LayoutDashboard, badge: 'Live' },
    { id: 'pos', label: 'POS Billing', icon: ShoppingCart, badge: cart.length > 0 ? `${cart.length}` : null },
    { id: 'inventory', label: 'Inventory & Barcodes', icon: Package, badge: `${watches.length}` },
    { id: 'returns', label: 'Wholesale Returns', icon: RotateCcw, badge: `${invoices.length}` },
    { id: 'debtors', label: 'Debtors (Dealers)', icon: UserCheck, badge: `${debtors.length}` },
    { id: 'creditors', label: 'Creditors (Suppliers)', icon: Wallet, badge: `${creditors.length}` },
    { id: 'expenses', label: 'Shop Expenses', icon: Receipt, badge: `${expenses.length}` },
    { id: 'reports', label: 'Reports & P&L', icon: BarChart3, badge: null }
  ];

  // =========================================================================
  // VIEW 1: UNIFIED SUNLIT SPLIT-SCREEN LOGIN PAGE (NO DARK COLORS)
  // =========================================================================
  if (!isAuthenticated) {
    const activeSlide = LOGIN_SHOWCASE_SLIDES[activeSlideIndex];

    return (
      <div className="min-h-screen w-full relative flex flex-col lg:flex-row bg-gradient-to-br from-[#FFFDF9] via-[#FEF8E8] to-[#F3F7FC] text-slate-800 font-sans selection:bg-amber-400 selection:text-white overflow-x-hidden">
        {/* Custom Horological Animations */}
        <style>{`
          @keyframes spinSlow {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
          @keyframes spinReverseSlow {
            from { transform: rotate(360deg); }
            to { transform: rotate(0deg); }
          }
          @keyframes secondHandSweep {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          @keyframes floatGentle {
            0%, 100% { transform: translateY(0px); }
            50% { transform: translateY(-6px); }
          }
          @keyframes pulseGoldRing {
            0%, 100% { opacity: 0.45; transform: scale(1); }
            50% { opacity: 0.9; transform: scale(1.025); }
          }
          .animate-gear-cw {
            animation: spinSlow 32s linear infinite;
            transform-origin: center;
          }
          .animate-gear-ccw {
            animation: spinReverseSlow 26s linear infinite;
            transform-origin: center;
          }
          .animate-second-hand {
            animation: secondHandSweep 12s linear infinite;
            transform-origin: 200px 200px;
          }
          .animate-float-card {
            animation: floatGentle 5s ease-in-out infinite;
          }
          .animate-gold-ring {
            animation: pulseGoldRing 4s ease-in-out infinite;
          }
        `}</style>

        {/* FULL-VIEWPORT UNIFIED SUNLIT HOROLOGICAL ATELIER BACKGROUND */}
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 25% 35%, rgba(253, 230, 138, 0.45) 0%, rgba(254, 243, 199, 0.22) 42%, transparent 72%), radial-gradient(circle at 80% 70%, rgba(224, 242, 254, 0.55) 0%, transparent 65%)'
          }}
        />
        <div
          className="fixed inset-0 opacity-35 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(rgba(217, 119, 6, 0.28) 1px, transparent 1px)',
            backgroundSize: '26px 26px'
          }}
        />
        {/* Large Architectural Champagne-Gold Rings Spanning Both Halves */}
        <svg
          viewBox="0 0 1200 800"
          className="fixed inset-0 w-full h-full pointer-events-none opacity-60"
          preserveAspectRatio="xMidYMid slice"
        >
          <g className="animate-gear-cw" style={{ transformOrigin: '600px 400px' }}>
            <circle
              cx="600"
              cy="400"
              r="340"
              fill="none"
              stroke="#FDE68A"
              strokeWidth="2"
              strokeDasharray="16 12"
            />
            <circle
              cx="600"
              cy="400"
              r="470"
              fill="none"
              stroke="#F59E0B"
              strokeOpacity="0.16"
              strokeWidth="1.5"
              strokeDasharray="8 16"
            />
          </g>
          <g className="animate-gear-ccw" style={{ transformOrigin: '600px 400px' }}>
            <circle
              cx="600"
              cy="400"
              r="250"
              fill="none"
              stroke="#FCD34D"
              strokeOpacity="0.45"
              strokeWidth="1.5"
              strokeDasharray="4 10"
            />
          </g>
        </svg>

        {/* Floating Toast (Light Pearl Glass) */}
        {toastMessage && (
          <div className="fixed bottom-5 right-5 z-50 bg-white/95 backdrop-blur-md text-slate-800 border border-amber-300 px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* =================================================================== */}
        {/* LEFT HALF (50% DESKTOP): ANIMATED SHOWCASE ON UNIFIED LIGHT CANVAS  */}
        {/* =================================================================== */}
        <div className="lg:w-1/2 relative z-10 flex flex-col justify-between p-6 sm:p-10 lg:p-12">
          {/* Top SaaS Brand & Buyer CTA Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center text-white font-black shadow-md shadow-amber-500/20">
                <Watch className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-extrabold uppercase tracking-widest text-amber-700 block">
                  HOROLOGY CLOUD ERP
                </span>
                <span className="text-[11px] text-slate-600 font-medium">
                  Wholesale &amp; Retail Watch Management SaaS
                </span>
              </div>
            </div>

            <button
              onClick={() => {
                setDemoLeadSubmitted(false);
                setPricingModalOpen(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-white/90 hover:bg-amber-50 border border-amber-300 text-amber-800 text-xs font-bold flex items-center gap-1.5 shadow-xs transition"
            >
              <Award className="w-3.5 h-3.5 text-amber-600" />
              <span>Buy / License This SaaS</span>
            </button>
          </div>

          {/* Centerpiece: Sunlit Mechanical Tourbillon & Chronograph Showcase */}
          <div className="my-6 lg:my-2 flex flex-col items-center justify-center">
            <div className="relative w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center">
              {/* Outer Animated Champagne-Gold & Brushed-Steel SVG Escapement */}
              <svg
                viewBox="0 0 400 400"
                className="absolute inset-0 w-full h-full pointer-events-none"
              >
                <defs>
                  <linearGradient id="sunlitGoldBezel" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FDE68A" />
                    <stop offset="50%" stopColor="#D97706" />
                    <stop offset="100%" stopColor="#F59E0B" />
                  </linearGradient>
                </defs>

                {/* Pulsing Outer Champagne Ring */}
                <circle
                  cx="200"
                  cy="200"
                  r="190"
                  fill="none"
                  stroke="url(#sunlitGoldBezel)"
                  strokeWidth="2"
                  strokeDasharray="6 6"
                  className="animate-gold-ring"
                />

                {/* Rotating Outer Tachymeter Gear Ring */}
                <g className="animate-gear-cw">
                  <circle
                    cx="200"
                    cy="200"
                    r="174"
                    fill="none"
                    stroke="#D97706"
                    strokeOpacity="0.45"
                    strokeWidth="2"
                    strokeDasharray="14 8 3 8"
                  />
                  {Array.from({ length: 24 }).map((_, idx) => {
                    const angle = (idx * 360) / 24;
                    return (
                      <line
                        key={idx}
                        x1="200"
                        y1="20"
                        x2="200"
                        y2={idx % 2 === 0 ? '32' : '27'}
                        stroke="#D97706"
                        strokeOpacity={idx % 2 === 0 ? '0.85' : '0.4'}
                        strokeWidth={idx % 2 === 0 ? '2.5' : '1.5'}
                        transform={`rotate(${angle} 200 200)`}
                      />
                    );
                  })}
                </g>

                {/* Counter-Rotating Inner Brushed-Steel Gear */}
                <g className="animate-gear-ccw">
                  <circle
                    cx="200"
                    cy="200"
                    r="152"
                    fill="none"
                    stroke="#64748B"
                    strokeOpacity="0.35"
                    strokeWidth="1.5"
                    strokeDasharray="4 10"
                  />
                </g>

                {/* Smoothly Sweeping Rose-Gold Second Hand */}
                <g className="animate-second-hand">
                  <line
                    x1="200"
                    y1="225"
                    x2="200"
                    y2="34"
                    stroke="#E11D48"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <circle cx="200" cy="200" r="6" fill="#D97706" />
                  <circle cx="200" cy="200" r="2.5" fill="#FFFFFF" />
                </g>
              </svg>

              {/* Luminous Pearl Glass Watch Medallion */}
              <div className="relative w-44 h-44 sm:w-56 sm:h-56 rounded-full overflow-hidden bg-white/85 backdrop-blur-md border-4 border-white shadow-xl shadow-amber-900/10">
                <img
                  src="https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=800&q=85"
                  alt="Luxury Chronograph Watch"
                  onError={(e) => {
                    e.currentTarget.src = WATCH_FALLBACK_SVG;
                  }}
                  className="w-full h-full object-cover scale-105"
                />
                <div className="absolute bottom-3 inset-x-0 text-center">
                  <span className="px-3 py-0.5 rounded-full bg-white/92 backdrop-blur-md border border-amber-300 text-[10px] font-extrabold tracking-widest text-amber-800 uppercase shadow-xs">
                    CALIBRE POS v2.6
                  </span>
                </div>
              </div>

              {/* Orbiting Light-Glass Pill 1 - Top Left */}
              <div className="hidden sm:flex items-center gap-2 bg-white/90 backdrop-blur-md border border-amber-200 px-3 py-2 rounded-xl shadow-lg shadow-amber-900/5 absolute -left-10 top-5 animate-float-card">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                <div className="text-[11px]">
                  <p className="font-extrabold text-slate-800">3 Counters Live Sync</p>
                  <p className="text-emerald-700 font-bold text-[10px]">LKR 248,500 Today</p>
                </div>
              </div>

              {/* Orbiting Light-Glass Pill 2 - Top Right */}
              <div
                className="hidden sm:flex items-center gap-2 bg-white/90 backdrop-blur-md border border-amber-200 px-3 py-2 rounded-xl shadow-lg shadow-amber-900/5 absolute -right-10 top-8 animate-float-card"
                style={{ animationDelay: '0.8s' }}
              >
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                <div className="text-[11px]">
                  <p className="font-extrabold text-slate-800">AI Restock &amp; Margin</p>
                  <p className="text-amber-700 font-semibold text-[10px]">Smart Radar Active</p>
                </div>
              </div>

              {/* Orbiting Light-Glass Pill 3 - Bottom Left */}
              <div
                className="hidden sm:flex items-center gap-2 bg-white/90 backdrop-blur-md border border-amber-200 px-3 py-2 rounded-xl shadow-lg shadow-amber-900/5 absolute -left-10 bottom-6 animate-float-card"
                style={{ animationDelay: '1.4s' }}
              >
                <Tag className="w-4 h-4 text-amber-600 shrink-0" />
                <div className="text-[11px]">
                  <p className="font-extrabold text-slate-800">Wholesale LKR 3,500</p>
                  <p className="text-emerald-700 font-bold text-[10px]">↔ Retail LKR 7,500</p>
                </div>
              </div>

              {/* Orbiting Light-Glass Pill 4 - Bottom Right */}
              <div
                className="hidden sm:flex items-center gap-2 bg-white/90 backdrop-blur-md border border-emerald-200 px-3 py-2 rounded-xl shadow-lg shadow-amber-900/5 absolute -right-10 bottom-6 animate-float-card"
                style={{ animationDelay: '2s' }}
              >
                <Zap className="w-4 h-4 text-emerald-600 shrink-0" />
                <div className="text-[11px]">
                  <p className="font-extrabold text-slate-800">Barcode + 1-Yr Warranty</p>
                  <p className="text-slate-600 text-[10px]">80mm Thermal Auto-Print</p>
                </div>
              </div>
            </div>

            {/* Auto-Rotating SaaS Buyer Value Proposition Card (Luminous Pearl Glass) */}
            <div className="w-full max-w-lg mt-6 bg-white/85 backdrop-blur-md border border-amber-200/80 rounded-2xl p-5 shadow-xl shadow-amber-900/5 transition-all">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-800 font-extrabold text-[10px] tracking-wider uppercase">
                  {activeSlide.badge}
                </span>
                <span className="text-[11px] font-bold text-emerald-700">
                  {activeSlide.metric} • {activeSlide.highlight}
                </span>
              </div>

              <h2 className="text-lg sm:text-xl font-extrabold text-slate-800 tracking-tight">
                {activeSlide.title}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                {activeSlide.description}
              </p>

              {/* Clickable Slide Dots */}
              <div className="mt-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {LOGIN_SHOWCASE_SLIDES.map((slide, idx) => (
                    <button
                      key={slide.id}
                      onClick={() => setActiveSlideIndex(idx)}
                      className={`h-2 rounded-full transition-all ${
                        idx === activeSlideIndex
                          ? 'w-8 bg-amber-600'
                          : 'w-2 bg-amber-200 hover:bg-amber-400'
                      }`}
                      aria-label={`Showcase slide ${idx + 1}`}
                    />
                  ))}
                </div>
                <button
                  onClick={() =>
                    setActiveSlideIndex((prev) => (prev + 1) % LOGIN_SHOWCASE_SLIDES.length)
                  }
                  className="text-[11px] font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1"
                >
                  Next Feature <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Light-Glass Feature Pills */}
          <div className="pt-4 border-t border-amber-200/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-700 font-medium">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/85 border border-amber-200/80 shadow-2xs">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> 3 Counters Synced Live
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/85 border border-amber-200/80 shadow-2xs">
              <Printer className="w-3.5 h-3.5 text-amber-600" /> 80mm Warranty Receipts
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/85 border border-amber-200/80 shadow-2xs">
              <Barcode className="w-3.5 h-3.5 text-sky-600" /> Strap Barcode Tags
            </span>
          </div>
        </div>

        {/* =================================================================== */}
        {/* RIGHT HALF (50% DESKTOP): FROSTED-PEARL LOGIN PANEL ON SAME CANVAS  */}
        {/* =================================================================== */}
        <div className="lg:w-1/2 relative z-10 flex flex-col justify-center px-6 py-8 sm:px-12 lg:px-14">
          <div className="w-full max-w-md mx-auto bg-white/88 backdrop-blur-xl border border-amber-200/80 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-amber-900/5 space-y-6">
            {/* Capital Watch Header & Pettah Store Identity */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                  <span>Authorized Merchant Portal</span>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
                  Owner: Rasheed
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-amber-600">
                CAPITAL WATCH
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 font-medium">
                No. 164, 2nd Cross Street, Pettah, Colombo •{' '}
                <span className="text-amber-700 font-bold">077 155 6949</span>
              </p>
            </div>

            {/* Light-Mode Role / Terminal Selector Tabs */}
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-2">
                Select Role or POS Cashier Counter
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-amber-50/70 p-1.5 rounded-2xl border border-amber-200/80">
                {ROLE_PRESETS.map((preset) => {
                  const active = selectedRolePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectRolePreset(preset)}
                      className={`py-2 px-2 rounded-xl text-[11px] font-bold transition text-center ${
                        active
                          ? 'bg-white text-amber-800 shadow-xs border border-amber-300'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5">
                Active Profile:{' '}
                <span className="font-semibold text-slate-800">
                  {ROLE_PRESETS.find((r) => r.id === selectedRolePreset)?.roleTitle}
                </span>
              </p>
            </div>

            {/* Sign-In Form */}
            <form onSubmit={handleLoginFormSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1.5">
                  Email Address or Cashier Terminal ID
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-amber-600/70 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="rasheed@capitalwatch.lk"
                    className="w-full bg-white border border-slate-200 focus:border-amber-500 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-800 focus:outline-none transition"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-700">
                    Password or Counter PIN
                  </label>
                  <button
                    type="button"
                    onClick={() => showToast('PIN reset link sent to Owner Rasheed (077 155 6949)')}
                    className="text-[11px] font-semibold text-amber-700 hover:underline"
                  >
                    Forgot PIN?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-amber-600/70 absolute left-3.5 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-white border border-slate-200 focus:border-amber-500 rounded-xl pl-10 pr-10 py-2.5 text-sm text-slate-800 focus:outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-3 text-slate-400 hover:text-amber-700"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 text-slate-600 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={keepSignedIn}
                    onChange={(e) => setKeepSignedIn(e.target.checked)}
                    className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                  />
                  <span>Remember Terminal</span>
                </label>
                <span className="text-[11px] text-emerald-700 font-semibold">
                  SSL Cloud Synced
                </span>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-bold text-sm shadow-md shadow-amber-500/20 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <span>Sign In to Capital Watch</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </form>

            {/* Instant One-Click Demo Sign-In Buttons (Strictly Light / Warm Gold / Emerald) */}
            <div className="pt-4 border-t border-amber-200/60 space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center">
                One-Click Instant Preview Access
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => completeSignIn(ROLE_PRESETS[0])}
                  className="py-2.5 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <UserCheck className="w-3.5 h-3.5 text-amber-600" />
                  <span>Enter as Rasheed — Owner View</span>
                </button>
                <button
                  type="button"
                  onClick={() => completeSignIn(ROLE_PRESETS[1])}
                  className="py-2.5 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <ShoppingCart className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Enter as Counter 01 Cashier</span>
                </button>
              </div>
            </div>

            {/* SaaS Buyer Footer Prompt */}
            <div className="bg-amber-50/60 border border-amber-200/80 rounded-2xl p-3.5 flex items-center justify-between gap-3 text-xs">
              <div>
                <p className="font-bold text-slate-800">Own a Watch or Retail Shop?</p>
                <p className="text-[11px] text-slate-600">
                  License this complete POS + Inventory + Mobile SaaS.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDemoLeadSubmitted(false);
                  setPricingModalOpen(true);
                }}
                className="shrink-0 px-3 py-2 rounded-xl bg-white hover:bg-amber-50 border border-amber-300 text-amber-800 font-bold text-[11px] shadow-2xs transition"
              >
                View Plans
              </button>
            </div>
          </div>
        </div>

        {/* =================================================================== */}
        {/* SAAS PRICING & LICENSE REQUEST MODAL (LIGHT FROSTED OVERLAY)        */}
        {/* =================================================================== */}
        {pricingModalOpen && (
          <div className="fixed inset-0 z-50 bg-white/75 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white text-slate-800 border border-amber-200 w-full max-w-4xl rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 my-8">
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-extrabold text-[10px] uppercase tracking-wider">
                    HOROLOGY CLOUD SAAS LICENSING
                  </span>
                  <h3 className="text-xl sm:text-2xl font-black text-slate-800 mt-1">
                    Deploy This System for Your Watch &amp; Retail Business
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Includes cloud setup, barcode label configuration, thermal printer drivers &amp; staff onboarding.
                  </p>
                </div>
                <button
                  onClick={() => setPricingModalOpen(false)}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {SAAS_PLANS.map((plan) => (
                  <div
                    key={plan.name}
                    className={`rounded-2xl p-5 border flex flex-col justify-between ${
                      plan.popular
                        ? 'border-amber-400 bg-amber-50/50 shadow-md relative'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div>
                      {plan.popular && (
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-extrabold uppercase mb-2">
                          Most Popular in Pettah
                        </span>
                      )}
                      <h4 className="text-base font-extrabold text-slate-800">{plan.name}</h4>
                      <div className="mt-2 flex items-baseline gap-1">
                        <span className="text-2xl font-black text-slate-900">{plan.price}</span>
                        <span className="text-xs text-slate-500">{plan.period}</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1.5">{plan.desc}</p>

                      <ul className="mt-4 space-y-2 text-xs text-slate-700">
                        {plan.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2">
                            <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      onClick={() => {
                        setDemoLeadSubmitted(true);
                        showToast(`Inquiry registered for ${plan.name}!`);
                      }}
                      className={`mt-5 w-full py-2.5 rounded-xl text-xs font-extrabold transition ${
                        plan.popular
                          ? 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white'
                          : 'bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900'
                      }`}
                    >
                      Select {plan.name}
                    </button>
                  </div>
                ))}
              </div>

              {demoLeadSubmitted && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between text-xs text-emerald-900">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>
                      <strong>License Request Confirmed!</strong> Our Colombo SaaS onboarding team will contact you to set up your custom shop tenant, or click <strong>Enter as Rasheed</strong> on the login screen to test immediately.
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: WHITE-THEME CAPITAL WATCH SAAS WORKSPACE (NO DARK COLORS)
  // =========================================================================
  return (
    <div className="min-h-screen bg-white text-slate-800 flex flex-col lg:flex-row font-sans selection:bg-amber-400 selection:text-white">
      {/* Floating Toast Notification (Light Pearl Glass) */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-white/95 backdrop-blur-md text-slate-800 border border-amber-300 px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ===================================================================== */}
      {/* PERSISTENT DESKTOP LEFT SIDEBAR NAVIGATION (WHITE THEME)              */}
      {/* ===================================================================== */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 flex-shrink-0 z-30">
        {/* Top Brand Header */}
        <div className="p-5 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-600 flex items-center justify-center text-white font-black text-base shadow-sm">
              <Watch className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-extrabold tracking-tight text-slate-900 text-sm">CAPITAL WATCH</h1>
              <p className="text-[11px] font-medium text-amber-700">Pettah, Colombo • 077 155 6949</p>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
              <UserCheck className="w-3 h-3 text-amber-600" /> {currentUser.label}
            </span>
            <span className="text-slate-400">No. 164, 2nd Cross St</span>
          </div>
        </div>

        {/* All 8 Navigation Links */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-medium transition ${
                  active
                    ? 'bg-amber-50 text-amber-900 border border-amber-200/80 font-bold shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 text-left">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-amber-600' : 'text-slate-400'}`} />
                  <span className="leading-snug">{item.label}</span>
                </span>
                {item.badge && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      active
                        ? 'bg-amber-600 text-white'
                        : item.badge === 'Live'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Sidebar Widget: 3 Cashier Counters Online & Sign Out */}
        <div className="p-4 border-t border-slate-200 bg-slate-50/80 space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700">
              <span>POS Terminals Status</span>
              <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full text-[10px]">
                3 / 3 Online
              </span>
            </div>
            <div className="space-y-1 text-[11px] text-slate-600">
              {['Counter 1 (Front)', 'Counter 2 (Wholesale)', 'Counter 3 (Express)'].map((cName) => (
                <div key={cName} className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    {cName}
                  </span>
                  <span className="text-[10px] text-slate-400">Ready</span>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={handleSignOut}
            className="w-full py-2 px-3 rounded-xl bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-slate-700 hover:text-rose-700 text-xs font-bold flex items-center justify-center gap-2 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Back to Login Screen</span>
          </button>
        </div>
      </aside>

      {/* ===================================================================== */}
      {/* MAIN CONTENT SHELL (WHITE BACKGROUND + SLATE-50 WORKSPACE)            */}
      {/* ===================================================================== */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen bg-slate-50/60">
        {/* Top Utility Header Bar */}
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                {navItems.find((n) => n.id === activeTab)?.label}
              </h2>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                No. 164, 2nd Cross Street, Pettah, Colombo • Wholesale &amp; Retail Operations
              </p>
            </div>
          </div>

          {/* Right Controls: Counter Switcher + AI Toggle + Owner Mobile Preview + Sign Out */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <select
              value={activeCounter}
              onChange={(e) => setActiveCounter(e.target.value)}
              className="bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-amber-600 shadow-2xs"
            >
              <option value="Cashier 01 - Front Desk">Cashier 01 - Front Desk</option>
              <option value="Cashier 02 - Wholesale">Cashier 02 - Wholesale</option>
              <option value="Cashier 03 - Express">Cashier 03 - Express</option>
            </select>

            <button
              onClick={() => {
                setAiEnabled(!aiEnabled);
                showToast(`AI Smart Features ${!aiEnabled ? 'Enabled (ON)' : 'Disabled (OFF)'}`);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                aiEnabled
                  ? 'bg-amber-50 border-amber-300 text-amber-800 shadow-2xs'
                  : 'bg-slate-100 border-slate-200 text-slate-500'
              }`}
            >
              <Sparkles className={`w-3.5 h-3.5 ${aiEnabled ? 'text-amber-600' : 'text-slate-400'}`} />
              <span>AI Features: {aiEnabled ? 'ON' : 'OFF'}</span>
            </button>

            <button
              onClick={() => {
                if (activeTab !== 'dashboard') setActiveTab('dashboard');
                setMobileOwnerPreview(!mobileOwnerPreview);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                mobileOwnerPreview
                  ? 'bg-amber-600 border-amber-600 text-white shadow-2xs'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {mobileOwnerPreview ? (
                <Monitor className="w-3.5 h-3.5" />
              ) : (
                <Smartphone className="w-3.5 h-3.5 text-amber-600" />
              )}
              <span>{mobileOwnerPreview ? 'Desktop View' : "Rasheed's Phone View"}</span>
            </button>

            <button
              onClick={handleSignOut}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-white hover:bg-rose-50 border border-slate-300 hover:border-rose-300 text-slate-700 hover:text-rose-700 transition"
              title="Back to Login Screen"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Login Screen</span>
            </button>
          </div>
        </header>

        {/* Mobile Drawer Navigation */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-slate-200 p-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold ${
                    activeTab === item.id
                      ? 'bg-amber-600 text-white'
                      : 'bg-slate-50 text-slate-700 border border-slate-200'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && <span className="text-[10px] opacity-80">{item.badge}</span>}
                </button>
              );
            })}
          </div>
        )}

        {/* MAIN WORKSPACE CONTENT */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
          {/* ===================================================================== */}
          {/* 1. LIVE DASHBOARD (WITH OWNER MOBILE VIEW TOGGLE)                     */}
          {/* ===================================================================== */}
          {activeTab === 'dashboard' && (
            <div
              className={
                mobileOwnerPreview
                  ? 'max-w-sm mx-auto bg-white border-[6px] border-amber-200 rounded-[2.5rem] p-4 shadow-2xl space-y-4'
                  : 'space-y-6'
              }
            >
              {mobileOwnerPreview && (
                <div className="text-center pb-3 border-b border-slate-200">
                  <div className="w-16 h-1.5 bg-amber-300 rounded-full mx-auto mb-2.5" />
                  <p className="text-xs font-extrabold text-amber-700">CAPITAL WATCH • MOBILE</p>
                  <p className="text-[11px] text-slate-600 font-medium">Owner: Rasheed (077 155 6949)</p>
                </div>
              )}

              {/* Optional AI Restock & Margin Banner */}
              {aiEnabled && (
                <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-amber-600 text-white shrink-0">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
                        AI Restock &amp; Margin Intelligence
                      </h3>
                      <p className="text-xs text-slate-700 mt-1">
                        Wholesale drives <span className="font-bold text-emerald-700">95%</span> of today&apos;s billed volume.{' '}
                        <span className="font-bold text-slate-900">Curren Gold Mesh Quartz</span> (6 left) and{' '}
                        <span className="font-bold text-slate-900">Citizen Rose Gold Crystal</span> (4 left) need urgent Pettah warehouse restocking before weekend dealer orders.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveTab('inventory')}
                    className="shrink-0 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition shadow-2xs"
                  >
                    Restock Now
                  </button>
                </div>
              )}

              {/* Top Financial KPI Cards */}
              <div
                className={`grid ${
                  mobileOwnerPreview ? 'grid-cols-1 gap-3' : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4'
                }`}
              >
                <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Today&apos;s Sales (3 Counters)</span>
                    <TrendingUp className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="text-xl font-extrabold text-slate-900 mt-2">{formatLKR(todayStats.totalSales)}</p>
                  <div className="mt-2 flex items-center justify-between text-[11px] font-semibold">
                    <span className="text-emerald-700">W/S: {formatLKR(todayStats.wholesaleSales)}</span>
                    <span className="text-amber-700">Retail: {formatLKR(todayStats.retailSales)}</span>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Today&apos;s Expenses</span>
                    <TrendingDown className="w-4 h-4 text-rose-600" />
                  </div>
                  <p className="text-xl font-extrabold text-slate-900 mt-2">{formatLKR(todayStats.totalExpenses)}</p>
                  <p className="mt-2 text-[11px] text-slate-500">Utilities, Courier &amp; Staff</p>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Net Cash Surplus</span>
                    <Banknote className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="text-xl font-extrabold text-emerald-700 mt-2">{formatLKR(todayStats.netProfit)}</p>
                  <p className="mt-2 text-[11px] text-emerald-700 font-medium">Positive Daily Margin</p>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Debtors Receivable</span>
                    <UserCheck className="w-4 h-4 text-amber-600" />
                  </div>
                  <p className="text-xl font-extrabold text-amber-700 mt-2">{formatLKR(todayStats.totalDebtors)}</p>
                  <button
                    onClick={() => setActiveTab('debtors')}
                    className="mt-2 text-[11px] font-semibold text-amber-700 hover:underline flex items-center gap-1"
                  >
                    {debtors.length} Wholesale Buyers <ArrowUpRight className="w-3 h-3" />
                  </button>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Creditors Payable</span>
                    <Wallet className="w-4 h-4 text-rose-600" />
                  </div>
                  <p className="text-xl font-extrabold text-rose-600 mt-2">{formatLKR(todayStats.totalCreditors)}</p>
                  <button
                    onClick={() => setActiveTab('creditors')}
                    className="mt-2 text-[11px] font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1"
                  >
                    {creditors.length} Watch Suppliers <ArrowUpRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Weekly Sales vs Expenses Chart & Low Stock Alerts */}
              <div className={`grid ${mobileOwnerPreview ? 'grid-cols-1 gap-4' : 'grid-cols-1 lg:grid-cols-12 gap-5'}`}>
                <div className={`${mobileOwnerPreview ? '' : 'lg:col-span-7'} bg-white border border-slate-200 rounded-2xl p-5 shadow-sm`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Weekly Sales vs. Expenses Analysis</h3>
                      <p className="text-xs text-slate-500">7-day Wholesale, Retail &amp; Expense trend</p>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] font-semibold">
                      <span className="flex items-center gap-1 text-emerald-700">
                        <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" /> Wholesale
                      </span>
                      <span className="flex items-center gap-1 text-amber-700">
                        <span className="w-2.5 h-2.5 rounded-xs bg-amber-500" /> Retail
                      </span>
                      <span className="flex items-center gap-1 text-rose-600">
                        <span className="w-2.5 h-2.5 rounded-xs bg-rose-500" /> Expense
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-7 gap-2 items-end h-48 pt-6 pb-2 px-1 border-b border-slate-200">
                    {WEEKLY_CHART_DATA.map((d) => {
                      const maxVal = 460000;
                      const wsHeight = Math.round((d.wholesale / maxVal) * 100);
                      const rtHeight = Math.round((d.retail / maxVal) * 100);
                      const exHeight = Math.max(6, Math.round((d.expenses / maxVal) * 100));
                      return (
                        <div key={d.day} className="flex flex-col items-center h-full justify-end">
                          <div className="w-full flex items-end justify-center gap-1 h-36">
                            <div className="w-3 sm:w-4 flex flex-col justify-end h-full">
                              <div
                                style={{ height: `${rtHeight}%` }}
                                className="w-full bg-amber-500 rounded-t-xs"
                                title={`Retail: ${formatLKR(d.retail)}`}
                              />
                              <div
                                style={{ height: `${wsHeight}%` }}
                                className="w-full bg-emerald-600 rounded-b-xs"
                                title={`Wholesale: ${formatLKR(d.wholesale)}`}
                              />
                            </div>
                            <div
                              style={{ height: `${exHeight}%` }}
                              className="w-1.5 sm:w-2 bg-rose-500 rounded-t-xs"
                              title={`Expenses: ${formatLKR(d.expenses)}`}
                            />
                          </div>
                          <span className="text-[11px] text-slate-600 mt-2 font-semibold">{d.day}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Low Stock Alerts & 3-Counter Breakdown */}
                <div className={`${mobileOwnerPreview ? '' : 'lg:col-span-5'} space-y-4`}>
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 mb-3">
                      3-Cashier Counter Live Sales
                    </h3>
                    <div className="space-y-2">
                      {Object.entries(todayStats.counterBreakdown).map(([cLabel, val]) => (
                        <div key={cLabel} className="flex items-center justify-between bg-slate-50 border border-slate-200/80 px-3 py-2 rounded-xl text-xs">
                          <span className="font-semibold text-slate-800">{cLabel}</span>
                          <span className="font-bold text-emerald-700">{formatLKR(val)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white border border-rose-200 rounded-2xl p-4 shadow-sm">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-700 mb-2.5 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-rose-600" />
                      Low Stock Alerts ({todayStats.lowStockItems.length})
                    </h3>
                    <div className="space-y-2">
                      {todayStats.lowStockItems.map((w) => (
                        <div key={w.id} className="flex items-center justify-between text-xs bg-rose-50/70 border border-rose-200/80 px-3 py-2 rounded-xl">
                          <span className="font-semibold text-slate-800 truncate pr-2">{w.brand} {w.model}</span>
                          <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white font-bold text-[10px] shrink-0">
                            {w.stock} left
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Fast-Moving & Top-Selling Watches Showcase (FULL-BLEED WATCH IMAGE + FROSTED-WHITE GLASS) */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">Fast-Moving &amp; Top-Selling Watches</h3>
                    <p className="text-xs text-slate-500">30-day top performers across Wholesale &amp; Retail</p>
                  </div>
                  <button
                    onClick={() => setActiveTab('pos')}
                    className="text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1"
                  >
                    Open POS <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className={`grid ${mobileOwnerPreview ? 'grid-cols-1 gap-3' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'}`}>
                  {todayStats.fastMoving.slice(0, 4).map((watch, index) => (
                    <div
                      key={watch.id}
                      onClick={() => {
                        addToCart(watch);
                        setActiveTab('pos');
                      }}
                      className="relative h-64 rounded-2xl overflow-hidden border border-slate-200 shadow-sm cursor-pointer group flex flex-col justify-between p-3"
                    >
                      <img
                        src={watch.imageUrl}
                        alt={watch.model}
                        onError={(e) => {
                          e.currentTarget.src = WATCH_FALLBACK_SVG;
                        }}
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />

                      {/* Bright Frosted-White Top Badges */}
                      <div className="relative z-10 flex items-center justify-between gap-1">
                        <span className="px-2.5 py-1 rounded-full bg-white/92 backdrop-blur-md border border-amber-200 text-amber-800 font-extrabold text-[10px] uppercase tracking-wider shadow-xs">
                          #{index + 1} • {watch.brand}
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-white/92 backdrop-blur-md border border-emerald-200 text-emerald-700 font-bold text-[10px] shadow-xs">
                          {watch.sold30d} Sold / 30d
                        </span>
                      </div>

                      {/* Bright Frosted-White Bottom Overlay Bar */}
                      <div className="relative z-10 bg-white/94 backdrop-blur-md border border-white rounded-xl p-2.5 shadow-sm text-slate-800">
                        <h4 className="text-xs font-bold leading-snug line-clamp-1">{watch.model}</h4>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          SKU: {watch.sku} • Stock: {watch.stock} pcs
                        </p>
                        <div className="mt-1.5 pt-1.5 border-t border-slate-200/80 flex items-baseline justify-between">
                          <div>
                            <span className="text-[9px] uppercase text-emerald-700 block font-bold">Wholesale</span>
                            <span className="text-xs font-extrabold text-emerald-700">
                              {formatLKR(watch.wholesalePrice)}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-[9px] uppercase text-amber-700 block font-bold">Retail</span>
                            <span className="text-xs font-extrabold text-slate-800">
                              {formatLKR(watch.retailPrice)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* 2. POS BILLING SYSTEM (FULL-BLEED WATCH IMAGE + FROSTED-WHITE GLASS)  */}
          {/* ===================================================================== */}
          {activeTab === 'pos' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left Side: Barcode Input & Watch Catalog (7 Cols) */}
              <div className="lg:col-span-7 space-y-4">
                <form onSubmit={handleBarcodeScanSubmit} className="flex gap-2">
                  <div className="relative flex-1">
                    <Barcode className="w-5 h-5 text-amber-600 absolute left-3.5 top-2.5" />
                    <input
                      type="text"
                      value={posSearch}
                      onChange={(e) => setPosSearch(e.target.value)}
                      placeholder="Scan barcode (e.g. 8901101) & press Enter, or search brand/model..."
                      className="w-full bg-white border border-slate-300 rounded-xl pl-11 pr-10 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-amber-600 shadow-2xs"
                    />
                    <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      addToCart(watches[0]);
                      showToast('Simulated Barcode Scan: 8901101 (Casio Chronograph)');
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-amber-50 border border-slate-300 text-xs font-bold text-slate-800 shrink-0 shadow-2xs"
                  >
                    Simulate Scan
                  </button>
                </form>

                {aiEnabled && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-center gap-2.5 text-xs text-slate-800">
                    <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      <strong className="text-amber-900">AI Margin Guardrail:</strong>{' '}
                      {saleMode === 'WHOLESALE'
                        ? 'Wholesale dealer rates active. Keep total discount under 8% to protect import margin.'
                        : 'Retail walk-in rates active. Suggest a spare leather strap (+LKR 1,200) at checkout.'}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
                  {watches
                    .filter(
                      (w) =>
                        w.brand.toLowerCase().includes(posSearch.toLowerCase()) ||
                        w.model.toLowerCase().includes(posSearch.toLowerCase()) ||
                        w.barcode.includes(posSearch) ||
                        w.sku.toLowerCase().includes(posSearch.toLowerCase())
                    )
                    .map((watch) => {
                      const activePrice =
                        saleMode === 'WHOLESALE' ? watch.wholesalePrice : watch.retailPrice;
                      const isLow = watch.stock <= watch.lowStockThreshold;
                      return (
                        <button
                          key={watch.id}
                          onClick={() => addToCart(watch)}
                          className="relative h-64 text-left rounded-2xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-md hover:border-amber-400 transition flex flex-col justify-between p-3 group"
                        >
                          <img
                            src={watch.imageUrl}
                            alt={watch.model}
                            onError={(e) => {
                              e.currentTarget.src = WATCH_FALLBACK_SVG;
                            }}
                            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />

                          {/* Bright Frosted-White Top Badges */}
                          <div className="relative z-10 w-full flex items-center justify-between gap-1">
                            <span className="px-2.5 py-0.5 rounded-full bg-white/92 backdrop-blur-md border border-amber-200 text-amber-800 font-extrabold text-[10px] uppercase tracking-wider shadow-xs">
                              {watch.brand}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full bg-white/92 backdrop-blur-md border text-[10px] font-bold shadow-xs ${
                                isLow
                                  ? 'border-rose-300 text-rose-700'
                                  : 'border-slate-200 text-slate-700'
                              }`}
                            >
                              {isLow ? `Low: ${watch.stock}` : `Stock: ${watch.stock}`}
                            </span>
                          </div>

                          {/* Bright Frosted-White Bottom Overlay Bar */}
                          <div className="relative z-10 w-full bg-white/94 backdrop-blur-md border border-white rounded-xl p-2.5 shadow-sm text-slate-800">
                            <h4 className="text-xs font-bold leading-snug line-clamp-1 group-hover:text-amber-700 transition">
                              {watch.model}
                            </h4>
                            <p className="text-[10px] text-slate-500 mt-0.5 font-mono">
                              {watch.sku} • {watch.barcode}
                            </p>

                            <div className="mt-1.5 pt-1.5 border-t border-slate-200/80 flex items-center justify-between gap-1">
                              <div>
                                <span className="text-[9px] uppercase tracking-wider text-amber-700 block font-bold">
                                  {saleMode} PRICE
                                </span>
                                <span className="text-xs font-black text-emerald-700">
                                  {formatLKR(activePrice)}
                                </span>
                              </div>
                              <span className="px-2 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-extrabold text-[10px]">
                                + Add to Bill
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>

              {/* Right Side: White Billing & Checkout Panel (5 Cols) */}
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
                    <button
                      onClick={() => {
                        setSaleMode('RETAIL');
                        setPaymentMethod('CASH');
                      }}
                      className={`py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                        saleMode === 'RETAIL'
                          ? 'bg-amber-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Store className="w-4 h-4" /> Retail (Walk-in)
                    </button>
                    <button
                      onClick={() => {
                        setSaleMode('WHOLESALE');
                        setPaymentMethod('CREDIT');
                      }}
                      className={`py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                        saleMode === 'WHOLESALE'
                          ? 'bg-emerald-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <UserCheck className="w-4 h-4" /> Wholesale (Dealer)
                    </button>
                  </div>

                  <div className="mt-3.5">
                    {saleMode === 'WHOLESALE' ? (
                      <div>
                        <label className="text-[11px] font-bold text-emerald-700 block mb-1">
                          Island-Wide Wholesale Buyer / Dealer
                        </label>
                        <select
                          value={selectedDebtorId}
                          onChange={(e) => setSelectedDebtorId(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900"
                        >
                          {debtors.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name} ({d.city}) — Bal: {formatLKR(d.balance)}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                            Customer Name
                          </label>
                          <input
                            type="text"
                            value={walkInCustomer}
                            onChange={(e) => setWalkInCustomer(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                            Mobile (Warranty)
                          </label>
                          <input
                            type="text"
                            placeholder="07X XXX XXXX"
                            value={walkInPhone}
                            onChange={(e) => setWalkInPhone(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 space-y-2.5 max-h-72 overflow-y-auto pr-1">
                    {cart.length === 0 ? (
                      <div className="text-center py-10 border border-dashed border-slate-300 rounded-xl bg-slate-50">
                        <p className="text-xs text-slate-500">
                          Cart is empty. Scan a barcode or click any watch card.
                        </p>
                      </div>
                    ) : (
                      cart.map((item) => {
                        const unitPrice =
                          saleMode === 'WHOLESALE' ? item.wholesalePrice : item.retailPrice;
                        const lineNet = Math.max(0, unitPrice * item.qty - item.itemDiscount);
                        return (
                          <div
                            key={item.id}
                            className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                <img
                                  src={item.imageUrl}
                                  alt={item.model}
                                  onError={(e) => {
                                    e.currentTarget.src = WATCH_FALLBACK_SVG;
                                  }}
                                  className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                                />
                                <div>
                                  <p className="font-bold text-slate-900">
                                    {item.brand} — {item.model}
                                  </p>
                                  <p className="text-[11px] text-slate-500">
                                    {formatLKR(unitPrice)} × {item.qty} pcs
                                  </p>
                                </div>
                              </div>
                              <button
                                onClick={() => setCart(cart.filter((c) => c.id !== item.id))}
                                className="text-slate-400 hover:text-rose-600 p-1"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() =>
                                    setCart(
                                      cart.map((c) =>
                                        c.id === item.id ? { ...c, qty: Math.max(1, c.qty - 1) } : c
                                      )
                                    )
                                  }
                                  className="w-6 h-6 rounded bg-white border border-slate-300 text-slate-800 font-bold"
                                >
                                  -
                                </button>
                                <span className="w-6 text-center font-bold text-slate-900">{item.qty}</span>
                                <button
                                  onClick={() => addToCart(item)}
                                  className="w-6 h-6 rounded bg-white border border-slate-300 text-slate-800 font-bold"
                                >
                                  +
                                </button>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <span className="text-[11px] text-slate-500">Disc:</span>
                                <input
                                  type="number"
                                  min={0}
                                  value={item.itemDiscount}
                                  onChange={(e) =>
                                    setCart(
                                      cart.map((c) =>
                                        c.id === item.id
                                          ? { ...c, itemDiscount: Number(e.target.value) || 0 }
                                          : c
                                      )
                                    )
                                  }
                                  className="w-20 bg-white border border-slate-300 rounded-lg px-2 py-1 text-right text-slate-900 font-medium"
                                />
                              </div>

                              <span className="font-extrabold text-amber-700">{formatLKR(lineNet)}</span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-200 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-600">Overall Bill Discount (LKR)</span>
                    <input
                      type="number"
                      min={0}
                      value={cartDiscount}
                      onChange={(e) => setCartDiscount(Number(e.target.value) || 0)}
                      className="w-28 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1 text-right font-semibold text-slate-900"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-700">
                      Net Payable ({posTotals.totalItems} pcs)
                    </span>
                    <span className="text-xl font-black text-emerald-700">
                      {formatLKR(posTotals.grandTotal)}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 text-[11px]">
                    {[
                      { id: 'CASH', label: 'Cash', icon: Banknote },
                      { id: 'CARD', label: 'Card', icon: CreditCard },
                      { id: 'BANK_TRANSFER', label: 'Bank', icon: Building2 },
                      { id: 'CREDIT', label: 'Credit', icon: BookOpen }
                    ].map((pm) => {
                      const Icon = pm.icon;
                      return (
                        <button
                          key={pm.id}
                          onClick={() => setPaymentMethod(pm.id)}
                          className={`py-2 px-1 rounded-xl border font-bold flex flex-col items-center gap-1 transition ${
                            paymentMethod === pm.id
                              ? 'bg-amber-50 border-amber-500 text-amber-900'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{pm.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    disabled={cart.length === 0}
                    onClick={completePosSale}
                    className="w-full py-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm transition"
                  >
                    <Printer className="w-4 h-4" />
                    Complete Sale &amp; Print Invoice ({activeCounter.split(' - ')[0]})
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* 3. INVENTORY & BARCODES (FULL-BLEED WATCH IMAGE + FROSTED-WHITE GLASS)*/}
          {/* ===================================================================== */}
          {activeTab === 'inventory' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 flex-1">
                  <div className="relative flex-1 min-w-[220px] max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                    <input
                      type="text"
                      value={inventorySearch}
                      onChange={(e) => setInventorySearch(e.target.value)}
                      placeholder="Filter inventory by brand, model, SKU or barcode..."
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800"
                    />
                  </div>
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                    {['ALL', 'MEN', 'WOMEN', 'SMART'].map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setInventoryCategory(cat)}
                        className={`px-3 py-1 rounded-lg text-[11px] font-bold transition ${
                          inventoryCategory === cat
                            ? 'bg-white text-slate-900 shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => setAddWatchModal(true)}
                  className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs"
                >
                  <Plus className="w-4 h-4" /> Add New Watch SKU
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {watches
                  .filter((w) => {
                    const matchesCat = inventoryCategory === 'ALL' || w.category === inventoryCategory;
                    const matchesText =
                      w.brand.toLowerCase().includes(inventorySearch.toLowerCase()) ||
                      w.model.toLowerCase().includes(inventorySearch.toLowerCase()) ||
                      w.sku.toLowerCase().includes(inventorySearch.toLowerCase()) ||
                      w.barcode.includes(inventorySearch);
                    return matchesCat && matchesText;
                  })
                  .map((watch) => {
                    const isLow = watch.stock <= watch.lowStockThreshold;
                    return (
                      <div
                        key={watch.id}
                        className="relative h-72 rounded-2xl overflow-hidden border border-slate-200 shadow-sm group flex flex-col justify-between p-3"
                      >
                        <img
                          src={watch.imageUrl}
                          alt={watch.model}
                          onError={(e) => {
                            e.currentTarget.src = WATCH_FALLBACK_SVG;
                          }}
                          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />

                        {/* Bright Frosted-White Top Badges */}
                        <div className="relative z-10 flex items-center justify-between gap-2">
                          <span className="px-2.5 py-1 rounded-full bg-white/92 backdrop-blur-md border border-amber-200 text-amber-800 font-extrabold text-[10px] uppercase tracking-wider shadow-xs">
                            {watch.brand}
                          </span>
                          <span
                            className={`px-2.5 py-1 rounded-full bg-white/92 backdrop-blur-md border text-[10px] font-bold shadow-xs ${
                              isLow
                                ? 'border-rose-300 text-rose-700'
                                : 'border-slate-200 text-slate-700'
                            }`}
                          >
                            {isLow ? `Low Stock: ${watch.stock}` : `In Stock: ${watch.stock}`}
                          </span>
                        </div>

                        {/* Bright Frosted-White Bottom Overlay Bar */}
                        <div className="relative z-10 bg-white/94 backdrop-blur-md border border-white rounded-xl p-2.5 shadow-sm text-slate-800 space-y-2">
                          <div>
                            <h4 className="text-xs font-bold leading-snug line-clamp-1">{watch.model}</h4>
                            <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                              {watch.sku} • {watch.barcode} • {watch.warrantyMonths}M Warranty
                            </p>
                          </div>

                          <div className="pt-1.5 border-t border-slate-200/80 flex items-baseline justify-between">
                            <div>
                              <span className="text-[9px] uppercase text-emerald-700 block font-bold">Wholesale</span>
                              <span className="text-xs font-extrabold text-emerald-700">
                                {formatLKR(watch.wholesalePrice)}
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="text-[9px] uppercase text-amber-700 block font-bold">Retail</span>
                              <span className="text-xs font-extrabold text-slate-800">
                                {formatLKR(watch.retailPrice)}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-0.5">
                            <div className="flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-lg p-0.5">
                              <button
                                onClick={() => adjustWatchStock(watch.id, -1)}
                                className="w-6 h-6 rounded bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs"
                                title="Decrease Stock"
                              >
                                -
                              </button>
                              <span className="px-2 text-[11px] font-bold text-slate-800">{watch.stock}</span>
                              <button
                                onClick={() => adjustWatchStock(watch.id, 1)}
                                className="w-6 h-6 rounded bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs"
                                title="Increase Stock"
                              >
                                +
                              </button>
                            </div>

                            <button
                              onClick={() => setBarcodeModalWatch(watch)}
                              className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[11px] flex items-center gap-1 shadow-2xs"
                            >
                              <Tag className="w-3 h-3" /> Print Barcode
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* 4. WHOLESALE & RETAIL RETURNS + INVOICES                              */}
          {/* ===================================================================== */}
          {activeTab === 'returns' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <RotateCcw className="w-4 h-4 text-amber-600" />
                    Process Wholesale / Retail Return
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Generate a Credit Note and choose whether returned watches go back into sellable stock
                  </p>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Select Original Invoice
                  </label>
                  <select
                    value={selectedReturnInvoiceId}
                    onChange={(e) => {
                      setSelectedReturnInvoiceId(e.target.value);
                      setReturnQuantities({});
                    }}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2.5 text-xs text-slate-900 font-medium"
                  >
                    {invoices.map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.invoiceNo} — {inv.partyName} ({formatLKR(inv.grandTotal)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2.5">
                  {invoices
                    .find((i) => i.id === selectedReturnInvoiceId)
                    ?.items.map((item) => (
                      <div
                        key={item.productId}
                        className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-slate-900">{item.name}</p>
                          <p className="text-slate-500">
                            Billed: {item.qty} pcs @ {formatLKR(item.unitPrice)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-slate-600 font-medium">Return Qty:</span>
                          <input
                            type="number"
                            min={0}
                            max={item.qty}
                            value={returnQuantities[item.productId] || ''}
                            onChange={(e) =>
                              setReturnQuantities({
                                ...returnQuantities,
                                [item.productId]: Math.min(item.qty, Number(e.target.value) || 0)
                              })
                            }
                            placeholder="0"
                            className="w-16 bg-white border border-slate-300 rounded-lg px-2 py-1 text-center font-bold text-slate-900"
                          />
                        </div>
                      </div>
                    ))}
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={returnRestock}
                    onChange={(e) => setReturnRestock(e.target.checked)}
                    className="rounded border-slate-300 text-amber-600"
                  />
                  <span>Condition OK — Restore returned units to sellable inventory (Uncheck if defective)</span>
                </label>

                <button
                  onClick={handleProcessReturn}
                  className="w-full py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-2xs transition"
                >
                  Issue Credit Note &amp; Update Ledger
                </button>
              </div>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <h3 className="text-base font-bold text-slate-900 mb-4">Completed Invoices &amp; Receipts</h3>
                <div className="space-y-2.5">
                  {invoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-extrabold text-amber-700">{inv.invoiceNo}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              inv.mode === 'WHOLESALE'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {inv.mode}
                          </span>
                          <span className="text-slate-500">{inv.counter}</span>
                        </div>
                        <p className="font-bold text-slate-900 mt-1">{inv.partyName}</p>
                        <p className="text-[11px] text-slate-500">
                          {inv.date} • {inv.paymentMethod}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-sm font-extrabold text-slate-900">{formatLKR(inv.grandTotal)}</p>
                          <span className="text-[10px] font-bold text-emerald-700">{inv.status}</span>
                        </div>
                        <button
                          onClick={() => setReceiptModalInvoice(inv)}
                          className="p-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700"
                          title="View 80mm Thermal Receipt"
                        >
                          <Receipt className="w-4 h-4 text-amber-600" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* 5. DEBTORS (CUSTOMER / DEALER CREDIT LEDGER)                          */}
          {/* ===================================================================== */}
          {activeTab === 'debtors' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Debtors — Island-Wide Wholesale Buyer Credits</h3>
                  <p className="text-xs text-slate-500">
                    Track dealer credit limits, outstanding balances, and record partial or full settlements
                  </p>
                </div>
                <div className="px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs font-extrabold text-amber-900">
                  Total Receivables: {formatLKR(todayStats.totalDebtors)}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {debtors.map((d) => {
                  const pct = Math.min(100, Math.round((d.balance / d.creditLimit) * 100));
                  return (
                    <div
                      key={d.id}
                      className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4"
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold uppercase">
                            {d.city} Dealer
                          </span>
                          <h4 className="text-base font-bold text-slate-900 mt-1.5">{d.name}</h4>
                          <p className="text-xs text-slate-500">
                            {d.contact} • {d.phone}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-[11px] text-slate-500 block">Outstanding Due</span>
                          <span className="text-lg font-black text-amber-700">{formatLKR(d.balance)}</span>
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                          <span>Credit Limit Utilization ({pct}%)</span>
                          <span>Limit: {formatLKR(d.creditLimit)}</span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            style={{ width: `${pct}%` }}
                            className={`h-full rounded-full ${pct > 80 ? 'bg-rose-500' : 'bg-amber-500'}`}
                          />
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span className="text-slate-400">Last Activity: {d.lastActivity}</span>
                        <button
                          onClick={() => setSettlementModal({ type: 'DEBTOR', party: d })}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-2xs"
                        >
                          Record Settlement
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* 6. CREDITORS (SUPPLIER CREDIT LEDGER)                                 */}
          {/* ===================================================================== */}
          {activeTab === 'creditors' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Creditors — Watch Importers &amp; Supplier Payables</h3>
                  <p className="text-xs text-slate-500">
                    Manage supplier credit lines, upcoming invoice due dates, and outgoing settlements
                  </p>
                </div>
                <div className="px-4 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-extrabold text-rose-800">
                  Total Payables: {formatLKR(todayStats.totalCreditors)}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {creditors.map((c) => (
                  <div
                    key={c.id}
                    className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold uppercase">
                          {c.city}
                        </span>
                        <h4 className="text-base font-bold text-slate-900 mt-1.5">{c.name}</h4>
                        <p className="text-xs text-slate-500">
                          {c.contact} • {c.phone}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-[11px] text-slate-500 block">Due Date: {c.dueDate}</span>
                        <span className="text-lg font-black text-rose-600">{formatLKR(c.balance)}</span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-500">Supplier Credit Line: {formatLKR(c.creditLimit)}</span>
                      <button
                        onClick={() => setSettlementModal({ type: 'CREDITOR', party: c })}
                        className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold shadow-2xs"
                      >
                        Record Payment
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* 7. SHOP EXPENSES                                                      */}
          {/* ===================================================================== */}
          {activeTab === 'expenses' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <form
                onSubmit={handleAddExpense}
                className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3 text-xs h-fit"
              >
                <h4 className="text-sm font-bold text-slate-900">Record Pettah Shop Expense</h4>
                <div>
                  <label className="text-slate-600 font-semibold block mb-1">Expense Description *</label>
                  <input
                    required
                    value={newExpenseTitle}
                    onChange={(e) => setNewExpenseTitle(e.target.value)}
                    placeholder="e.g. Courier charges to Kandy"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
                  />
                </div>
                <div>
                  <label className="text-slate-600 font-semibold block mb-1">Category</label>
                  <select
                    value={newExpenseCategory}
                    onChange={(e) => setNewExpenseCategory(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
                  >
                    <option value="Utilities">Utilities &amp; Rent</option>
                    <option value="Logistics">Logistics &amp; Courier</option>
                    <option value="Staff Welfare">Staff Welfare &amp; Batta</option>
                    <option value="Stationery">Packaging &amp; Thermal Rolls</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-600 font-semibold block mb-1">Amount (LKR) *</label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={newExpenseAmount}
                    onChange={(e) => setNewExpenseAmount(e.target.value)}
                    placeholder="3500"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-bold"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold"
                >
                  + Add Expense Entry
                </button>
              </form>

              <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-sm font-bold text-slate-900">Shop Operational Expense Ledger</h4>
                  <span className="px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-extrabold">
                    Total: {formatLKR(todayStats.totalExpenses)}
                  </span>
                </div>
                <div className="divide-y divide-slate-100 text-xs">
                  {expenses.map((ex) => (
                    <div key={ex.id} className="py-3 flex items-center justify-between">
                      <div>
                        <p className="font-bold text-slate-900">{ex.title}</p>
                        <p className="text-slate-500">
                          {ex.category} • {ex.date}
                        </p>
                      </div>
                      <span className="font-extrabold text-rose-600">-{formatLKR(ex.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* 8. REPORTS & P&L (DAILY / WEEKLY / MONTHLY)                           */}
          {/* ===================================================================== */}
          {activeTab === 'reports' && (
            <div className="space-y-5">
              <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Profit &amp; Loss Financial Reports</h3>
                  <p className="text-xs text-slate-500">Filter by Daily, Weekly, or Monthly periods across all 3 counters</p>
                </div>
                <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                  {['DAILY', 'WEEKLY', 'MONTHLY'].map((period) => (
                    <button
                      key={period}
                      onClick={() => setReportPeriod(period)}
                      className={`px-4 py-1.5 rounded-lg text-xs font-bold transition ${
                        reportPeriod === period
                          ? 'bg-amber-600 text-white shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {period}
                    </button>
                  ))}
                </div>
              </div>

              {(() => {
                const multiplier = reportPeriod === 'DAILY' ? 1 : reportPeriod === 'WEEKLY' ? 7 : 30;
                const rev = todayStats.totalSales * multiplier;
                const exp = todayStats.totalExpenses * multiplier;
                const profit = rev - exp;
                const marginPct = rev > 0 ? Math.round((profit / rev) * 100) : 0;
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                      <p className="text-xs font-semibold text-slate-500 uppercase">{reportPeriod} Gross Revenue</p>
                      <p className="text-2xl font-black text-slate-900 mt-2">{formatLKR(rev)}</p>
                      <p className="text-xs text-emerald-700 font-medium mt-1">Wholesale + Retail</p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                      <p className="text-xs font-semibold text-slate-500 uppercase">{reportPeriod} Expenses</p>
                      <p className="text-2xl font-black text-rose-600 mt-2">{formatLKR(exp)}</p>
                      <p className="text-xs text-slate-500 mt-1">Shop Operations</p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                      <p className="text-xs font-semibold text-slate-500 uppercase">{reportPeriod} Net Profit</p>
                      <p className="text-2xl font-black text-emerald-700 mt-2">{formatLKR(profit)}</p>
                      <p className="text-xs text-emerald-700 font-medium mt-1">Net Surplus</p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                      <p className="text-xs font-semibold text-slate-500 uppercase">Net Operating Margin</p>
                      <p className="text-2xl font-black text-amber-700 mt-2">{marginPct}%</p>
                      <p className="text-xs text-slate-500 mt-1">Pettah Benchmark: 28%+</p>
                    </div>
                  </div>
                );
              })()}

              {/* Top-Selling Brands Breakdown */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <h4 className="text-sm font-bold text-slate-900 mb-3">Brand Performance &amp; Stock Valuation</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  {watches.slice(0, 4).map((w) => (
                    <div key={w.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                      <div className="flex items-center justify-between font-bold text-slate-900">
                        <span>{w.brand}</span>
                        <span className="text-emerald-700">{w.sold30d} units</span>
                      </div>
                      <p className="text-slate-500 truncate mt-0.5">{w.model}</p>
                      <p className="text-[11px] font-semibold text-amber-800 mt-2">
                        Stock Value: {formatLKR(w.stock * w.wholesalePrice)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ===================================================================== */}
      {/* MODALS: 80MM THERMAL INVOICE, BARCODE TAG, ADD WATCH, SETTLEMENT      */}
      {/* ===================================================================== */}

      {/* 1. 80mm Thermal Invoice & Watch Warranty Certificate Modal */}
      {receiptModalInvoice && (
        <div className="fixed inset-0 z-50 bg-white/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white text-slate-800 border border-amber-200 w-full max-w-sm rounded-2xl p-5 shadow-2xl font-mono text-xs space-y-3">
            <div className="flex items-center justify-between border-b border-dashed border-slate-300 pb-2">
              <span className="font-bold text-slate-500">80mm THERMAL INVOICE</span>
              <button onClick={() => setReceiptModalInvoice(null)} className="text-slate-500 hover:text-slate-800">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-center space-y-0.5">
              <h3 className="text-base font-black tracking-wider">CAPITAL WATCH</h3>
              <p>No. 164, 2nd Cross Street, Pettah, Colombo</p>
              <p>Tel: 077 155 6949 (Rasheed)</p>
              <p className="font-bold pt-1 text-amber-800">{receiptModalInvoice.mode} TAX INVOICE</p>
            </div>

            <div className="border-y border-dashed border-slate-300 py-2 space-y-0.5 text-[11px]">
              <p>Invoice No: {receiptModalInvoice.invoiceNo}</p>
              <p>Date: {receiptModalInvoice.date}</p>
              <p>Terminal: {receiptModalInvoice.counter}</p>
              <p>Customer: {receiptModalInvoice.partyName}</p>
            </div>

            <div className="space-y-1.5">
              {receiptModalInvoice.items.map((it, idx) => (
                <div key={idx} className="flex justify-between">
                  <div>
                    <p className="font-bold">{it.name}</p>
                    <p className="text-[11px] text-slate-600">
                      {it.qty} × {it.unitPrice.toLocaleString()}
                      {it.discount > 0 ? ` (-${it.discount})` : ''}
                    </p>
                  </div>
                  <span className="font-bold">
                    {(it.qty * it.unitPrice - it.discount).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-dashed border-slate-300 pt-2 space-y-1">
              {receiptModalInvoice.cartDiscount > 0 && (
                <div className="flex justify-between">
                  <span>Bill Discount:</span>
                  <span>-{receiptModalInvoice.cartDiscount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-black">
                <span>NET TOTAL (LKR):</span>
                <span>{receiptModalInvoice.grandTotal.toLocaleString()}</span>
              </div>
              <p className="text-[11px]">Payment Method: {receiptModalInvoice.paymentMethod}</p>
            </div>

            <div className="bg-amber-50 p-2.5 rounded-lg text-[10px] text-center border border-amber-200">
              <p className="font-bold text-amber-900">OFFICIAL WATCH WARRANTY CERTIFICATE</p>
              <p className="text-slate-700 mt-0.5">
                Covers movement &amp; battery defects from date of purchase at Capital Watch Pettah.
              </p>
            </div>

            <button
              onClick={() => {
                setReceiptModalInvoice(null);
                showToast('Sent to 80mm Thermal Receipt Printer');
              }}
              className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-sans font-bold text-xs flex items-center justify-center gap-2"
            >
              <Printer className="w-4 h-4" /> Print Receipt Now
            </button>
          </div>
        </div>
      )}

      {/* 2. Watch-Strap Thermal Barcode Label Modal */}
      {barcodeModalWatch && (
        <div className="fixed inset-0 z-50 bg-white/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white border border-amber-200 w-full max-w-xs rounded-2xl p-5 text-center space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-amber-700">WATCH-STRAP BARCODE TAG</span>
              <button onClick={() => setBarcodeModalWatch(null)}>
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-300 text-slate-800 rounded-xl p-3.5 font-mono text-xs">
              <p className="font-black text-[11px]">CAPITAL WATCH • PETTAH</p>
              <p className="text-[10px] truncate text-slate-600">
                {barcodeModalWatch.brand} {barcodeModalWatch.model}
              </p>
              <div className="my-2.5 h-10 flex items-stretch justify-center gap-[2px]">
                {barcodeModalWatch.barcode.split('').map((digit, idx) => (
                  <div
                    key={idx}
                    className="bg-slate-800"
                    style={{ width: Number(digit) % 2 === 0 ? '3px' : '1.5px' }}
                  />
                ))}
                <div className="bg-slate-800 w-[2px]" />
                <div className="bg-slate-800 w-[4px]" />
                <div className="bg-slate-800 w-[1.5px]" />
              </div>
              <p className="font-bold tracking-widest text-[11px]">{barcodeModalWatch.barcode}</p>
              <div className="flex justify-between text-[10px] font-bold mt-1.5 border-t border-slate-300 pt-1.5">
                <span>{barcodeModalWatch.sku}</span>
                <span>LKR {barcodeModalWatch.retailPrice.toLocaleString()}</span>
              </div>
            </div>

            <button
              onClick={() => {
                setBarcodeModalWatch(null);
                showToast(`Printed thermal barcode sticker for ${barcodeModalWatch.sku}`);
              }}
              className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center justify-center gap-2"
            >
              <Printer className="w-4 h-4" /> Print Thermal Label
            </button>
          </div>
        </div>
      )}

      {/* 3. Add New Watch SKU Modal */}
      {addWatchModal && (
        <div className="fixed inset-0 z-50 bg-white/75 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleAddWatch}
            className="bg-white border border-amber-200 w-full max-w-md rounded-2xl p-5 space-y-3 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-sm font-bold text-slate-900">Add New Watch SKU</h3>
              <button type="button" onClick={() => setAddWatchModal(false)}>
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-600 font-semibold block mb-1">Brand *</label>
                <input
                  required
                  placeholder="e.g. Casio"
                  value={newWatch.brand}
                  onChange={(e) => setNewWatch({ ...newWatch, brand: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
              <div>
                <label className="text-slate-600 font-semibold block mb-1">Barcode (Auto if blank)</label>
                <input
                  placeholder="8901109"
                  value={newWatch.barcode}
                  onChange={(e) => setNewWatch({ ...newWatch, barcode: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
              <div className="col-span-2">
                <label className="text-slate-600 font-semibold block mb-1">Watch Model Name *</label>
                <input
                  required
                  placeholder="e.g. Men's Silver Chronograph"
                  value={newWatch.model}
                  onChange={(e) => setNewWatch({ ...newWatch, model: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
              <div>
                <label className="text-slate-600 font-semibold block mb-1">Wholesale Price (LKR) *</label>
                <input
                  required
                  type="number"
                  placeholder="3500"
                  value={newWatch.wholesalePrice}
                  onChange={(e) => setNewWatch({ ...newWatch, wholesalePrice: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
              <div>
                <label className="text-slate-600 font-semibold block mb-1">Retail Price (LKR) *</label>
                <input
                  required
                  type="number"
                  placeholder="7500"
                  value={newWatch.retailPrice}
                  onChange={(e) => setNewWatch({ ...newWatch, retailPrice: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
              <div>
                <label className="text-slate-600 font-semibold block mb-1">Opening Stock *</label>
                <input
                  required
                  type="number"
                  placeholder="25"
                  value={newWatch.stock}
                  onChange={(e) => setNewWatch({ ...newWatch, stock: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
                />
              </div>
              <div>
                <label className="text-slate-600 font-semibold block mb-1">Category</label>
                <select
                  value={newWatch.category}
                  onChange={(e) => setNewWatch({ ...newWatch, category: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
                >
                  <option value="MEN">MEN</option>
                  <option value="WOMEN">WOMEN</option>
                  <option value="SMART">SMART</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold"
            >
              Save Watch &amp; Generate Barcode
            </button>
          </form>
        </div>
      )}

      {/* 4. Ledger Settlement Modal */}
      {settlementModal && (
        <div className="fixed inset-0 z-50 bg-white/75 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleRecordSettlement}
            className="bg-white border border-amber-200 w-full max-w-sm rounded-2xl p-5 space-y-4 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {settlementModal.type === 'DEBTOR' ? 'Receive Dealer Payment' : 'Pay Watch Supplier'}
              </h3>
              <button type="button" onClick={() => setSettlementModal(null)}>
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <p className="font-bold text-slate-900">{settlementModal.party.name}</p>
              <p className="text-slate-600 mt-0.5">
                Current Balance:{' '}
                <span className="text-amber-700 font-extrabold">
                  {formatLKR(settlementModal.party.balance)}
                </span>
              </p>
            </div>
            <div>
              <label className="text-slate-600 font-semibold block mb-1">Settlement Amount (LKR)</label>
              <input
                required
                type="number"
                min={1}
                max={settlementModal.party.balance}
                value={settlementAmount}
                onChange={(e) => setSettlementAmount(e.target.value)}
                placeholder="Enter amount..."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2.5 text-slate-900 font-bold"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
            >
              Confirm Settlement
            </button>
          </form>
        </div>
      )}
    </div>
  );
}