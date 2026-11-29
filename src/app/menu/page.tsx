'use client';

import React, { Suspense, useEffect, useState, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Bell,
  Receipt,
  Search,
  Plus,
  Minus,
  ShoppingBag,
  X,
  CheckCircle2,
  Clock,
  Flame,
  ChefHat,
  Utensils,
  Sparkles,
  AlertCircle,
  ChevronRight,
  Info,
} from 'lucide-react';
import { MenuItem, Order, OrderItem, RestaurantSettings, TableInfo } from '@/lib/types';
import confetti from 'canvas-confetti';

const CATEGORIES = ['All', 'Starters', 'Main Course', 'Breads & Rice', 'Beverages', 'Desserts'];

function MenuContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tableParam = searchParams.get('table');
  const tableNumber = tableParam ? parseInt(tableParam, 10) || 1 : 1;

  // Data states
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [settings, setSettings] = useState<RestaurantSettings>({
    name: 'Hotel Annpurna',
    upiId: 'hotelannpurna@upi',
    gstPercentage: 5,
    address: 'Connaught Place, New Delhi',
  });
  const [tableInfo, setTableInfo] = useState<TableInfo | null>(null);
  const [activeOrders, setActiveOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [tableNotFoundError, setTableNotFoundError] = useState<string | null>(null);
  const [isServerConnected, setIsServerConnected] = useState(true);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [vegOnly, setVegOnly] = useState(false);

  // Cart: Map from menuItemId to quantity
  const [cart, setCart] = useState<{ [itemId: string]: number }>({});
  const [cookingNotes, setCookingNotes] = useState('');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);

  // Modals & Toasts
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showRunningBill, setShowRunningBill] = useState(false);
  const [waiterCalledSuccess, setWaiterCalledSuccess] = useState(false);
  const [billRequestedSuccess, setBillRequestedSuccess] = useState(false);

  // Toast Helper
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  // Initial Data Fetch
  const fetchData = async () => {
    if (isNaN(tableNumber) || tableNumber < 1 || tableNumber > 10) {
      setTableNotFoundError(`Table #${tableParam || tableNumber} does not exist. Our restaurant has Tables 1 to 10.`);
      setIsLoading(false);
      return;
    }

    try {
      const [menuRes, settingsRes, tableRes, ordersRes] = await Promise.all([
        fetch('/api/menu'),
        fetch('/api/settings'),
        fetch(`/api/tables/${tableNumber}`),
        fetch(`/api/orders?table=${tableNumber}`),
      ]);

      setIsServerConnected(true);

      if (tableRes.status === 404) {
        setTableNotFoundError(`Table #${tableNumber} is not recognized. Please choose a valid table from 1 to 10.`);
        setIsLoading(false);
        return;
      }
      setTableNotFoundError(null);

      if (menuRes.ok) {
        const json = await menuRes.json();
        if (json.success) setMenu(json.data);
      }
      if (settingsRes.ok) {
        const json = await settingsRes.json();
        if (json.success) setSettings(json.data.settings);
      }
      if (tableRes.ok) {
        const json = await tableRes.json();
        if (json.success) {
          setTableInfo(json.data.table);
          if (json.data.table.waiterCalled) setWaiterCalledSuccess(true);
          if (json.data.table.billRequested) setBillRequestedSuccess(true);
        }
      }
      if (ordersRes.ok) {
        const json = await ordersRes.json();
        if (json.success) {
          const unpaid = (json.data as Order[]).filter((o) => o.status !== 'paid');
          setActiveOrders(unpaid);
        }
      }
    } catch (err) {
      console.error('Failed to load menu data:', err);
      setIsServerConnected(false);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [tableNumber]);

  useEffect(() => {
    const handleOnline = () => {
      setIsServerConnected(true);
      showToast('🟢 Reconnected to POS Server');
      fetchData();
    };
    const handleOffline = () => {
      setIsServerConnected(false);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Real-Time Offline Sync via Server-Sent Events (SSE) with 1.5-second polling fallback
  useEffect(() => {
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource('/api/events');
      eventSource.addEventListener('pos_event', () => {
        fetchData();
      });
    } catch {
      // ignore
    }

    const interval = setInterval(async () => {
      if (isNaN(tableNumber) || tableNumber < 1 || tableNumber > 10) return;
      try {
        const [ordersRes, tableRes] = await Promise.all([
          fetch(`/api/orders?table=${tableNumber}`),
          fetch(`/api/tables/${tableNumber}`),
        ]);

        if (ordersRes.ok && tableRes.ok) {
          setIsServerConnected(true);
          const jsonOrders = await ordersRes.json();
          if (jsonOrders.success) {
            const unpaid = (jsonOrders.data as Order[]).filter((o) => o.status !== 'paid');
            setActiveOrders(unpaid);
          }
          const jsonTable = await tableRes.json();
          if (jsonTable.success) {
            setTableInfo(jsonTable.data.table);
            setWaiterCalledSuccess(jsonTable.data.table.waiterCalled);
            setBillRequestedSuccess(jsonTable.data.table.billRequested);
          }
        }
      } catch (err) {
        setIsServerConnected(false);
      }
    }, 1500);

    return () => {
      if (eventSource) eventSource.close();
      clearInterval(interval);
    };
  }, [tableNumber]);

  // Filtered Menu Items
  const filteredMenu = useMemo(() => {
    return menu.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (vegOnly && !item.isVeg) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = item.name.toLowerCase().includes(q);
        const matchesDesc = item.description.toLowerCase().includes(q);
        if (!matchesName && !matchesDesc) return false;
      }
      return true;
    });
  }, [menu, selectedCategory, vegOnly, searchQuery]);

  // Cart operations
  const addToCart = (item: MenuItem) => {
    if (!item.inStock) return;
    setCart((prev) => ({
      ...prev,
      [item.id]: (prev[item.id] || 0) + 1,
    }));
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev) => {
      const current = prev[itemId] || 0;
      if (current <= 1) {
        const next = { ...prev };
        delete next[itemId];
        return next;
      }
      return { ...prev, [itemId]: current - 1 };
    });
  };

  const cartItemsDetailed = useMemo(() => {
    return Object.entries(cart)
      .map(([itemId, quantity]) => {
        const item = menu.find((m) => m.id === itemId);
        if (!item) return null;
        return { item, quantity, subtotal: item.price * quantity };
      })
      .filter(Boolean) as { item: MenuItem; quantity: number; subtotal: number }[];
  }, [cart, menu]);

  const cartTotalItems = useMemo(() => {
    return Object.values(cart).reduce((sum, qty) => sum + qty, 0);
  }, [cart]);

  const cartSubtotal = useMemo(() => {
    return cartItemsDetailed.reduce((sum, c) => sum + c.subtotal, 0);
  }, [cartItemsDetailed]);

  const cartGst = useMemo(() => {
    return Math.round((cartSubtotal * (settings.gstPercentage || 5)) / 100);
  }, [cartSubtotal, settings.gstPercentage]);

  const cartGrandTotal = cartSubtotal + cartGst;

  // Handle Call Waiter
  const handleCallWaiter = async () => {
    try {
      const res = await fetch(`/api/tables/${tableNumber}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'call_waiter' }),
      });
      if (res.ok) {
        setWaiterCalledSuccess(true);
        showToast('🔔 Waiter has been alerted and is on the way!');
      }
    } catch {
      showToast('⚠️ Could not connect to staff. Please try again.');
    }
  };

  // Handle Request Bill
  const handleRequestBill = async () => {
    try {
      const res = await fetch(`/api/tables/${tableNumber}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'request_bill' }),
      });
      if (res.ok) {
        setBillRequestedSuccess(true);
        showToast('🧾 Bill requested! Opening UPI Checkout...');
        setTimeout(() => {
          router.push(`/pay/${tableNumber}`);
        }, 1000);
      }
    } catch {
      showToast('⚠️ Could not request bill. Please try again.');
    }
  };

  // Handle Place Order
  const handlePlaceOrder = async () => {
    if (cartItemsDetailed.length === 0) return;
    setIsSubmittingOrder(true);

    try {
      const orderItems: OrderItem[] = cartItemsDetailed.map((c) => ({
        menuItemId: c.item.id,
        name: c.item.name,
        price: c.item.price,
        quantity: c.quantity,
        isVeg: c.item.isVeg,
      }));

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableNumber,
          items: orderItems,
          cookingInstructions: cookingNotes,
        }),
      });

      if (res.ok) {
        const json = await res.json();
        // Clear cart
        setCart({});
        setCookingNotes('');
        setIsCartOpen(false);

        // Confetti trigger
        confetti({
          particleCount: 75,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#f97316', '#eab308', '#22c55e', '#ef4444'],
        });

        showToast('🎉 Order placed successfully! Kitchen has received your ticket.');
        // Update active orders
        setActiveOrders((prev) => [json.data, ...prev]);
      } else {
        showToast('❌ Failed to place order. Please try again.');
      }
    } catch {
      showToast('❌ Connection error. Please notify restaurant staff.');
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  // Summary of running bill
  const runningBillSummary = useMemo(() => {
    let subtotal = 0;
    const itemsMap = new Map<string, { name: string; quantity: number; price: number; isVeg: boolean }>();

    activeOrders.forEach((o) => {
      o.items.forEach((item) => {
        subtotal += item.price * item.quantity;
        const exist = itemsMap.get(item.name);
        if (exist) {
          exist.quantity += item.quantity;
        } else {
          itemsMap.set(item.name, { ...item });
        }
      });
    });

    const tax = Math.round((subtotal * (settings.gstPercentage || 5)) / 100);
    return {
      items: Array.from(itemsMap.values()),
      subtotal,
      tax,
      total: subtotal + tax,
    };
  }, [activeOrders, settings.gstPercentage]);

  // Active Order Status summary
  const latestActiveOrder = activeOrders[0];

  if (tableNotFoundError) {
    return (
      <div className="max-w-md mx-auto min-h-screen bg-slate-50 text-slate-900 p-6 flex flex-col justify-center items-center text-center">
        <div className="w-16 h-16 rounded-3xl bg-amber-100 border border-amber-300 flex items-center justify-center mb-4 shadow-sm">
          <AlertCircle className="w-8 h-8 text-amber-600" />
        </div>
        <h1 className="text-xl font-black text-slate-900 mb-1">Invalid Table Number</h1>
        <p className="text-xs text-slate-500 max-w-xs mb-6">
          {tableNotFoundError}
        </p>

        <div className="w-full bg-white p-5 rounded-2xl border border-slate-200 shadow-sm mb-5 text-left">
          <p className="text-xs font-bold text-slate-700 mb-3">Please choose your table number (1 to 10):</p>
          <div className="grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
              <button
                key={num}
                onClick={() => {
                  setTableNotFoundError(null);
                  router.push(`/menu?table=${num}`);
                }}
                className="py-2.5 rounded-xl text-xs font-black bg-slate-100 hover:bg-orange-500 hover:text-white transition-all border border-slate-200 hover:border-orange-500 active:scale-95"
              >
                #{num}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={() => {
            setTableNotFoundError(null);
            router.push('/menu?table=1');
          }}
          className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs rounded-xl shadow-md transition-all"
        >
          Open Table #1 Menu
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto min-h-screen bg-slate-50 text-slate-900 pb-32 relative shadow-2xl">
      {/* OFFLINE / CONNECTION LOST WARNING BANNER */}
      {!isServerConnected && (
        <div className="bg-rose-600 text-white text-xs font-bold py-2.5 px-4 sticky top-0 z-50 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-white animate-pulse" />
            <span>Connection to POS Server lost. Reconnecting...</span>
          </div>
          <button
            onClick={() => fetchData()}
            className="bg-white/20 hover:bg-white/30 text-white text-[11px] px-2.5 py-0.5 rounded-lg font-black transition-all"
          >
            Retry
          </button>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-11/12 max-w-sm bg-slate-900/95 text-white text-sm px-4 py-3 rounded-2xl shadow-2xl backdrop-blur border border-slate-700 flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-200">
          <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
          <p className="font-medium text-slate-100 flex-1">{toastMessage}</p>
          <button onClick={() => setToastMessage(null)} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TOP BAR / RESTAURANT HEADER */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-orange-100 px-4 pt-3 pb-3 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-xs font-bold uppercase tracking-wider text-orange-600">
                Live Kitchen Active
              </span>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
              {settings.name}
            </h1>
          </div>

          {/* Table Badge */}
          <div className="flex items-center gap-1.5 bg-orange-50 border border-orange-200 text-orange-800 px-3 py-1.5 rounded-xl font-bold text-sm shadow-sm">
            <Utensils className="w-4 h-4 text-orange-600" />
            <span>Table {tableNumber}</span>
          </div>
        </div>

        {/* Action Buttons: Call Waiter & Request Bill */}
        <div className="grid grid-cols-2 gap-2 mt-2.5">
          <button
            onClick={handleCallWaiter}
            className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all active:scale-95 ${
              waiterCalledSuccess
                ? 'bg-amber-100 text-amber-900 border border-amber-300 shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
            }`}
          >
            <Bell className={`w-3.5 h-3.5 ${waiterCalledSuccess ? 'text-amber-600 animate-bounce' : 'text-slate-600'}`} />
            {waiterCalledSuccess ? 'Waiter Notified' : 'Call Waiter'}
          </button>

          <button
            onClick={handleRequestBill}
            className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all active:scale-95 ${
              billRequestedSuccess
                ? 'bg-purple-100 text-purple-900 border border-purple-300 shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200'
            }`}
          >
            <Receipt className={`w-3.5 h-3.5 ${billRequestedSuccess ? 'text-purple-600' : 'text-slate-600'}`} />
            {billRequestedSuccess ? 'Bill Requested' : 'Request Bill'}
          </button>
        </div>
      </header>

      {/* LIVE ORDER STATUS TRACKER BANNER (Post-Order) */}
      {latestActiveOrder && (
        <section className="mx-4 mt-3 p-3.5 rounded-2xl bg-gradient-to-r from-orange-500 via-amber-500 to-amber-600 text-white shadow-lg shadow-orange-500/20">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-2">
              {latestActiveOrder.status === 'pending' && (
                <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center animate-spin">
                  <Clock className="w-3.5 h-3.5 text-white" />
                </div>
              )}
              {latestActiveOrder.status === 'preparing' && (
                <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center animate-pulse">
                  <ChefHat className="w-3.5 h-3.5 text-white" />
                </div>
              )}
              {latestActiveOrder.status === 'served' && (
                <div className="w-6 h-6 rounded-full bg-emerald-400 text-slate-900 flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              )}
              <div>
                <p className="text-[11px] uppercase tracking-wider font-semibold text-white/90">
                  Active Table Order • #{latestActiveOrder.id}
                </p>
                <p className="text-sm font-black">
                  {latestActiveOrder.status === 'pending' && 'Kitchen Order Queued'}
                  {latestActiveOrder.status === 'preparing' && 'Cooking with Love 🔥'}
                  {latestActiveOrder.status === 'served' && 'Dishes Served at Table!'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setShowRunningBill(true)}
                className="text-xs font-bold bg-white text-orange-700 px-2.5 py-1.5 rounded-lg shadow-sm hover:bg-orange-50 active:scale-95"
              >
                Running Bill
              </button>
              <button
                onClick={() => router.push(`/pay/${tableNumber}`)}
                className="text-xs font-black bg-slate-900 text-white px-2.5 py-1.5 rounded-lg shadow-sm hover:bg-slate-800 active:scale-95 flex items-center gap-1"
              >
                <Receipt className="w-3 h-3 text-amber-300" />
                <span>Pay UPI</span>
              </button>
            </div>
          </div>

          <div className="text-xs text-white/90 flex items-center justify-between pt-1 border-t border-white/20">
            <span>
              {latestActiveOrder.items.reduce((sum, itm) => sum + itm.quantity, 0)} items in this ticket
            </span>
            <span className="font-bold">₹{latestActiveOrder.totalAmount}</span>
          </div>
        </section>
      )}

      {/* SEARCH & FILTERS */}
      <div className="px-4 mt-3 space-y-2.5">
        {/* Search bar */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search Butter Chicken, Naan, Paneer..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-slate-200 text-sm rounded-2xl pl-10 pr-9 py-2.5 shadow-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Veg Only Toggle & Pill Count */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => setVegOnly(!vegOnly)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all active:scale-95 ${
              vegOnly
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800 shadow-sm'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <span className="w-3.5 h-3.5 rounded border border-emerald-600 flex items-center justify-center p-0.5">
              <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
            </span>
            <span>Veg Only</span>
          </button>

          <span className="text-xs text-slate-500 font-medium">
            {filteredMenu.length} {filteredMenu.length === 1 ? 'dish' : 'dishes'} available
          </span>
        </div>
      </div>

      {/* STICKY CATEGORY PILLS */}
      <div className="sticky top-[102px] z-20 bg-slate-50/95 backdrop-blur-md py-2.5 px-4 border-b border-slate-200/60 mt-2 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-2 whitespace-nowrap">
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all active:scale-95 ${
                  isSelected
                    ? 'bg-orange-600 text-white shadow-md shadow-orange-600/30'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* DISHES LIST */}
      <main className="px-4 mt-3 space-y-3">
        {isLoading ? (
          <div className="space-y-3 py-8">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 bg-white rounded-2xl animate-pulse p-4 flex gap-4">
                <div className="w-20 h-20 bg-slate-200 rounded-xl"></div>
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                  <div className="h-3 bg-slate-200 rounded w-1/2"></div>
                  <div className="h-4 bg-slate-200 rounded w-1/4"></div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredMenu.length === 0 ? (
          <div className="text-center py-12 px-4 bg-white rounded-3xl border border-dashed border-slate-200 mt-4">
            <Utensils className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h3 className="font-bold text-slate-800 text-base">No dishes found</h3>
            <p className="text-xs text-slate-500 mt-1">
              Try clearing filters or searching for something else.
            </p>
            <button
              onClick={() => {
                setSelectedCategory('All');
                setVegOnly(false);
                setSearchQuery('');
              }}
              className="mt-3 text-xs font-bold text-orange-600 bg-orange-50 px-3 py-1.5 rounded-xl border border-orange-200"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          filteredMenu.map((dish) => {
            const countInCart = cart[dish.id] || 0;
            return (
              <div
                key={dish.id}
                className={`bg-white rounded-2xl p-3.5 border transition-all duration-200 flex gap-3 shadow-card ${
                  !dish.inStock
                    ? 'opacity-60 bg-slate-100/70 border-slate-200'
                    : 'border-slate-100 hover:border-orange-200'
                }`}
              >
                {/* Left Info */}
                <div className="flex-1 flex flex-col justify-between">
                  <div>
                    {/* Veg / Non-Veg Indicator + Bestseller */}
                    <div className="flex items-center gap-1.5 mb-1">
                      {dish.isVeg ? (
                        <span className="w-3.5 h-3.5 rounded border border-emerald-600 flex items-center justify-center p-0.5" title="Vegetarian">
                          <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                        </span>
                      ) : (
                        <span className="w-3.5 h-3.5 rounded border border-rose-600 flex items-center justify-center p-0.5" title="Non-Vegetarian">
                          <span className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-b-[7px] border-b-rose-600"></span>
                        </span>
                      )}

                      {dish.isBestseller && (
                        <span className="inline-flex items-center gap-0.5 bg-amber-50 text-amber-700 text-[10px] font-extrabold px-1.5 py-0.5 rounded-md border border-amber-200">
                          <Flame className="w-2.5 h-2.5 text-amber-500 fill-amber-500" />
                          BESTSELLER
                        </span>
                      )}
                    </div>

                    {/* Dish Name */}
                    <h3 className="font-extrabold text-sm text-slate-900 leading-snug">
                      {dish.name}
                    </h3>

                    {/* Short Description */}
                    <p className="text-xs text-slate-500 line-clamp-2 mt-0.5 leading-relaxed">
                      {dish.description}
                    </p>
                  </div>

                  {/* Price */}
                  <div className="mt-2.5 flex items-center gap-2">
                    <span className="text-base font-black text-slate-900">₹{dish.price}</span>
                    {!dish.inStock && (
                      <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                        Out of Stock
                      </span>
                    )}
                  </div>
                </div>

                {/* Right Image + Add Stepper */}
                <div className="flex flex-col items-center justify-between w-28 shrink-0">
                  <div className="relative w-24 h-20 rounded-xl overflow-hidden bg-slate-100 shadow-inner">
                    {dish.imageUrl ? (
                      <img
                        src={dish.imageUrl}
                        alt={dish.name}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-orange-50 text-orange-300">
                        <Utensils className="w-6 h-6" />
                      </div>
                    )}
                  </div>

                  {/* Add / Stepper Button */}
                  <div className="mt-2 w-full flex justify-center">
                    {!dish.inStock ? (
                      <button
                        disabled
                        className="w-20 py-1.5 text-xs font-bold text-slate-400 bg-slate-200 rounded-xl cursor-not-allowed"
                      >
                        Sold Out
                      </button>
                    ) : countInCart === 0 ? (
                      <button
                        onClick={() => addToCart(dish)}
                        className="w-20 py-1.5 bg-white border border-orange-500 text-orange-600 text-xs font-extrabold rounded-xl hover:bg-orange-500 hover:text-white transition-all shadow-sm active:scale-95 flex items-center justify-center gap-1 uppercase tracking-wide"
                      >
                        <Plus className="w-3.5 h-3.5" /> ADD
                      </button>
                    ) : (
                      <div className="w-22 flex items-center justify-between bg-orange-600 text-white rounded-xl shadow-md px-1.5 py-1 text-xs font-black">
                        <button
                          onClick={() => removeFromCart(dish.id)}
                          className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-orange-700 active:scale-90"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-1 text-xs font-extrabold">{countInCart}</span>
                        <button
                          onClick={() => addToCart(dish)}
                          className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-orange-700 active:scale-90"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </main>

      {/* STICKY BOTTOM CART FLOATING BAR */}
      {cartTotalItems > 0 && (
        <div className="fixed bottom-3 left-1/2 -translate-x-1/2 w-11/12 max-w-sm z-40 animate-in fade-in slide-in-from-bottom-5 duration-300">
          <div className="bg-slate-900 text-white rounded-2xl p-3 shadow-2xl flex items-center justify-between border border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-500 text-white flex items-center justify-center shadow-md">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400">
                  {cartTotalItems} {cartTotalItems === 1 ? 'item' : 'items'} in Cart
                </p>
                <p className="text-base font-black text-white">₹{cartSubtotal}</p>
              </div>
            </div>

            <button
              onClick={() => setIsCartOpen(true)}
              className="bg-orange-500 hover:bg-orange-600 text-white font-extrabold text-xs py-2.5 px-4 rounded-xl shadow-pop flex items-center gap-1.5 transition-all active:scale-95"
            >
              <span>View Cart & Order</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* CART DRAWER (Slide-up Bottom Sheet) */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white rounded-t-3xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden animate-in slide-in-from-bottom duration-300">
            {/* Drawer Header */}
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center font-black text-xs">
                  T{tableNumber}
                </div>
                <div>
                  <h2 className="font-extrabold text-base text-slate-900">Your Dining Order</h2>
                  <p className="text-xs text-slate-500">Table #{tableNumber} • Hotel Annpurna</p>
                </div>
              </div>
              <button
                onClick={() => setIsCartOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-200/70 text-slate-700 flex items-center justify-center hover:bg-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Cart Items List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {cartItemsDetailed.map(({ item, quantity, subtotal }) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between py-2 border-b border-slate-100 last:border-b-0"
                >
                  <div className="flex items-center gap-2.5 flex-1 pr-2">
                    {item.isVeg ? (
                      <span className="w-3.5 h-3.5 rounded border border-emerald-600 flex items-center justify-center p-0.5 shrink-0">
                        <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                      </span>
                    ) : (
                      <span className="w-3.5 h-3.5 rounded border border-rose-600 flex items-center justify-center p-0.5 shrink-0">
                        <span className="w-0 h-0 border-l-[3px] border-l-transparent border-r-[3px] border-r-transparent border-b-[6px] border-b-rose-600"></span>
                      </span>
                    )}
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 leading-tight">{item.name}</h4>
                      <p className="text-[11px] text-slate-500 font-semibold">₹{item.price} each</p>
                    </div>
                  </div>

                  {/* Stepper */}
                  <div className="flex items-center gap-2">
                    <div className="flex items-center bg-slate-100 border border-slate-200 rounded-lg text-slate-800 text-xs font-bold">
                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="px-2 py-1 hover:bg-slate-200 active:scale-95"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2 font-black text-slate-900">{quantity}</span>
                      <button
                        onClick={() => addToCart(item)}
                        className="px-2 py-1 hover:bg-slate-200 active:scale-95"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="text-xs font-extrabold text-slate-900 w-12 text-right">
                      ₹{subtotal}
                    </span>
                  </div>
                </div>
              ))}

              {/* Cooking Instructions Input */}
              <div className="pt-2">
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                  <ChefHat className="w-3.5 h-3.5 text-orange-600" />
                  Cooking Instructions (Optional)
                </label>
                <textarea
                  rows={2}
                  value={cookingNotes}
                  onChange={(e) => setCookingNotes(e.target.value)}
                  placeholder="e.g. Less spicy, crispy naan, no garlic/onion..."
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
                ></textarea>
              </div>

              {/* Bill Breakdown in Cart */}
              <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200 space-y-1.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Item Subtotal</span>
                  <span className="font-semibold text-slate-900">₹{cartSubtotal}</span>
                </div>
                <div className="flex justify-between">
                  <span>GST ({settings.gstPercentage || 5}%)</span>
                  <span className="font-semibold text-slate-900">₹{cartGst}</span>
                </div>
                <div className="flex justify-between text-sm font-black text-slate-900 pt-1.5 border-t border-slate-200">
                  <span>Estimated Total</span>
                  <span className="text-orange-600">₹{cartGrandTotal}</span>
                </div>
              </div>
            </div>

            {/* Drawer Footer Actions */}
            <div className="p-4 border-t border-slate-200 bg-white">
              <button
                disabled={isSubmittingOrder || cartItemsDetailed.length === 0}
                onClick={handlePlaceOrder}
                className="w-full py-3.5 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-extrabold text-sm rounded-2xl shadow-pop transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isSubmittingOrder ? (
                  <span>Sending Order to Kitchen...</span>
                ) : (
                  <>
                    <span>Place Order • ₹{cartGrandTotal}</span>
                    <Sparkles className="w-4 h-4 text-amber-200" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RUNNING TABLE BILL MODAL */}
      {showRunningBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-sm bg-white rounded-3xl p-5 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b pb-3 mb-3">
              <div>
                <h3 className="font-black text-base text-slate-900">Running Bill</h3>
                <p className="text-xs text-slate-500">Table #{tableNumber} Orders So Far</p>
              </div>
              <button
                onClick={() => setShowRunningBill(false)}
                className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {runningBillSummary.items.length === 0 ? (
              <div className="py-6 text-center text-slate-500 text-xs">
                No active orders placed yet.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
                  {runningBillSummary.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-800">{item.name}</span>
                        <span className="text-slate-500 font-semibold">x{item.quantity}</span>
                      </div>
                      <span className="font-extrabold text-slate-900">
                        ₹{item.price * item.quantity}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="border-t pt-2 space-y-1 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-semibold text-slate-900">₹{runningBillSummary.subtotal}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>GST ({settings.gstPercentage || 5}%)</span>
                    <span className="font-semibold text-slate-900">₹{runningBillSummary.tax}</span>
                  </div>
                  <div className="flex justify-between text-sm font-black text-slate-900 border-t pt-1.5">
                    <span>Grand Total</span>
                    <span className="text-orange-600">₹{runningBillSummary.total}</span>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    onClick={() => {
                      setShowRunningBill(false);
                      router.push(`/pay/${tableNumber}`);
                    }}
                    className="w-full py-2.5 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl text-xs font-black shadow-pop active:scale-95 flex items-center justify-center gap-1.5"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    Pay Bill via UPI & Enter UTR
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function CustomerMenuPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs font-bold text-slate-600">Loading Restaurant Menu...</p>
          </div>
        </div>
      }
    >
      <MenuContent />
    </Suspense>
  );
}
