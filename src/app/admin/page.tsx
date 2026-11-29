'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  LayoutDashboard,
  UtensilsCrossed,
  ChefHat,
  QrCode,
  TrendingUp,
  Settings,
  Bell,
  Volume2,
  VolumeX,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Printer,
  CreditCard,
  DollarSign,
  Users,
  Search,
  ExternalLink,
  Download,
  AlertTriangle,
  Clock,
  Sparkles,
  ShoppingBag,
  RefreshCw,
  Lock,
  Unlock,
  Receipt,
  Wifi,
  FileSpreadsheet,
  Database as DbIcon,
  KeyRound,
  Copy,
  ShieldAlert,
  Wallet,
  CheckCircle2,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import {
  MenuItem,
  Order,
  OrderStatus,
  RestaurantSettings,
  StaffMember,
  TableInfo,
  DishCategory,
  UpiAccount,
} from '@/lib/types';

// Audio chime synthesizer via Web Audio API (100% offline, zero audio assets needed)
function playChime() {
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now); // D5
    gain1.gain.setValueAtTime(0.25, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.7);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, now + 0.12); // A5
    gain2.gain.setValueAtTime(0.3, now + 0.12);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.12);
    osc2.stop(now + 1.1);
  } catch (err) {
    console.error('Audio synthesizer error:', err);
  }
}

type TabType = 'tables' | 'kot' | 'menu' | 'qrcodes' | 'analytics' | 'settings';

export default function AdminPage() {
  // Authentication PIN Gate (Default 1234, verified against SQLite)
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [isVerifyingPin, setIsVerifyingPin] = useState(false);

  // Active Tab
  const [activeTab, setActiveTab] = useState<TabType>('tables');

  // Master Data
  const [tables, setTables] = useState<TableInfo[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [settings, setSettings] = useState<RestaurantSettings>({
    name: 'Hotel Annpurna',
    upiId: 'hotelannpurna@upi',
    gstPercentage: 5,
    address: 'Connaught Place, New Delhi',
  });
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [upiAccounts, setUpiAccounts] = useState<UpiAccount[]>([]);

  // Network Info & LAN IP
  const [networkInfo, setNetworkInfo] = useState<{
    ip: string;
    port: number;
    baseUrl: string;
    allInterfaces: { name: string; address: string }[];
  }>({
    ip: 'localhost',
    port: 3000,
    baseUrl: 'http://localhost:3000',
    allInterfaces: [],
  });
  const [customBaseUrl, setCustomBaseUrl] = useState<string>('');
  const [copiedUrlToast, setCopiedUrlToast] = useState(false);

  // Sound & Live Settings
  const [isSoundMuted, setIsSoundMuted] = useState(false);
  const prevOrderCountRef = useRef<number>(0);

  // Selected Table for Detail / Bill Slide-over
  const [selectedTableForBill, setSelectedTableForBill] = useState<number | null>(null);
  const [billDiscountPercent, setBillDiscountPercent] = useState<number>(0);
  const [isGeneratingBill, setIsGeneratingBill] = useState(false);
  const [billModalData, setBillModalData] = useState<any>(null);

  // KOT Filter
  const [kotFilter, setKotFilter] = useState<'active' | 'served' | 'paid'>('active');

  // Menu Management State
  const [menuSearch, setMenuSearch] = useState('');
  const [showAddDishModal, setShowAddDishModal] = useState(false);
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [editPriceValue, setEditPriceValue] = useState<string>('');

  // New Dish Form
  const [newDish, setNewDish] = useState({
    name: '',
    category: 'Starters' as DishCategory,
    price: '',
    isVeg: true,
    description: '',
    isBestseller: false,
    inStock: true,
  });

  // Settings & Staff form
  const [settingsForm, setSettingsForm] = useState<RestaurantSettings>(settings);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [settingsSavedToast, setSettingsSavedToast] = useState(false);
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [newStaffForm, setNewStaffForm] = useState({
    name: '',
    role: 'Waiter' as 'Manager' | 'Chef' | 'Waiter',
    phone: '',
    isOnDuty: true,
  });

  // PIN Change Form
  const [showPinChangeModal, setShowPinChangeModal] = useState(false);
  const [pinChangeForm, setPinChangeForm] = useState({ currentPin: '', newPin: '', confirmPin: '' });
  const [pinChangeError, setPinChangeError] = useState<string | null>(null);
  const [pinChangeSuccess, setPinChangeSuccess] = useState(false);

  // Multi-UPI Account Management Form
  const [showAddUpiModal, setShowAddUpiModal] = useState(false);
  const [newUpiForm, setNewUpiForm] = useState({
    label: '',
    vpa: '',
    dailyLimit: 100000,
    isDefault: false,
  });

  // Action status message
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const showNotice = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 3500);
  };

  // Printing & Backups
  const [activePrintKot, setActivePrintKot] = useState<Order | null>(null);
  const [rollingBackups, setRollingBackups] = useState<{ filename: string; sizeBytes: number; createdAt: string }[]>([]);
  const [isCreatingSnapshot, setIsCreatingSnapshot] = useState(false);

  const handlePrintKot = (order: Order) => {
    setActivePrintKot(order);
    setTimeout(() => {
      window.print();
    }, 120);
  };

  const fetchRollingBackups = async () => {
    try {
      const res = await fetch('/api/backup?action=list');
      if (res.ok) {
        const json = await res.json();
        if (json.success) setRollingBackups(json.data);
      }
    } catch (err) {
      console.error('Failed to fetch rolling backups:', err);
    }
  };

  const handleCreateSnapshot = async () => {
    setIsCreatingSnapshot(true);
    try {
      const res = await fetch('/api/backup', { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        showNotice(json.message);
        if (json.data?.backups) setRollingBackups(json.data.backups);
      } else {
        showNotice('❌ Failed to create database snapshot');
      }
    } catch {
      showNotice('❌ Network error creating snapshot');
    } finally {
      setIsCreatingSnapshot(false);
    }
  };

  // Check Local PIN auth
  useEffect(() => {
    const savedAuth = sessionStorage.getItem('admin_authenticated');
    if (savedAuth === 'true') {
      setIsAuthenticated(true);
    }
  }, []);

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsVerifyingPin(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify_pin', pin: pinInput }),
      });
      const data = await res.json();
      if (data.success) {
        setIsAuthenticated(true);
        sessionStorage.setItem('admin_authenticated', 'true');
        setPinError(false);
      } else {
        setPinError(true);
      }
    } catch {
      if (pinInput === '1234') {
        setIsAuthenticated(true);
        sessionStorage.setItem('admin_authenticated', 'true');
        setPinError(false);
      } else {
        setPinError(true);
      }
    } finally {
      setIsVerifyingPin(false);
    }
  };

  // Fetch LAN Network Info
  const fetchNetworkInfo = async () => {
    try {
      const res = await fetch('/api/network-info');
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setNetworkInfo(json.data);
          if (!customBaseUrl) {
            setCustomBaseUrl(json.data.baseUrl);
          }
        }
      }
    } catch (err) {
      console.error('Failed to fetch network info:', err);
    }
  };

  // Data Fetching Function
  const fetchAllData = async (isInitial = false) => {
    try {
      const [tablesRes, ordersRes, menuRes, settingsRes, upiRes] = await Promise.all([
        fetch('/api/tables'),
        fetch('/api/orders'),
        fetch('/api/menu'),
        fetch('/api/settings'),
        fetch('/api/upi-accounts'),
      ]);

      if (tablesRes.ok) {
        const json = await tablesRes.json();
        if (json.success) setTables(json.data);
      }
      if (ordersRes.ok) {
        const json = await ordersRes.json();
        if (json.success) {
          const newOrders = json.data as Order[];
          if (!isInitial && !isSoundMuted && newOrders.length > prevOrderCountRef.current) {
            const hasNewPending = newOrders.some(
              (o) => o.status === 'pending' && new Date(o.createdAt).getTime() > Date.now() - 10000
            );
            if (hasNewPending) {
              playChime();
            }
          }
          prevOrderCountRef.current = newOrders.length;
          setOrders(newOrders);
        }
      }
      if (menuRes.ok) {
        const json = await menuRes.json();
        if (json.success) setMenu(json.data);
      }
      if (settingsRes.ok) {
        const json = await settingsRes.json();
        if (json.success) {
          setSettings(json.data.settings);
          setStaff(json.data.staff);
          if (isInitial) setSettingsForm(json.data.settings);
        }
      }
      if (upiRes.ok) {
        const json = await upiRes.json();
        if (json.success) setUpiAccounts(json.data);
      }
    } catch (err) {
      console.error('Error fetching admin data:', err);
    }
  };

  useEffect(() => {
    fetchAllData(true);
    fetchNetworkInfo();
    fetchRollingBackups();
  }, []);

  // Server-Sent Events (SSE) for Real-Time Offline Sync
  useEffect(() => {
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource('/api/events');

      eventSource.addEventListener('pos_event', (e: MessageEvent) => {
        try {
          const payload = JSON.parse(e.data);
          if (payload.type === 'order_created' || payload.type === 'utr_submitted') {
            if (!isSoundMuted) playChime();
          }
          fetchAllData(false);
        } catch (err) {
          console.error('Error parsing SSE event:', err);
        }
      });

      eventSource.onerror = () => {
        // Fallback polling keeps everything active
      };
    } catch (err) {
      console.error('SSE initialization error:', err);
    }

    const interval = setInterval(() => {
      fetchAllData(false);
    }, 1500);

    return () => {
      if (eventSource) eventSource.close();
      clearInterval(interval);
    };
  }, [isSoundMuted]);

  // Handle Waiter Alert Dismissal
  const handleDismissWaiter = async (tableNumber: number, e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      const res = await fetch(`/api/tables/${tableNumber}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'dismiss_waiter' }),
      });
      if (res.ok) {
        setTables((prev) =>
          prev.map((t) => (t.tableNumber === tableNumber ? { ...t, waiterCalled: false } : t))
        );
      }
    } catch (err) {
      console.error('Failed to dismiss waiter:', err);
    }
  };

  // Open Bill Modal for Table
  const handleOpenBillModal = async (tableNumber: number, discount = 0) => {
    setSelectedTableForBill(tableNumber);
    setBillDiscountPercent(discount);
    setIsGeneratingBill(true);
    try {
      const res = await fetch(`/api/tables/${tableNumber}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'generate_bill', discountPercentage: discount }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setBillModalData(json.data);
        }
      }
    } catch (err) {
      console.error('Failed to generate bill:', err);
    } finally {
      setIsGeneratingBill(false);
    }
  };

  // Mark Table Paid and Free Table
  const handleMarkPaidAndFree = async (tableNumber: number) => {
    try {
      const res = await fetch(`/api/tables/${tableNumber}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'pay_and_free' }),
      });
      if (res.ok) {
        setBillModalData(null);
        setSelectedTableForBill(null);
        showNotice(`Table #${tableNumber} marked Paid and freed!`);
        await fetchAllData(false);
      }
    } catch (err) {
      console.error('Failed to mark table paid:', err);
    }
  };

  // UTR Review: Approve UTR
  const handleApproveUtr = async (tableNumber: number) => {
    try {
      const res = await fetch(`/api/pay/${tableNumber}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'approve' }),
      });
      if (res.ok) {
        showNotice(`UTR Approved for Table #${tableNumber}! Customer receipt confirmed.`);
        await fetchAllData(false);
      }
    } catch (err) {
      console.error('Failed to approve UTR:', err);
    }
  };

  // UTR Review: Reject UTR
  const handleRejectUtr = async (tableNumber: number) => {
    const reason = prompt('Enter rejection reason for customer (e.g. UTR not found on statement):', 'UTR reference not found on bank counter');
    if (!reason) return;
    try {
      const res = await fetch(`/api/pay/${tableNumber}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reject', reason }),
      });
      if (res.ok) {
        showNotice(`UTR Rejected for Table #${tableNumber}. Customer requested to re-submit.`);
        await fetchAllData(false);
      }
    } catch (err) {
      console.error('Failed to reject UTR:', err);
    }
  };

  // Multi-UPI: Create Account
  const handleCreateUpiAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUpiForm.label || !newUpiForm.vpa) return;
    try {
      const res = await fetch('/api/upi-accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUpiForm),
      });
      if (res.ok) {
        const json = await res.json();
        setUpiAccounts((prev) => [...prev, json.data]);
        setShowAddUpiModal(false);
        setNewUpiForm({ label: '', vpa: '', dailyLimit: 100000, isDefault: false });
        showNotice('New UPI Account added successfully!');
        await fetchAllData(false);
      }
    } catch (err) {
      console.error('Error adding UPI account:', err);
    }
  };

  // Multi-UPI: Set Default
  const handleSetDefaultUpi = async (id: string) => {
    try {
      const res = await fetch(`/api/upi-accounts/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'set_default' }),
      });
      if (res.ok) {
        showNotice('Default UPI account updated!');
        await fetchAllData(false);
      }
    } catch (err) {
      console.error('Error setting default UPI:', err);
    }
  };

  // Multi-UPI: Toggle Active
  const handleToggleUpiActive = async (account: UpiAccount) => {
    try {
      const res = await fetch(`/api/upi-accounts/${account.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !account.isActive }),
      });
      if (res.ok) {
        await fetchAllData(false);
      }
    } catch (err) {
      console.error('Error toggling UPI active:', err);
    }
  };

  // Multi-UPI: Delete Account
  const handleDeleteUpiAccount = async (id: string) => {
    if (!confirm('Are you sure you want to delete this UPI account?')) return;
    try {
      const res = await fetch(`/api/upi-accounts/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setUpiAccounts((prev) => prev.filter((a) => a.id !== id));
      }
    } catch (err) {
      console.error('Error deleting UPI account:', err);
    }
  };

  // Progress KOT Status (1-click)
  const handleUpdateOrderStatus = async (orderId: string, nextStatus: OrderStatus) => {
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
        );
        await fetchAllData(false);
      }
    } catch (err) {
      console.error('Failed to update order status:', err);
    }
  };

  // Toggle Dish Stock
  const handleToggleStock = async (dishId: string) => {
    try {
      const res = await fetch(`/api/menu/${dishId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle_stock' }),
      });
      if (res.ok) {
        const json = await res.json();
        setMenu((prev) => prev.map((m) => (m.id === dishId ? json.data : m)));
      }
    } catch (err) {
      console.error('Failed to toggle stock:', err);
    }
  };

  // Inline Price Edit
  const handleSavePrice = async (dishId: string) => {
    const num = parseFloat(editPriceValue);
    if (isNaN(num) || num < 0) return;
    try {
      const res = await fetch(`/api/menu/${dishId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ price: num }),
      });
      if (res.ok) {
        const json = await res.json();
        setMenu((prev) => prev.map((m) => (m.id === dishId ? json.data : m)));
        setEditingPriceId(null);
      }
    } catch (err) {
      console.error('Failed to save price:', err);
    }
  };

  // Delete Dish
  const handleDeleteDish = async (dishId: string) => {
    if (!confirm('Are you sure you want to delete this dish?')) return;
    try {
      const res = await fetch(`/api/menu/${dishId}`, { method: 'DELETE' });
      if (res.ok) {
        setMenu((prev) => prev.filter((m) => m.id !== dishId));
      }
    } catch (err) {
      console.error('Failed to delete dish:', err);
    }
  };

  // Create New Dish
  const handleCreateDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDish.name || !newDish.price) return;
    try {
      const res = await fetch('/api/menu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newDish),
      });
      if (res.ok) {
        const json = await res.json();
        setMenu((prev) => [...prev, json.data]);
        setShowAddDishModal(false);
        setNewDish({
          name: '',
          category: 'Starters',
          price: '',
          isVeg: true,
          description: '',
          isBestseller: false,
          inStock: true,
        });
      }
    } catch (err) {
      console.error('Failed to create dish:', err);
    }
  };

  // Save Settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSettings(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settingsForm),
      });
      if (res.ok) {
        const json = await res.json();
        setSettings(json.data);
        setSettingsSavedToast(true);
        setTimeout(() => setSettingsSavedToast(false), 3000);
      }
    } catch (err) {
      console.error('Failed to save settings:', err);
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Change Admin PIN
  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinChangeError(null);
    if (pinChangeForm.newPin !== pinChangeForm.confirmPin) {
      setPinChangeError('New PINs do not match');
      return;
    }
    if (pinChangeForm.newPin.length !== 4) {
      setPinChangeError('New PIN must be exactly 4 digits');
      return;
    }

    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_pin',
          currentPin: pinChangeForm.currentPin,
          newPin: pinChangeForm.newPin,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setPinChangeSuccess(true);
        setTimeout(() => {
          setPinChangeSuccess(false);
          setShowPinChangeModal(false);
          setPinChangeForm({ currentPin: '', newPin: '', confirmPin: '' });
        }, 2000);
      } else {
        setPinChangeError(data.error || 'Failed to update PIN');
      }
    } catch {
      setPinChangeError('Server error updating PIN');
    }
  };

  // Toggle Staff Duty
  const handleToggleStaffDuty = async (staffId: string) => {
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle_duty', id: staffId }),
      });
      if (res.ok) {
        const json = await res.json();
        setStaff((prev) => prev.map((s) => (s.id === staffId ? json.data : s)));
      }
    } catch (err) {
      console.error('Failed to toggle staff duty:', err);
    }
  };

  // Add Staff Member
  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffForm.name) return;
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add_staff', ...newStaffForm }),
      });
      if (res.ok) {
        const json = await res.json();
        setStaff((prev) => [...prev, json.data]);
        setShowAddStaffModal(false);
        setNewStaffForm({
          name: '',
          role: 'Waiter',
          phone: '',
          isOnDuty: true,
        });
      }
    } catch (err) {
      console.error('Failed to add staff:', err);
    }
  };

  // Download Standee PNG
  const downloadStandeePNG = (tableNumber: number) => {
    const canvas = document.getElementById(`standee-qr-${tableNumber}`) as HTMLCanvasElement;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `Hotel-Annpurna-Table-${tableNumber}-QR.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  // Analytics Computations
  const analyticsData = useMemo(() => {
    const totalOrders = orders.length;
    const paidOrders = orders.filter((o) => o.status === 'paid');
    const totalRevenue = paidOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const aov = paidOrders.length > 0 ? Math.round(totalRevenue / paidOrders.length) : 0;
    const activeTablesCount = tables.filter((t) => t.status !== 'available').length;

    const dishSalesMap = new Map<string, { name: string; quantity: number; revenue: number; isVeg: boolean }>();
    orders.forEach((o) => {
      o.items.forEach((item) => {
        const exist = dishSalesMap.get(item.name);
        if (exist) {
          exist.quantity += item.quantity;
          exist.revenue += item.price * item.quantity;
        } else {
          dishSalesMap.set(item.name, {
            name: item.name,
            quantity: item.quantity,
            revenue: item.price * item.quantity,
            isVeg: item.isVeg,
          });
        }
      });
    });

    const topSelling = Array.from(dishSalesMap.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

    const statusBreakdown = {
      pending: orders.filter((o) => o.status === 'pending').length,
      preparing: orders.filter((o) => o.status === 'preparing').length,
      served: orders.filter((o) => o.status === 'served').length,
      paid: paidOrders.length,
    };

    return { totalRevenue, totalOrders, aov, activeTablesCount, topSelling, statusBreakdown };
  }, [orders, tables]);

  // Filtered KOT Orders
  const filteredKotOrders = useMemo(() => {
    if (kotFilter === 'active') {
      return orders.filter((o) => o.status === 'pending' || o.status === 'preparing');
    }
    if (kotFilter === 'served') {
      return orders.filter((o) => o.status === 'served');
    }
    return orders.filter((o) => o.status === 'paid');
  }, [orders, kotFilter]);

  // Tables requiring UTR Review
  const pendingUtrReviews = useMemo(() => {
    return tables.filter((t) => t.paymentStatus === 'under_review' && t.activeUtr);
  }, [tables]);

  // Filtered Menu Items in Menu Tab
  const filteredMenuAdmin = useMemo(() => {
    if (!menuSearch.trim()) return menu;
    const q = menuSearch.toLowerCase();
    return menu.filter(
      (m) => m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q)
    );
  }, [menu, menuSearch]);

  // Quick Stats for Top Bar
  const pendingOrdersCount = orders.filter((o) => o.status === 'pending').length;
  const activeWaiterCalls = tables.filter((t) => t.waiterCalled).length;
  const activeBillRequests = tables.filter((t) => t.billRequested).length;

  const effectiveBaseUrl = (customBaseUrl || networkInfo.baseUrl || 'http://localhost:3000').replace(/\/$/, '');

  // PIN Gate Screen
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-slate-800 border border-slate-700 rounded-3xl p-8 shadow-2xl text-center">
          <div className="w-16 h-16 rounded-2xl bg-orange-500/20 text-orange-400 flex items-center justify-center mx-auto mb-4 border border-orange-500/30">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black text-white">POS Terminal Locked</h2>
          <p className="text-xs text-slate-400 mt-1 mb-6">
            Enter 4-Digit Security PIN to access Hotel Annpurna POS
          </p>

          <form onSubmit={handlePinSubmit} className="space-y-4">
            <input
              type="password"
              maxLength={4}
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                setPinError(false);
              }}
              placeholder="••••"
              autoFocus
              className="w-full text-center tracking-[1em] text-2xl font-black py-3 bg-slate-900 border border-slate-700 rounded-2xl text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
            />

            {pinError && (
              <p className="text-xs font-bold text-rose-400 flex items-center justify-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" /> Incorrect PIN. (Default: 1234)
              </p>
            )}

            <button
              type="submit"
              disabled={isVerifyingPin}
              className="w-full py-3 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-extrabold text-sm rounded-2xl shadow-pop active:scale-95 transition-all disabled:opacity-50"
            >
              {isVerifyingPin ? 'Verifying...' : 'Unlock Dashboard'}
            </button>

            <p className="text-[11px] text-slate-500">
              Default Factory PIN: <span className="font-mono text-orange-400 font-bold">1234</span>
            </p>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans">
      {/* Toast Notice */}
      {actionNotice && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 text-white text-xs font-bold py-2.5 px-4 rounded-xl shadow-2xl border border-slate-700 flex items-center gap-2 animate-in fade-in slide-in-from-top-3">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* TOP HEADER BAR */}
      <header className="bg-slate-900 text-white px-6 py-3 border-b border-slate-800 flex items-center justify-between sticky top-0 z-40 shadow-md">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-orange-500 to-amber-500 flex items-center justify-center shadow-md">
              <UtensilsCrossed className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-black text-base tracking-tight text-white">{settings.name}</h1>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-400 font-extrabold px-2 py-0.5 rounded-full border border-emerald-500/30 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  LAN POS (SQLite)
                </span>
              </div>
              <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                <Wifi className="w-3 h-3 text-orange-400" />
                <span>LAN IP: {networkInfo.ip}:{networkInfo.port}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Real-time Indicator Pills & Sound Toggle */}
        <div className="flex items-center gap-3">
          {/* UTR Review Notification Badge */}
          {pendingUtrReviews.length > 0 && (
            <div className="flex items-center gap-1.5 bg-amber-500/20 text-amber-300 border border-amber-500/40 px-3 py-1 rounded-xl text-xs font-bold animate-pulse">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
              <span>{pendingUtrReviews.length} UTR Review{pendingUtrReviews.length > 1 ? 's' : ''}</span>
            </div>
          )}

          {activeWaiterCalls > 0 && (
            <div className="flex items-center gap-1.5 bg-rose-500/20 text-rose-300 border border-rose-500/40 px-3 py-1 rounded-xl text-xs font-bold animate-pulse">
              <Bell className="w-3.5 h-3.5 text-rose-400" />
              <span>{activeWaiterCalls} Waiter Alert{activeWaiterCalls > 1 ? 's' : ''}</span>
            </div>
          )}

          {activeBillRequests > 0 && (
            <div className="flex items-center gap-1.5 bg-purple-500/20 text-purple-300 border border-purple-500/40 px-3 py-1 rounded-xl text-xs font-bold animate-pulse">
              <CreditCard className="w-3.5 h-3.5 text-purple-400" />
              <span>{activeBillRequests} Bill Req</span>
            </div>
          )}

          <div className="hidden sm:flex items-center gap-1.5 bg-slate-800 border border-slate-700 px-3 py-1 rounded-xl text-xs font-bold">
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span>{pendingOrdersCount} Queued</span>
          </div>

          <button
            onClick={() => {
              setIsSoundMuted(!isSoundMuted);
              if (isSoundMuted) playChime();
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
              isSoundMuted
                ? 'bg-slate-800 text-slate-400 border-slate-700'
                : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
            }`}
            title={isSoundMuted ? 'Sound alerts are muted' : 'Sound alerts enabled'}
          >
            {isSoundMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
            <span className="hidden md:inline">{isSoundMuted ? 'Muted' : 'Chime On'}</span>
          </button>

          <button
            onClick={() => {
              sessionStorage.removeItem('admin_authenticated');
              setIsAuthenticated(false);
            }}
            className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white border border-slate-700"
            title="Lock POS Terminal"
          >
            <Lock className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* MAIN CONTAINER: SIDEBAR + CONTENT */}
      <div className="flex-1 flex overflow-hidden">
        {/* LEFT SIDEBAR NAVIGATION */}
        <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between shrink-0">
          <nav className="p-3 space-y-1">
            <button
              onClick={() => setActiveTab('tables')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'tables'
                  ? 'bg-orange-600 text-white shadow-md'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <LayoutDashboard className="w-4 h-4" />
                <span>Tables (10-Grid)</span>
              </div>
              {pendingUtrReviews.length > 0 ? (
                <span className="bg-amber-400 text-slate-900 font-black px-1.5 py-0.5 rounded-full text-[10px] animate-pulse">
                  UTR
                </span>
              ) : activeWaiterCalls > 0 ? (
                <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping"></span>
              ) : null}
            </button>

            <button
              onClick={() => setActiveTab('kot')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'kot'
                  ? 'bg-orange-600 text-white shadow-md'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <ChefHat className="w-4 h-4" />
                <span>Live Orders (KOT)</span>
              </div>
              {pendingOrdersCount > 0 && (
                <span className="bg-amber-500 text-slate-900 font-black px-1.5 py-0.5 rounded-full text-[10px]">
                  {pendingOrdersCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('menu')}
              className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'menu'
                  ? 'bg-orange-600 text-white shadow-md'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <UtensilsCrossed className="w-4 h-4" />
              <span>Menu Management</span>
            </button>

            <button
              onClick={() => setActiveTab('qrcodes')}
              className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'qrcodes'
                  ? 'bg-orange-600 text-white shadow-md'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <QrCode className="w-4 h-4" />
              <span>Table Standee QRs</span>
            </button>

            <button
              onClick={() => setActiveTab('analytics')}
              className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'analytics'
                  ? 'bg-orange-600 text-white shadow-md'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              <span>Analytics & KPIs</span>
            </button>

            <button
              onClick={() => setActiveTab('settings')}
              className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'settings'
                  ? 'bg-orange-600 text-white shadow-md'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>Operations & UPI</span>
            </button>
          </nav>

          {/* Quick Offline Actions / LAN Tester */}
          <div className="p-3 border-t border-slate-800 bg-slate-950/40 space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Wi-Fi Customer Checkout
            </p>
            <div className="p-2 rounded-xl bg-slate-800/80 border border-slate-700 text-slate-300">
              <p className="text-[10px] text-slate-400 font-medium">Table 2 UPI Checkout URL:</p>
              <p className="text-xs font-mono font-bold text-orange-400 truncate mt-0.5">
                {effectiveBaseUrl}/pay/2
              </p>
            </div>
            <a
              href={`${effectiveBaseUrl}/pay/2`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between text-xs text-orange-400 hover:text-orange-300 font-bold bg-orange-500/10 border border-orange-500/20 px-3 py-2 rounded-xl"
            >
              <span>Test /pay/2 Checkout</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </aside>

        {/* RIGHT CONTENT WORKSPACE */}
        <main className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* UTR VERIFICATION QUEUE BANNER */}
          {pendingUtrReviews.length > 0 && (
            <div className="bg-gradient-to-r from-amber-500 to-orange-600 text-white p-4 rounded-3xl shadow-lg border border-amber-400 space-y-3 animate-in fade-in duration-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-amber-200 animate-bounce" />
                  <h3 className="font-black text-sm">
                    {pendingUtrReviews.length} Customer Payment{pendingUtrReviews.length > 1 ? 's' : ''} Awaiting UTR Verification
                  </h3>
                </div>
                <span className="text-[10px] bg-white text-orange-700 font-black px-2.5 py-0.5 rounded-full uppercase">
                  Action Required
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                {pendingUtrReviews.map((tbl) => (
                  <div
                    key={tbl.tableNumber}
                    className="bg-white text-slate-900 rounded-2xl p-3 shadow-md border border-amber-200 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-black bg-orange-100 text-orange-800 px-2 py-0.5 rounded-md">
                          TABLE #{tbl.tableNumber}
                        </span>
                        <span className="text-sm font-black text-slate-900">₹{tbl.currentBill}</span>
                      </div>

                      <div className="bg-slate-50 p-2 rounded-xl border border-slate-200 mt-2">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">12-Digit UTR:</span>
                        <p className="font-mono font-black text-sm text-slate-900 tracking-wider">
                          {tbl.activeUtr}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 mt-3 pt-2 border-t border-slate-100">
                      <button
                        onClick={() => handleRejectUtr(tbl.tableNumber)}
                        className="py-1.5 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl border border-rose-200 transition-all"
                      >
                        Reject
                      </button>
                      <button
                        onClick={() => handleApproveUtr(tbl.tableNumber)}
                        className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve & Mark Paid</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 1: TABLES GRID */}
          {activeTab === 'tables' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-black text-slate-900">Floor Plan & Table Grid</h2>
                  <p className="text-xs text-slate-500">
                    Live overview of 10 tables • Tap any occupied table to view running orders & generate UPI bill
                  </p>
                </div>

                {/* Legend */}
                <div className="flex items-center gap-3 text-xs font-bold flex-wrap">
                  <span className="flex items-center gap-1.5 text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Available
                  </span>
                  <span className="flex items-center gap-1.5 text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
                    <span className="w-2 h-2 rounded-full bg-blue-500"></span> Occupied
                  </span>
                  <span className="flex items-center gap-1.5 text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-300">
                    <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span> UTR Submitted
                  </span>
                  <span className="flex items-center gap-1.5 text-purple-700 bg-purple-50 px-2.5 py-1 rounded-lg border border-purple-200">
                    <span className="w-2 h-2 rounded-full bg-purple-500"></span> Bill Requested
                  </span>
                  <span className="flex items-center gap-1.5 text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
                    <span className="w-2 h-2 rounded-full bg-rose-500"></span> Waiter Alert
                  </span>
                </div>
              </div>

              {/* 10-Table Grid */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {tables.map((table) => {
                  // Count all unpaid orders (pending, preparing, served)
                  const tableOrders = orders.filter(
                    (o) =>
                      o.tableNumber === table.tableNumber &&
                      (o.status === 'pending' || o.status === 'preparing' || o.status === 'served') &&
                      o.paymentStatus !== 'paid'
                  );
                  const isBillReq = table.billRequested || table.status === 'bill_requested';
                  const isWaiterAlert = table.waiterCalled;
                  const isUtrReview = table.paymentStatus === 'under_review' && Boolean(table.activeUtr);
                  const hasActiveOrdersOrBill =
                    tableOrders.length > 0 ||
                    table.status === 'occupied' ||
                    isBillReq ||
                    isUtrReview ||
                    (table.currentBill || 0) > 0;
                  const isOccupied = hasActiveOrdersOrBill;
                  const activeTicketCount =
                    tableOrders.length > 0
                      ? tableOrders.length
                      : ((table.currentBill || 0) > 0 || isBillReq ? 1 : 0);

                  let cardBorder = 'border-slate-200 hover:border-orange-300';
                  let headerBg = 'bg-slate-50 text-slate-700';

                  if (isUtrReview) {
                    cardBorder = 'border-amber-400 ring-2 ring-amber-400/50 bg-amber-50/20';
                    headerBg = 'bg-amber-500 text-slate-900 font-black animate-pulse';
                  } else if (isWaiterAlert) {
                    cardBorder = 'border-rose-400 ring-2 ring-rose-400/30';
                    headerBg = 'bg-rose-500 text-white';
                  } else if (isBillReq) {
                    cardBorder = 'border-purple-400 ring-2 ring-purple-400/30 animate-pulse';
                    headerBg = 'bg-purple-600 text-white';
                  } else if (isOccupied) {
                    cardBorder = 'border-blue-300 shadow-md';
                    headerBg = 'bg-blue-600 text-white';
                  }

                  return (
                    <div
                      key={table.tableNumber}
                      onClick={() => {
                        if (hasActiveOrdersOrBill) {
                          handleOpenBillModal(table.tableNumber, 0);
                        }
                      }}
                      className={`bg-white rounded-2xl border p-4 transition-all duration-200 flex flex-col justify-between cursor-pointer shadow-card ${cardBorder}`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className={`text-xs font-black px-2.5 py-1 rounded-xl ${headerBg}`}>
                            TABLE {table.tableNumber}
                          </span>

                          {isWaiterAlert && (
                            <button
                              onClick={(e) => handleDismissWaiter(table.tableNumber, e)}
                              className="text-[10px] bg-rose-100 hover:bg-rose-200 text-rose-800 font-extrabold px-2 py-0.5 rounded-lg border border-rose-300"
                              title="Dismiss waiter call"
                            >
                              Dismiss Alert
                            </button>
                          )}
                        </div>

                        <div className="space-y-1">
                          <p className="text-xs font-bold text-slate-500">
                            Status:{' '}
                            <span className="font-black text-slate-800">
                              {isUtrReview
                                ? 'UTR Submitted'
                                : isWaiterAlert
                                ? 'Waiter Called'
                                : isBillReq
                                ? 'Bill Requested'
                                : isOccupied
                                ? 'Occupied'
                                : 'Available'}
                            </span>
                          </p>

                          {isUtrReview && (
                            <div className="p-1.5 bg-amber-100 rounded-lg text-[10px] font-mono font-bold text-amber-900 truncate">
                              UTR: {table.activeUtr}
                            </div>
                          )}

                          {hasActiveOrdersOrBill ? (
                            <div>
                              <p className="text-lg font-black text-slate-900">
                                ₹{table.currentBill || 0}
                              </p>
                              <p className="text-[11px] text-slate-500 font-semibold">
                                {activeTicketCount} active ticket{activeTicketCount !== 1 ? 's' : ''}
                              </p>
                            </div>
                          ) : (
                            <p className="text-xs text-slate-400 italic py-2">Vacant & Ready</p>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-1.5">
                        {isUtrReview ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleApproveUtr(table.tableNumber);
                            }}
                            className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Verify UTR</span>
                          </button>
                        ) : hasActiveOrdersOrBill ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenBillModal(table.tableNumber, 0);
                            }}
                            className={`w-full py-1.5 text-white font-extrabold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-1 ${
                              isBillReq ? 'bg-purple-600 hover:bg-purple-700' : 'bg-orange-600 hover:bg-orange-700'
                            }`}
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            <span>Bill & UPI</span>
                          </button>
                        ) : (
                          <a
                            href={`${effectiveBaseUrl}/menu?table=${table.tableNumber}`}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="w-full py-1.5 text-center text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all"
                          >
                            View Menu
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: LIVE ORDERS (KOT) */}
          {activeTab === 'kot' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-black text-slate-900">Kitchen Order Tickets (KOT)</h2>
                  <p className="text-xs text-slate-500">
                    Real-time chef queue synced via local SSE • Audio chime alert plays on incoming tickets
                  </p>
                </div>

                <div className="flex items-center gap-2 bg-white p-1 rounded-2xl border border-slate-200 shadow-sm">
                  <button
                    onClick={() => setKotFilter('active')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                      kotFilter === 'active'
                        ? 'bg-orange-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Active Kitchen ({orders.filter((o) => o.status === 'pending' || o.status === 'preparing').length})
                  </button>
                  <button
                    onClick={() => setKotFilter('served')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                      kotFilter === 'served'
                        ? 'bg-orange-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Served ({orders.filter((o) => o.status === 'served').length})
                  </button>
                  <button
                    onClick={() => setKotFilter('paid')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all ${
                      kotFilter === 'paid'
                        ? 'bg-orange-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Paid / History ({orders.filter((o) => o.status === 'paid').length})
                  </button>
                </div>
              </div>

              {filteredKotOrders.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-slate-200">
                  <ChefHat className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                  <h3 className="font-extrabold text-slate-800 text-base">No orders in this view</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Customer orders placed via Wi-Fi QR menu appear instantly here.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredKotOrders.map((order) => {
                    const timeAgo = Math.max(
                      0,
                      Math.floor((Date.now() - new Date(order.createdAt).getTime()) / 60000)
                    );

                    return (
                      <div
                        key={order.id}
                        className={`bg-white rounded-2xl border p-4 shadow-card flex flex-col justify-between ${
                          order.status === 'pending'
                            ? 'border-amber-400 ring-2 ring-amber-400/20'
                            : order.status === 'preparing'
                            ? 'border-blue-400'
                            : 'border-slate-200'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-black text-sm text-slate-900">
                                  #{order.id}
                                </span>
                                <span className="bg-orange-100 text-orange-800 font-extrabold text-[10px] px-2 py-0.5 rounded-md">
                                  TABLE {order.tableNumber}
                                </span>
                              </div>
                              <span className="text-[11px] text-slate-500 font-semibold flex items-center gap-1 mt-0.5">
                                <Clock className="w-3 h-3" />
                                {timeAgo === 0 ? 'Just now' : `${timeAgo}m ago`}
                              </span>
                            </div>

                            <span
                              className={`text-[10px] font-black uppercase px-2 py-1 rounded-lg ${
                                order.status === 'pending'
                                  ? 'bg-amber-100 text-amber-800 border border-amber-300 animate-pulse'
                                  : order.status === 'preparing'
                                  ? 'bg-blue-100 text-blue-800 border border-blue-300'
                                  : order.status === 'served'
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {order.status}
                            </span>
                          </div>

                          {order.cookingInstructions && (
                            <div className="mt-2.5 bg-amber-50/70 border border-amber-200/60 rounded-xl p-2 text-xs text-amber-900">
                              <span className="font-bold flex items-center gap-1 text-[11px]">
                                <ChefHat className="w-3 h-3 text-amber-600" /> Special Note:
                              </span>
                              <p className="mt-0.5 italic">{order.cookingInstructions}</p>
                            </div>
                          )}

                          <div className="mt-3 space-y-2">
                            {order.items.map((item, idx) => (
                              <div key={idx} className="flex items-center justify-between text-xs">
                                <div className="flex items-center gap-2">
                                  {item.isVeg ? (
                                    <span className="w-3 h-3 rounded border border-emerald-600 flex items-center justify-center p-0.5">
                                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                                    </span>
                                  ) : (
                                    <span className="w-3 h-3 rounded border border-rose-600 flex items-center justify-center p-0.5">
                                      <span className="w-0 h-0 border-l-[3px] border-l-transparent border-r-[3px] border-r-transparent border-b-[5px] border-b-rose-600"></span>
                                    </span>
                                  )}
                                  <span className="font-bold text-slate-900">{item.name}</span>
                                </div>
                                <span className="font-black text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md text-xs">
                                  x{item.quantity}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                          <button
                            onClick={() => handlePrintKot(order)}
                            className="px-2.5 py-1.5 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold transition-all flex items-center gap-1 active:scale-95"
                            title="Print Kitchen Order Ticket (KOT)"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Print KOT</span>
                          </button>

                          {order.status === 'pending' && (
                            <button
                              onClick={() => handleUpdateOrderStatus(order.id, 'preparing')}
                              className="flex-1 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl shadow-sm transition-all"
                            >
                              Accept & Prepare 🔥
                            </button>
                          )}
                          {order.status === 'preparing' && (
                            <button
                              onClick={() => handleUpdateOrderStatus(order.id, 'served')}
                              className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-sm transition-all"
                            >
                              Mark Served ✨
                            </button>
                          )}
                          {order.status === 'served' && (
                            <button
                              onClick={() => handleOpenBillModal(order.tableNumber)}
                              className="flex-1 py-1.5 bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-xs rounded-xl shadow-sm transition-all"
                            >
                              Generate Bill 🧾
                            </button>
                          )}
                          {order.status === 'paid' && (
                            <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" /> Settled
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: MENU MANAGEMENT */}
          {activeTab === 'menu' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-black text-slate-900">Menu & Pricing Management</h2>
                  <p className="text-xs text-slate-500">
                    Instant In-Stock / Out-of-Stock toggles, live price editing, and new dish creation
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="relative w-64">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search dishes..."
                      value={menuSearch}
                      onChange={(e) => setMenuSearch(e.target.value)}
                      className="w-full bg-white border border-slate-200 text-xs rounded-xl pl-9 pr-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-500"
                    />
                  </div>

                  <button
                    onClick={() => setShowAddDishModal(true)}
                    className="py-2 px-3.5 bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-xs rounded-xl shadow-pop flex items-center gap-1.5 transition-all"
                  >
                    <Plus className="w-4 h-4" /> Add New Dish
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold uppercase tracking-wider text-[11px]">
                      <tr>
                        <th className="py-3 px-4">Dish</th>
                        <th className="py-3 px-4">Category</th>
                        <th className="py-3 px-4">Type</th>
                        <th className="py-3 px-4">Price (₹)</th>
                        <th className="py-3 px-4">Stock Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredMenuAdmin.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                                {item.imageUrl ? (
                                  <img
                                    src={item.imageUrl}
                                    alt={item.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-slate-300">
                                    <UtensilsCrossed className="w-4 h-4" />
                                  </div>
                                )}
                              </div>
                              <div>
                                <p className="font-extrabold text-slate-900">{item.name}</p>
                                <p className="text-[11px] text-slate-500 line-clamp-1">
                                  {item.description}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-700">{item.category}</td>
                          <td className="py-3 px-4">
                            {item.isVeg ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span> Veg
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span> Non-Veg
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            {editingPriceId === item.id ? (
                              <div className="flex items-center gap-1">
                                <input
                                  type="number"
                                  value={editPriceValue}
                                  onChange={(e) => setEditPriceValue(e.target.value)}
                                  className="w-16 bg-white border border-orange-500 rounded px-1.5 py-0.5 text-xs font-black text-slate-900"
                                  autoFocus
                                />
                                <button
                                  onClick={() => handleSavePrice(item.id)}
                                  className="p-1 rounded bg-emerald-600 text-white"
                                >
                                  <Check className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={() => setEditingPriceId(null)}
                                  className="p-1 rounded bg-slate-300 text-slate-700"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                <span className="font-black text-slate-900">₹{item.price}</span>
                                <button
                                  onClick={() => {
                                    setEditingPriceId(item.id);
                                    setEditPriceValue(String(item.price));
                                  }}
                                  className="text-slate-400 hover:text-slate-600"
                                  title="Edit price"
                                >
                                  <Edit2 className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <button
                              onClick={() => handleToggleStock(item.id)}
                              className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all border ${
                                item.inStock
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                                  : 'bg-rose-50 text-rose-800 border-rose-300 hover:bg-rose-100'
                              }`}
                            >
                              {item.inStock ? '● In Stock' : '○ Out of Stock'}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => handleDeleteDish(item.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                              title="Delete Dish"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: QR GENERATOR (TABLE STANDEES WITH AUTO LAN IP) */}
          {activeTab === 'qrcodes' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-black text-slate-900">Table Standee QR Generator</h2>
                  <p className="text-xs text-slate-500">
                    High-resolution printable acrylic standee cards mapped to your Wi-Fi LAN IP
                  </p>
                </div>

                <button
                  onClick={() => window.print()}
                  className="py-2 px-3.5 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs rounded-xl shadow-sm flex items-center gap-1.5 transition-all"
                >
                  <Printer className="w-4 h-4" /> Print All Standees
                </button>
              </div>

              {/* LAN IP BANNER & CUSTOM URL CONFIGURATION */}
              <div className="bg-gradient-to-r from-orange-500 via-amber-500 to-amber-600 text-white p-5 rounded-3xl shadow-lg space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                      <Wifi className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-black text-sm">Offline Wi-Fi Network Detected</h3>
                      <p className="text-xs text-white/90">
                        Active LAN Address: <code className="font-mono bg-black/20 px-2 py-0.5 rounded font-black">{networkInfo.ip}:{networkInfo.port}</code>
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(`${effectiveBaseUrl}/menu?table=1`);
                      setCopiedUrlToast(true);
                      setTimeout(() => setCopiedUrlToast(false), 2500);
                    }}
                    className="text-xs font-black bg-white text-orange-700 px-3 py-1.5 rounded-xl shadow-sm hover:bg-orange-50 active:scale-95 flex items-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copiedUrlToast ? 'Copied Table 1 URL!' : 'Copy Mobile Link'}
                  </button>
                </div>

                <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-3 flex flex-col sm:flex-row items-center gap-3">
                  <span className="text-xs font-bold whitespace-nowrap text-white/90">
                    Server IP / Base URL for Standees:
                  </span>
                  <input
                    type="text"
                    value={customBaseUrl}
                    onChange={(e) => setCustomBaseUrl(e.target.value)}
                    placeholder="http://192.168.1.100:3000"
                    className="flex-1 w-full bg-white text-slate-900 text-xs font-mono font-bold px-3 py-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-300 shadow-inner"
                  />
                  <button
                    onClick={() => setCustomBaseUrl(networkInfo.baseUrl)}
                    className="text-xs font-bold bg-white/20 hover:bg-white/30 text-white px-3 py-2 rounded-xl transition-all whitespace-nowrap"
                  >
                    Reset to Detected LAN IP
                  </button>
                </div>
              </div>

              {/* Grid of Standee Cards */}
              <div id="printable-standees" className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((tbl) => {
                  const targetUrl = `${effectiveBaseUrl}/menu?table=${tbl}`;

                  return (
                    <div
                      key={tbl}
                      className="bg-white rounded-3xl border border-slate-200 shadow-elevated p-6 flex flex-col items-center text-center relative overflow-hidden"
                    >
                      <div className="w-full pb-3 border-b border-orange-100 mb-4">
                        <span className="text-[10px] font-black uppercase tracking-widest text-orange-600">
                          {settings.name}
                        </span>
                        <h3 className="text-2xl font-black text-slate-900 tracking-tight">
                          TABLE {tbl}
                        </h3>
                      </div>

                      <div className="p-3 bg-white border-2 border-orange-500/20 rounded-2xl shadow-inner mb-4">
                        <QRCodeCanvas
                          id={`standee-qr-${tbl}`}
                          value={targetUrl}
                          size={160}
                          level="H"
                          includeMargin={false}
                        />
                      </div>

                      <p className="text-xs font-black text-slate-800">Scan to View Menu & Order</p>
                      <p className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[200px]" title={targetUrl}>
                        {targetUrl}
                      </p>

                      <div className="w-full mt-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 no-print">
                        <button
                          onClick={() => downloadStandeePNG(tbl)}
                          className="flex-1 py-1.5 bg-orange-50 hover:bg-orange-100 text-orange-700 font-bold text-xs rounded-xl border border-orange-200 transition-all flex items-center justify-center gap-1"
                        >
                          <Download className="w-3.5 h-3.5" /> PNG
                        </button>
                        <a
                          href={targetUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl"
                          title="Open Menu URL"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 5: ANALYTICS */}
          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-black text-slate-900">Live Restaurant Performance</h2>
                <p className="text-xs text-slate-500">
                  Dynamic KPIs calculated in real time from all table orders stored in SQLite
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider">Today's Revenue</span>
                    <DollarSign className="w-5 h-5 text-emerald-500" />
                  </div>
                  <p className="text-2xl font-black text-slate-900">₹{analyticsData.totalRevenue}</p>
                  <p className="text-[11px] text-emerald-600 font-semibold mt-1">From settled orders</p>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider">Total Orders</span>
                    <ShoppingBag className="w-5 h-5 text-orange-500" />
                  </div>
                  <p className="text-2xl font-black text-slate-900">{analyticsData.totalOrders}</p>
                  <p className="text-[11px] text-slate-500 font-semibold mt-1">Active + Completed</p>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider">Avg Order Value</span>
                    <TrendingUp className="w-5 h-5 text-blue-500" />
                  </div>
                  <p className="text-2xl font-black text-slate-900">₹{analyticsData.aov}</p>
                  <p className="text-[11px] text-slate-500 font-semibold mt-1">Per dining check</p>
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider">Active Tables</span>
                    <Users className="w-5 h-5 text-purple-500" />
                  </div>
                  <p className="text-2xl font-black text-slate-900">
                    {analyticsData.activeTablesCount} / 10
                  </p>
                  <p className="text-[11px] text-slate-500 font-semibold mt-1">
                    {Math.round((analyticsData.activeTablesCount / 10) * 100)}% floor occupancy
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card">
                  <h3 className="text-sm font-black text-slate-900 mb-3 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-500" /> Top Selling Dishes Leaderboard
                  </h3>
                  {analyticsData.topSelling.length === 0 ? (
                    <p className="text-xs text-slate-400 py-6 text-center">No dishes sold yet</p>
                  ) : (
                    <div className="space-y-3">
                      {analyticsData.topSelling.map((dish, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-b-0">
                          <div className="flex items-center gap-2.5">
                            <span className="w-5 h-5 rounded-full bg-orange-100 text-orange-800 font-black text-[11px] flex items-center justify-center">
                              #{idx + 1}
                            </span>
                            <span className="font-bold text-slate-900">{dish.name}</span>
                          </div>
                          <div className="text-right">
                            <p className="font-black text-slate-900">{dish.quantity} sold</p>
                            <p className="text-[10px] text-slate-400">₹{dish.revenue}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-card">
                  <h3 className="text-sm font-black text-slate-900 mb-4">Live Order Pipeline Breakdown</h3>
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between text-xs font-bold mb-1">
                        <span className="text-amber-700">Queued in Kitchen</span>
                        <span>{analyticsData.statusBreakdown.pending} tickets</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-500 rounded-full"
                          style={{
                            width: `${(analyticsData.statusBreakdown.pending / Math.max(1, analyticsData.totalOrders)) * 100}%`,
                          }}
                        ></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-bold mb-1">
                        <span className="text-blue-700">Cooking Now</span>
                        <span>{analyticsData.statusBreakdown.preparing} tickets</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-500 rounded-full"
                          style={{
                            width: `${(analyticsData.statusBreakdown.preparing / Math.max(1, analyticsData.totalOrders)) * 100}%`,
                          }}
                        ></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-bold mb-1">
                        <span className="text-emerald-700">Served at Tables</span>
                        <span>{analyticsData.statusBreakdown.served} tickets</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full"
                          style={{
                            width: `${(analyticsData.statusBreakdown.served / Math.max(1, analyticsData.totalOrders)) * 100}%`,
                          }}
                        ></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-bold mb-1">
                        <span className="text-slate-700">Paid & Settled</span>
                        <span>{analyticsData.statusBreakdown.paid} tickets</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-slate-700 rounded-full"
                          style={{
                            width: `${(analyticsData.statusBreakdown.paid / Math.max(1, analyticsData.totalOrders)) * 100}%`,
                          }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: OPERATIONS, MULTI-UPI, OFFLINE BACKUP & STAFF */}
          {activeTab === 'settings' && (
            <div className="space-y-6 max-w-4xl">
              <div>
                <h2 className="text-xl font-black text-slate-900">Restaurant Operations & Payment Setup</h2>
                <p className="text-xs text-slate-500">
                  Manage multiple UPI accounts, offline SQLite backup, sales export, and staff duty
                </p>
              </div>

              {/* MULTI-UPI ACCOUNTS MANAGEMENT CARD */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-card space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                      <Wallet className="w-4 h-4 text-orange-600" /> Multi-UPI Accounts & Rotation
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Configure multiple UPI VPAs for counter or backup. Customers receive the active default VPA on checkout.
                    </p>
                  </div>

                  <button
                    onClick={() => setShowAddUpiModal(true)}
                    className="py-1.5 px-3 bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-xs rounded-xl shadow-pop flex items-center gap-1.5 transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add New UPI ID</span>
                  </button>
                </div>

                <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                  {upiAccounts.map((account) => (
                    <div key={account.id} className="p-3.5 flex items-center justify-between hover:bg-slate-50/70 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-orange-50 border border-orange-200 text-orange-600 flex items-center justify-center">
                          <Wallet className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-xs text-slate-900">{account.label}</span>
                            {account.isDefault && (
                              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-black px-2 py-0.5 rounded-full border border-emerald-300">
                                Primary Default
                              </span>
                            )}
                            {!account.isActive && (
                              <span className="text-[10px] bg-slate-100 text-slate-500 font-bold px-2 py-0.5 rounded-full">
                                Inactive
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-mono font-bold text-orange-600 mt-0.5">{account.vpa}</p>
                          {account.dailyLimit > 0 && (
                            <p className="text-[10px] text-slate-400">Daily Limit: ₹{account.dailyLimit.toLocaleString('en-IN')}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {!account.isDefault && account.isActive && (
                          <button
                            onClick={() => handleSetDefaultUpi(account.id)}
                            className="text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-xl transition-all"
                          >
                            Set Default
                          </button>
                        )}

                        <button
                          onClick={() => handleToggleUpiActive(account)}
                          className={`text-xs font-bold px-2.5 py-1 rounded-xl border transition-all ${
                            account.isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                              : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                          }`}
                        >
                          {account.isActive ? 'Active' : 'Disabled'}
                        </button>

                        <button
                          onClick={() => handleDeleteUpiAccount(account.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Delete account"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* OFFLINE DATA EXPORT & ROLLING SQLITE BACKUP CARD */}
              <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-3xl p-6 shadow-xl border border-slate-700 space-y-5">
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider text-orange-400">
                      100% Offline Local Persistence
                    </span>
                    <h3 className="text-lg font-black text-white mt-0.5">
                      Daily Data Backup & Rolling SQLite Snapshots
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 max-w-xl">
                      Save complete snapshots of your orders, menu, and revenue. Backups are stored in <code className="text-orange-300 font-mono">data/backups/</code> on your laptop with zero cloud dependency.
                    </p>
                  </div>

                  <div className="flex items-center flex-wrap gap-3">
                    <button
                      onClick={handleCreateSnapshot}
                      disabled={isCreatingSnapshot}
                      className="py-2.5 px-4 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center gap-2 active:scale-95"
                    >
                      <DbIcon className="w-4 h-4" />
                      <span>{isCreatingSnapshot ? 'Backing up...' : 'Snapshot to data/backups/'}</span>
                    </button>

                    <a
                      href="/api/backup"
                      download
                      className="py-2.5 px-4 bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-xs rounded-xl shadow-pop transition-all flex items-center gap-2 active:scale-95"
                    >
                      <Download className="w-4 h-4" />
                      <span>Export JSON</span>
                    </a>

                    <a
                      href="/api/reports/sales"
                      download
                      className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center gap-2 active:scale-95"
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      <span>Export Sales (CSV)</span>
                    </a>
                  </div>
                </div>

                {/* Rolling Backups List */}
                <div className="bg-black/30 rounded-2xl p-4 border border-white/10">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-orange-400" /> Rolling SQLite Snapshots in <code className="text-xs font-mono text-orange-300">data/backups/</code>:
                    </span>
                    <button
                      onClick={fetchRollingBackups}
                      className="text-[11px] text-orange-400 hover:text-orange-300 font-bold"
                    >
                      Refresh List
                    </button>
                  </div>

                  {rollingBackups.length === 0 ? (
                    <p className="text-xs text-slate-500 italic">No previous snapshots found yet. Click 'Snapshot' to create one now.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                      {rollingBackups.slice(0, 5).map((bk, i) => (
                        <div key={i} className="flex items-center justify-between text-xs py-1 px-2.5 rounded-lg bg-white/5 border border-white/5">
                          <span className="font-mono text-slate-300 truncate max-w-[280px]">{bk.filename}</span>
                          <div className="flex items-center gap-3 text-[11px] text-slate-400">
                            <span>{(bk.sizeBytes / 1024).toFixed(1)} KB</span>
                            <span>{new Date(bk.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Settings Form */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-card">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <Settings className="w-4 h-4 text-orange-600" /> Restaurant Profile & Security
                  </h3>

                  <button
                    type="button"
                    onClick={() => setShowPinChangeModal(true)}
                    className="py-1.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs rounded-xl flex items-center gap-1.5 transition-all"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-orange-600" />
                    <span>Change 4-Digit PIN</span>
                  </button>
                </div>

                <form onSubmit={handleSaveSettings} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Restaurant Display Name
                      </label>
                      <input
                        type="text"
                        value={settingsForm.name}
                        onChange={(e) => setSettingsForm({ ...settingsForm, name: e.target.value })}
                        className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Default Counter UPI ID (Fallback)
                      </label>
                      <input
                        type="text"
                        value={settingsForm.upiId}
                        onChange={(e) => setSettingsForm({ ...settingsForm, upiId: e.target.value })}
                        placeholder="e.g. hotelannpurna@upi"
                        className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        GST Tax Percentage (%)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="28"
                        value={settingsForm.gstPercentage}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, gstPercentage: Number(e.target.value) })
                        }
                        className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Address / Location
                      </label>
                      <input
                        type="text"
                        value={settingsForm.address}
                        onChange={(e) =>
                          setSettingsForm({ ...settingsForm, address: e.target.value })
                        }
                        className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500"
                        required
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    {settingsSavedToast ? (
                      <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                        <Check className="w-4 h-4" /> Changes saved to local SQLite database!
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-400">
                        Changes immediately update customer menu, standees, and UPI receipts
                      </span>
                    )}

                    <button
                      type="submit"
                      disabled={isSavingSettings}
                      className="py-2.5 px-5 bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-xs rounded-xl shadow-pop transition-all disabled:opacity-50"
                    >
                      {isSavingSettings ? 'Saving...' : 'Save Configuration'}
                    </button>
                  </div>
                </form>
              </div>

              {/* Staff Roster */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-card">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                      <Users className="w-4 h-4 text-orange-600" /> Staff Roster & Duty Status
                    </h3>
                    <p className="text-[11px] text-slate-500">Toggle duty status or add team members</p>
                  </div>

                  <button
                    onClick={() => setShowAddStaffModal(true)}
                    className="py-1.5 px-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Staff
                  </button>
                </div>

                <div className="divide-y divide-slate-100">
                  {staff.map((member) => (
                    <div key={member.id} className="py-3 flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-extrabold text-slate-900">{member.name}</p>
                          <span className="text-[10px] bg-slate-100 text-slate-600 font-bold px-1.5 py-0.5 rounded">
                            {member.role}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">{member.phone}</p>
                      </div>

                      <button
                        onClick={() => handleToggleStaffDuty(member.id)}
                        className={`px-3 py-1 rounded-full text-xs font-bold transition-all border ${
                          member.isOnDuty
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        {member.isOnDuty ? '● On Duty' : '○ Off Duty'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* BILLING & DYNAMIC UPI QR MODAL */}
      {selectedTableForBill && billModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b pb-3 mb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-orange-600">
                  Dining Bill & UPI Settlement
                </span>
                <h3 className="text-lg font-black text-slate-900">
                  Table #{billModalData.tableNumber} Checkout
                </h3>
              </div>
              <button
                onClick={() => {
                  setSelectedTableForBill(null);
                  setBillModalData(null);
                }}
                className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200 text-xs space-y-2">
                <p className="font-extrabold text-slate-700 text-[11px] uppercase tracking-wider">
                  Itemized Order Summary
                </p>
                <div className="divide-y divide-slate-200/60">
                  {billModalData.itemsAggregated.map((item: any, idx: number) => (
                    <div key={idx} className="py-1.5 flex justify-between items-center">
                      <div>
                        <span className="font-bold text-slate-900">{item.name}</span>
                        <span className="text-slate-500 font-semibold ml-2">x{item.quantity}</span>
                      </div>
                      <span className="font-black text-slate-900">₹{item.amount}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 font-bold">Subtotal:</span>
                  <span className="font-black text-slate-900">₹{billModalData.subtotal}</span>
                </div>

                <div className="flex items-center justify-between py-1 border-y border-dashed border-slate-200">
                  <span className="text-slate-600 font-bold flex items-center gap-1">
                    Special Discount (%):
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={billDiscountPercent}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setBillDiscountPercent(val);
                        handleOpenBillModal(selectedTableForBill, val);
                      }}
                      className="w-14 text-center bg-slate-50 border border-slate-300 rounded px-1.5 py-0.5 font-black text-slate-900"
                    />
                    <span className="font-extrabold text-emerald-700">
                      -₹{billModalData.discountAmount}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-600 font-bold">
                    GST ({billModalData.taxPercentage}%):
                  </span>
                  <span className="font-black text-slate-900">+₹{billModalData.taxAmount}</span>
                </div>

                <div className="flex items-center justify-between text-base font-black text-slate-900 pt-2 border-t border-slate-200">
                  <span>Grand Total:</span>
                  <span className="text-xl text-orange-600">₹{billModalData.grandTotal}</span>
                </div>
              </div>

              <div className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-2xl p-4 border border-orange-200 flex flex-col items-center text-center">
                <span className="text-[11px] font-black uppercase tracking-wider text-orange-800 mb-1">
                  Instant UPI Payment QR
                </span>
                <p className="text-xs text-slate-600 mb-3">
                  Scan with GPay, PhonePe, Paytm, or BHIM to pay ₹{billModalData.grandTotal}
                </p>

                <div className="p-3 bg-white border-2 border-orange-500 rounded-2xl shadow-md mb-2">
                  <QRCodeCanvas
                    value={billModalData.upiUri}
                    size={170}
                    level="H"
                    includeMargin={false}
                  />
                </div>

                <p className="text-[10px] text-slate-500 font-mono break-all px-2">
                  Merchant: {billModalData.upiId} • Table {billModalData.tableNumber}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t mt-3 flex items-center gap-3">
              <button
                onClick={() => window.print()}
                className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all"
              >
                <Printer className="w-4 h-4" /> Print Bill
              </button>

              <button
                onClick={() => handleMarkPaidAndFree(selectedTableForBill)}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-md flex items-center justify-center gap-1.5 transition-all"
              >
                <Check className="w-4 h-4" /> Mark Paid & Free Table
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD UPI ACCOUNT MODAL */}
      {showAddUpiModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Wallet className="w-4 h-4 text-orange-600" /> Add New UPI Account
              </h3>
              <button
                onClick={() => setShowAddUpiModal(false)}
                className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateUpiAccount} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Account Label</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Counter 2 UPI or GPay Business"
                  value={newUpiForm.label}
                  onChange={(e) => setNewUpiForm({ ...newUpiForm, label: e.target.value })}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">UPI VPA Address</label>
                <input
                  type="text"
                  required
                  placeholder="merchant@okhdfcbank"
                  value={newUpiForm.vpa}
                  onChange={(e) => setNewUpiForm({ ...newUpiForm, vpa: e.target.value })}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500 font-mono font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Daily Limit (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={newUpiForm.dailyLimit}
                  onChange={(e) => setNewUpiForm({ ...newUpiForm, dailyLimit: Number(e.target.value) })}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="pt-1">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newUpiForm.isDefault}
                    onChange={(e) => setNewUpiForm({ ...newUpiForm, isDefault: e.target.checked })}
                    className="rounded text-orange-600 focus:ring-orange-500"
                  />
                  <span>Set as Default Primary UPI</span>
                </label>
              </div>

              <div className="pt-3 border-t flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddUpiModal(false)}
                  className="py-2 px-3 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 px-4 rounded-xl text-xs font-black text-white bg-orange-600 hover:bg-orange-700 shadow-pop"
                >
                  Save Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CHANGE PIN MODAL */}
      {showPinChangeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-orange-600" /> Change POS PIN
              </h3>
              <button
                onClick={() => setShowPinChangeModal(false)}
                className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleChangePin} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Current PIN</label>
                <input
                  type="password"
                  maxLength={4}
                  required
                  value={pinChangeForm.currentPin}
                  onChange={(e) => setPinChangeForm({ ...pinChangeForm, currentPin: e.target.value })}
                  placeholder="••••"
                  className="w-full text-center tracking-widest text-sm bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500 font-black"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">New 4-Digit PIN</label>
                <input
                  type="password"
                  maxLength={4}
                  required
                  value={pinChangeForm.newPin}
                  onChange={(e) => setPinChangeForm({ ...pinChangeForm, newPin: e.target.value })}
                  placeholder="••••"
                  className="w-full text-center tracking-widest text-sm bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500 font-black"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Confirm New PIN</label>
                <input
                  type="password"
                  maxLength={4}
                  required
                  value={pinChangeForm.confirmPin}
                  onChange={(e) => setPinChangeForm({ ...pinChangeForm, confirmPin: e.target.value })}
                  placeholder="••••"
                  className="w-full text-center tracking-widest text-sm bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500 font-black"
                />
              </div>

              {pinChangeError && (
                <p className="text-xs font-bold text-rose-600 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> {pinChangeError}
                </p>
              )}

              {pinChangeSuccess && (
                <p className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> PIN updated successfully!
                </p>
              )}

              <div className="pt-3 border-t flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPinChangeModal(false)}
                  className="py-2 px-3 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 px-4 rounded-xl text-xs font-black text-white bg-orange-600 hover:bg-orange-700 shadow-pop"
                >
                  Save New PIN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD NEW DISH MODAL */}
      {showAddDishModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="text-base font-black text-slate-900">Add New Menu Dish</h3>
              <button
                onClick={() => setShowAddDishModal(false)}
                className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateDish} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Dish Name</label>
                <input
                  type="text"
                  required
                  value={newDish.name}
                  onChange={(e) => setNewDish({ ...newDish, name: e.target.value })}
                  placeholder="e.g. Garlic Naan"
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={newDish.category}
                    onChange={(e) =>
                      setNewDish({ ...newDish, category: e.target.value as DishCategory })
                    }
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="Starters">Starters</option>
                    <option value="Main Course">Main Course</option>
                    <option value="Breads & Rice">Breads & Rice</option>
                    <option value="Beverages">Beverages</option>
                    <option value="Desserts">Desserts</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Price (₹)</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={newDish.price}
                    onChange={(e) => setNewDish({ ...newDish, price: e.target.value })}
                    placeholder="250"
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={newDish.description}
                  onChange={(e) => setNewDish({ ...newDish, description: e.target.value })}
                  placeholder="Appetizing description of ingredients and spices..."
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500"
                ></textarea>
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newDish.isVeg}
                    onChange={(e) => setNewDish({ ...newDish, isVeg: e.target.checked })}
                    className="rounded text-orange-600 focus:ring-orange-500"
                  />
                  <span>Vegetarian</span>
                </label>

                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newDish.isBestseller}
                    onChange={(e) => setNewDish({ ...newDish, isBestseller: e.target.checked })}
                    className="rounded text-orange-600 focus:ring-orange-500"
                  />
                  <span>Mark Bestseller</span>
                </label>
              </div>

              <div className="pt-3 border-t flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddDishModal(false)}
                  className="py-2 px-3 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 px-4 rounded-xl text-xs font-black text-white bg-orange-600 hover:bg-orange-700 shadow-pop"
                >
                  Save Dish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD STAFF MODAL */}
      {showAddStaffModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="text-base font-black text-slate-900">Add Staff Member</h3>
              <button
                onClick={() => setShowAddStaffModal(false)}
                className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddStaff} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={newStaffForm.name}
                  onChange={(e) => setNewStaffForm({ ...newStaffForm, name: e.target.value })}
                  placeholder="e.g. Ramesh Kumar"
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Role</label>
                <select
                  value={newStaffForm.role}
                  onChange={(e) =>
                    setNewStaffForm({
                      ...newStaffForm,
                      role: e.target.value as 'Manager' | 'Chef' | 'Waiter',
                    })
                  }
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value="Waiter">Waiter</option>
                  <option value="Chef">Chef</option>
                  <option value="Manager">Manager</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={newStaffForm.phone}
                  onChange={(e) => setNewStaffForm({ ...newStaffForm, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="pt-3 border-t flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddStaffModal(false)}
                  className="py-2 px-3 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 px-4 rounded-xl text-xs font-black text-white bg-orange-600 hover:bg-orange-700 shadow-pop"
                >
                  Add to Roster
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRINTABLE KITCHEN ORDER TICKET (KOT) FOR 80mm THERMAL / A4 */}
      {activePrintKot && (
        <div id="printable-kot" className="hidden">
          <div style={{ textAlign: 'center', marginBottom: '8px' }}>
            <h2 style={{ margin: '0', fontSize: '15px', fontWeight: 'bold' }}>{settings.name || 'HOTEL ANNPURNA'}</h2>
            <div style={{ borderTop: '1px solid #000', borderBottom: '1px solid #000', padding: '3px 0', margin: '4px 0' }}>
              <p style={{ margin: '0', fontSize: '12px', fontWeight: 'bold' }}>*** KITCHEN ORDER TICKET (KOT) ***</p>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginTop: '3px' }}>
              <span>KOT #{activePrintKot.id}</span>
              <span style={{ fontWeight: 'bold', fontSize: '12px' }}>TABLE #{activePrintKot.tableNumber}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px' }}>
              <span>Time: {new Date(activePrintKot.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
              <span>Dine-In</span>
            </div>
          </div>

          <div style={{ borderTop: '1px dashed #000', borderBottom: '1px dashed #000', padding: '6px 0', margin: '6px 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: 'bold', marginBottom: '4px' }}>
              <span>ITEM</span>
              <span>QTY</span>
            </div>
            {activePrintKot.items.map((item, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 'bold', margin: '4px 0' }}>
                <span>{item.name} {item.isVeg ? '(Veg)' : '(Non-Veg)'}</span>
                <span style={{ fontSize: '13px' }}>x {item.quantity}</span>
              </div>
            ))}
          </div>

          {activePrintKot.cookingInstructions && (
            <div style={{ border: '1px dashed #000', padding: '4px', margin: '6px 0', fontSize: '11px' }}>
              <strong style={{ display: 'block', fontSize: '10px' }}>COOKING INSTRUCTIONS:</strong>
              <span style={{ fontWeight: 'bold' }}>&gt;&gt; {activePrintKot.cookingInstructions} &lt;&lt;</span>
            </div>
          )}

          <div style={{ textAlign: 'center', marginTop: '8px', fontSize: '9px' }}>
            <p style={{ margin: 0 }}>--- End of Kitchen Order ---</p>
          </div>
        </div>
      )}

      {/* PRINTABLE TAX INVOICE BILL FOR 80mm THERMAL / A4 */}
      {billModalData && (
        <div id="printable-bill" className="hidden">
          <div style={{ textAlign: 'center', marginBottom: '8px' }}>
            <h2 style={{ margin: '0', fontSize: '16px', fontWeight: 'bold' }}>{billModalData.restaurantName}</h2>
            <p style={{ margin: '2px 0', fontSize: '10px' }}>{settings.address}</p>
            <div style={{ borderTop: '1px solid #000', borderBottom: '1px solid #000', padding: '3px 0', margin: '4px 0' }}>
              <p style={{ margin: '0', fontSize: '12px', fontWeight: 'bold' }}>
                TAX INVOICE • TABLE #{billModalData.tableNumber}
              </p>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px' }}>
              <span>Date: {new Date().toLocaleDateString('en-IN')}</span>
              <span>Time: {new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          </div>

          <div style={{ borderTop: '1px dashed #000', borderBottom: '1px dashed #000', padding: '5px 0', margin: '5px 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontWeight: 'bold', marginBottom: '3px' }}>
              <span>ITEM</span>
              <span>QTY</span>
              <span>AMT</span>
            </div>
            {billModalData.itemsAggregated.map((item: any, i: number) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', margin: '3px 0' }}>
                <span style={{ flex: 1, textAlign: 'left' }}>{item.name}</span>
                <span style={{ width: '30px', textAlign: 'center' }}>x{item.quantity}</span>
                <span style={{ width: '45px', textAlign: 'right' }}>₹{item.amount}</span>
              </div>
            ))}
          </div>

          <div style={{ fontSize: '11px', lineHeight: '1.4' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Subtotal:</span>
              <span>₹{billModalData.subtotal}</span>
            </div>
            {billModalData.discountAmount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Discount ({billModalData.discountPercentage}%):</span>
                <span>-₹{billModalData.discountAmount}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>GST ({billModalData.taxPercentage}%):</span>
              <span>₹{billModalData.taxAmount}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '13px', borderTop: '1px solid #000', paddingTop: '4px', marginTop: '4px' }}>
              <span>GRAND TOTAL:</span>
              <span>₹{billModalData.grandTotal}</span>
            </div>
          </div>

          <div style={{ textAlign: 'center', marginTop: '10px', borderTop: '1px dashed #000', paddingTop: '6px' }}>
            <p style={{ margin: '2px 0', fontSize: '10px' }}>Merchant UPI: {billModalData.upiId}</p>
            <p style={{ margin: '4px 0', fontSize: '11px', fontWeight: 'bold' }}>Thank You! Visit Again!</p>
          </div>
        </div>
      )}
    </div>
  );
}
