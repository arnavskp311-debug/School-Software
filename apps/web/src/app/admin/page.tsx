'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  QrCode,
  Utensils,
  Receipt,
  Download,
  Plus,
  Power,
  RotateCw,
  LogOut,
  Flame,
  CheckCircle2,
  XCircle,
  ExternalLink,
  User,
  Building2,
  Phone,
  Mail,
  FileText,
} from 'lucide-react';
import { getClientSocket } from '@/lib/socket';
import { sound } from '@/lib/sound';

interface TableData {
  id: string;
  tableNumber: string;
  qrToken: string;
  isActive: boolean;
  targetUrl: string;
  qrDataUrl: string;
}

interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  priceInr: number;
  isVeg: boolean;
  isAvailable: boolean;
  imageUrl: string | null;
}

interface CategoryData {
  id: string;
  name: string;
  items: MenuItem[];
}

interface OrderData {
  id: string;
  table: { tableNumber: string };
  status: string;
  totalInr: number;
  createdAt: string;
  items: { quantity: number; menuItem: { name: string } }[];
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'TABLES' | 'MENU' | 'ORDERS' | 'PROFILE'>('TABLES');
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<{ name: string; role: string } | null>(null);

  // Data states
  const [tables, setTables] = useState<TableData[]>([]);
  const [categories, setCategories] = useState<CategoryData[]>([]);
  const [floorOrders, setFloorOrders] = useState<OrderData[]>([]);
  const [loading, setLoading] = useState(true);

  // New table form
  const [newTableNum, setNewTableNum] = useState('');
  const [isAddingTable, setIsAddingTable] = useState(false);

  // New dish form modal
  const [isAddingDish, setIsAddingDish] = useState(false);
  const [dishName, setDishName] = useState('');
  const [dishCategoryId, setDishCategoryId] = useState('');
  const [dishPrice, setDishPrice] = useState('');
  const [dishIsVeg, setDishIsVeg] = useState(true);
  const [dishDesc, setDishDesc] = useState('');
  const [dishImage, setDishImage] = useState('');

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

  // Check Auth
  useEffect(() => {
    const savedToken = localStorage.getItem('qr_rms_token');
    const savedUser = localStorage.getItem('qr_rms_user');

    if (!savedToken) {
      router.push('/staff/login');
      return;
    }

    setToken(savedToken);
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, [router]);

  const authHeaders = useCallback(() => {
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token || localStorage.getItem('qr_rms_token')}`,
    };
  }, [token]);

  // Fetch Tables
  const fetchTables = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/admin/tables`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (res.ok) setTables(data.tables);
    } catch (err) {
      console.error(err);
    }
  }, [API_URL, authHeaders]);

  // Fetch Menu
  const fetchMenu = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/admin/menu`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (res.ok) {
        setCategories(data.categories);
        if (data.categories.length > 0 && !dishCategoryId) {
          setDishCategoryId(data.categories[0].id);
        }
      }
    } catch (err) {
      console.error(err);
    }
  }, [API_URL, authHeaders, dishCategoryId]);

  // Fetch Orders
  const fetchOrders = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/admin/orders`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      if (res.ok) setFloorOrders(data.orders);
    } catch (err) {
      console.error(err);
    }
  }, [API_URL, authHeaders]);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    Promise.all([fetchTables(), fetchMenu(), fetchOrders()]).finally(() => setLoading(false));

    // Connect to admin room
    const socket = getClientSocket();
    socket.emit('join_room', 'room:admin');

    const handleOrderCreated = (order: OrderData) => {
      setFloorOrders((prev) => [order, ...prev]);
    };
    const handleStatusUpdated = (payload: any) => {
      setFloorOrders((prev) =>
        prev.map((o) => (o.id === payload.orderId ? { ...o, status: payload.status } : o))
      );
    };

    socket.on('order:created', handleOrderCreated);
    socket.on('order:status_updated', handleStatusUpdated);

    return () => {
      socket.off('order:created', handleOrderCreated);
      socket.off('order:status_updated', handleStatusUpdated);
    };
  }, [token, fetchTables, fetchMenu, fetchOrders]);

  // Handle Add Table
  const handleCreateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTableNum.trim()) return;

    try {
      const res = await fetch(`${API_URL}/api/admin/tables`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ tableNumber: newTableNum.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        sound.playTap();
        setNewTableNum('');
        setIsAddingTable(false);
        fetchTables();
      } else {
        alert(data.error || 'Failed to create table');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Toggle Table Active
  const handleToggleTable = async (id: string) => {
    sound.playTap();
    try {
      const res = await fetch(`${API_URL}/api/admin/tables/${id}/toggle`, {
        method: 'PATCH',
        headers: authHeaders(),
      });
      if (res.ok) fetchTables();
    } catch (err) {
      console.error(err);
    }
  };

  // 1-Tap Toggle Menu Item Stock
  const handleToggleStock = async (itemId: string) => {
    sound.playTap();
    try {
      const res = await fetch(`${API_URL}/api/admin/menu-items/${itemId}/stock`, {
        method: 'PATCH',
        headers: authHeaders(),
      });
      if (res.ok) {
        setCategories((prev) =>
          prev.map((cat) => ({
            ...cat,
            items: cat.items.map((it) =>
              it.id === itemId ? { ...it, isAvailable: !it.isAvailable } : it
            ),
          }))
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Create new dish
  const handleCreateDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dishName || !dishPrice || !dishCategoryId) return;

    try {
      const res = await fetch(`${API_URL}/api/admin/menu-items`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          name: dishName,
          categoryId: dishCategoryId,
          priceInr: parseFloat(dishPrice),
          isVeg: dishIsVeg,
          description: dishDesc,
          imageUrl: dishImage || null,
        }),
      });
      if (res.ok) {
        sound.playTap();
        setIsAddingDish(false);
        setDishName('');
        setDishPrice('');
        setDishDesc('');
        setDishImage('');
        fetchMenu();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('qr_rms_token');
    localStorage.removeItem('qr_rms_user');
    router.push('/staff/login');
  };

  return (
    <div className="min-h-screen bg-brand-cream text-brand-dark p-4 md:p-8 flex flex-col justify-between">
      <div className="max-w-6xl mx-auto w-full">
        {/* Top Header */}
        <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b-2 border-black/10 pb-5 mb-6 gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-black text-white flex items-center justify-center border-2 border-black shadow-chunky-sm">
              <ShieldCheck className="w-7 h-7 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-black uppercase tracking-tight">Admin Dashboard</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                  {user?.role || 'ADMIN'}
                </span>
              </div>
              <p className="text-xs font-bold text-black/60">
                Welcome, {user?.name || 'Manager'} • Table & Menu Operations
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-neutral-100 text-xs font-black uppercase border border-black/15 shadow-sm"
            >
              Public Hub
            </Link>
            <button
              onClick={handleLogout}
              className="px-3.5 py-2 rounded-xl bg-red-100 hover:bg-red-200 text-brand-red text-xs font-black uppercase border border-red-300 flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" /> Logout
            </button>
          </div>
        </header>

        {/* Tab Navigation */}
        <div className="flex gap-2 border-b-2 border-black/10 pb-3 mb-6 overflow-x-auto no-scrollbar">
          <button
            onClick={() => {
              sound.playTap();
              setActiveTab('TABLES');
            }}
            className={`px-4 py-2 rounded-2xl font-black text-xs uppercase flex items-center gap-2 border-2 transition-transform shrink-0 ${
              activeTab === 'TABLES'
                ? 'bg-brand-red text-white border-black shadow-chunky-sm scale-105'
                : 'bg-white text-black/70 border-black/15'
            }`}
          >
            <QrCode className="w-4 h-4" /> Tables & QRs ({tables.length})
          </button>

          <button
            onClick={() => {
              sound.playTap();
              setActiveTab('MENU');
            }}
            className={`px-4 py-2 rounded-2xl font-black text-xs uppercase flex items-center gap-2 border-2 transition-transform shrink-0 ${
              activeTab === 'MENU'
                ? 'bg-brand-yellow text-brand-dark border-black shadow-chunky-sm scale-105'
                : 'bg-white text-black/70 border-black/15'
            }`}
          >
            <Utensils className="w-4 h-4" /> Menu & Stock Toggle
          </button>

          <button
            onClick={() => {
              sound.playTap();
              setActiveTab('ORDERS');
            }}
            className={`px-4 py-2 rounded-2xl font-black text-xs uppercase flex items-center gap-2 border-2 transition-transform shrink-0 ${
              activeTab === 'ORDERS'
                ? 'bg-black text-white border-black shadow-chunky-sm scale-105'
                : 'bg-white text-black/70 border-black/15'
            }`}
          >
            <Receipt className="w-4 h-4" /> Live Floor Orders ({floorOrders.length})
          </button>

          <button
            onClick={() => {
              sound.playTap();
              setActiveTab('PROFILE');
            }}
            className={`px-4 py-2 rounded-2xl font-black text-xs uppercase flex items-center gap-2 border-2 transition-transform shrink-0 ${
              activeTab === 'PROFILE'
                ? 'bg-emerald-600 text-white border-black shadow-chunky-sm scale-105'
                : 'bg-white text-black/70 border-black/15'
            }`}
          >
            <User className="w-4 h-4" /> Restaurant Profile
          </button>
        </div>

        {/* TAB 1: TABLES & QR CODES */}
        {activeTab === 'TABLES' && (
          <div>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-xl font-black uppercase text-brand-dark">Table QR Codes</h2>
                <p className="text-xs font-semibold text-black/60">
                  Print or download table-specific QR codes to place on dine-in dining tables.
                </p>
              </div>

              <button
                onClick={() => setIsAddingTable(true)}
                className="px-4 py-2 rounded-xl bg-brand-red hover:bg-brand-redHover text-white font-black text-xs uppercase flex items-center gap-1.5 border border-black shadow-chunky-sm"
              >
                <Plus className="w-4 h-4 stroke-[3]" /> Add Table
              </button>
            </div>

            {/* Add Table Inline Form */}
            {isAddingTable && (
              <form onSubmit={handleCreateTable} className="p-4 rounded-2xl bg-white border-2 border-black mb-6 flex items-center gap-3">
                <input
                  type="text"
                  placeholder="Table Number (e.g. T09, Outdoor-01)..."
                  value={newTableNum}
                  onChange={(e) => setNewTableNum(e.target.value)}
                  className="flex-1 px-4 py-2 rounded-xl border border-black/20 text-xs font-bold"
                  required
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-black text-white text-xs font-black uppercase shadow-chunky-sm"
                >
                  Create
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddingTable(false)}
                  className="px-3 py-2 text-xs font-bold text-black/60"
                >
                  Cancel
                </button>
              </form>
            )}

            {/* Tables Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {tables.map((t) => (
                <div
                  key={t.id}
                  className="bg-white rounded-3xl p-5 border-3 border-black shadow-chunky flex flex-col justify-between items-center text-center"
                >
                  <div className="w-full flex items-center justify-between mb-2">
                    <span className="text-xl font-black uppercase bg-brand-yellow px-3 py-0.5 rounded-xl border border-black shadow-chunky-sm">
                      {t.tableNumber}
                    </span>

                    <button
                      onClick={() => handleToggleTable(t.id)}
                      className={`p-1.5 rounded-lg border ${
                        t.isActive
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                          : 'bg-red-50 text-red-600 border-red-300'
                      }`}
                      title="Toggle active status"
                    >
                      <Power className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="my-3 p-3 bg-white rounded-2xl border-2 border-black/10 shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={t.qrDataUrl}
                      alt={`Table ${t.tableNumber} QR`}
                      className="w-40 h-40 object-contain mx-auto"
                    />
                  </div>

                  <p className="text-[10px] font-mono text-black/50 mb-3 break-all">
                    /menu?table={t.qrToken}
                  </p>

                  <div className="w-full flex gap-2">
                    <a
                      href={t.qrDataUrl}
                      download={`Table_${t.tableNumber}_QR.png`}
                      className="flex-1 py-2 px-3 rounded-xl bg-brand-cream hover:bg-neutral-100 border border-black/20 text-[11px] font-black uppercase flex items-center justify-center gap-1 shadow-sm"
                    >
                      <Download className="w-3.5 h-3.5" /> PNG
                    </a>

                    <Link
                      href={`/menu?table=${t.qrToken}`}
                      target="_blank"
                      className="py-2 px-3 rounded-xl bg-black text-white text-[11px] font-black uppercase flex items-center justify-center gap-1 shadow-sm"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Test
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: MENU & STOCK MANAGEMENT */}
        {activeTab === 'MENU' && (
          <div>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-xl font-black uppercase text-brand-dark">Menu & Stock Control</h2>
                <p className="text-xs font-semibold text-black/60">
                  Tap &apos;In Stock / Sold Out&apos; to instantly toggle availability on diner menus in real time.
                </p>
              </div>

              <button
                onClick={() => setIsAddingDish(true)}
                className="px-4 py-2 rounded-xl bg-brand-yellow hover:bg-amber-400 text-brand-dark font-black text-xs uppercase flex items-center gap-1.5 border border-black shadow-chunky-sm"
              >
                <Plus className="w-4 h-4 stroke-[3]" /> Add Dish
              </button>
            </div>

            {/* Add Dish Modal */}
            {isAddingDish && (
              <form onSubmit={handleCreateDish} className="bg-white p-5 rounded-3xl border-3 border-black shadow-chunky mb-6 space-y-3">
                <h3 className="text-sm font-black uppercase text-brand-red">Add New Menu Dish</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Dish Name (e.g. Tandoori Soya Chaap)"
                    value={dishName}
                    onChange={(e) => setDishName(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-black/20 text-xs font-bold"
                    required
                  />

                  <select
                    value={dishCategoryId}
                    onChange={(e) => setDishCategoryId(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-black/20 text-xs font-bold bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>

                  <input
                    type="number"
                    placeholder="Price in INR (e.g. 290)"
                    value={dishPrice}
                    onChange={(e) => setDishPrice(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-black/20 text-xs font-bold"
                    required
                  />

                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1.5 text-xs font-black uppercase">
                      <input
                        type="checkbox"
                        checked={dishIsVeg}
                        onChange={(e) => setDishIsVeg(e.target.checked)}
                        className="rounded"
                      />
                      Is Pure Veg?
                    </label>
                  </div>
                </div>

                <textarea
                  placeholder="Appetizing description..."
                  value={dishDesc}
                  onChange={(e) => setDishDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-black/20 text-xs font-medium"
                  rows={2}
                />

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsAddingDish(false)}
                    className="px-4 py-2 text-xs font-bold text-black/60"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-black text-white text-xs font-black uppercase shadow-chunky-sm"
                  >
                    Save Dish
                  </button>
                </div>
              </form>
            )}

            {/* Categories & Items List */}
            <div className="space-y-6">
              {categories.map((cat) => (
                <div key={cat.id} className="bg-white rounded-3xl p-5 border-3 border-black shadow-chunky">
                  <h3 className="text-base font-black uppercase text-brand-dark mb-4 border-b pb-2">
                    {cat.name} ({cat.items.length})
                  </h3>

                  <div className="space-y-3">
                    {cat.items.map((it) => (
                      <div
                        key={it.id}
                        className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 rounded-2xl bg-brand-cream border border-black/10 gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <span className={it.isVeg ? 'veg-badge' : 'nonveg-badge'} />
                          <div>
                            <span className="font-black text-sm text-brand-dark block">{it.name}</span>
                            <span className="text-xs font-extrabold text-brand-red">₹{it.priceInr}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleToggleStock(it.id)}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-black uppercase flex items-center gap-1.5 border-2 transition-all shadow-sm ${
                              it.isAvailable
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-400 hover:bg-emerald-200'
                                : 'bg-red-100 text-red-700 border-red-300 hover:bg-red-200'
                            }`}
                          >
                            {it.isAvailable ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" /> IN STOCK
                              </>
                            ) : (
                              <>
                                <XCircle className="w-3.5 h-3.5" /> SOLD OUT (OFF)
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: LIVE FLOOR ORDERS */}
        {activeTab === 'ORDERS' && (
          <div>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-xl font-black uppercase text-brand-dark">Live Floor Orders</h2>
                <p className="text-xs font-semibold text-black/60">
                  Real-time bird-eye view of all incoming orders across all dining tables.
                </p>
              </div>

              <button
                onClick={fetchOrders}
                className="p-2 rounded-xl bg-white border border-black/20"
                title="Refresh Orders"
              >
                <RotateCw className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-white rounded-3xl border-3 border-black shadow-chunky overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-brand-cream border-b-2 border-black/10 font-black uppercase text-[10px] text-black/60 tracking-wider">
                    <tr>
                      <th className="p-3.5">Ticket #</th>
                      <th className="p-3.5">Table</th>
                      <th className="p-3.5">Dishes Ordered</th>
                      <th className="p-3.5">Total</th>
                      <th className="p-3.5">Live Status</th>
                      <th className="p-3.5">Placed At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/10 font-semibold">
                    {floorOrders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-neutral-50">
                        <td className="p-3.5 font-black uppercase text-brand-dark">
                          #{ord.id.slice(0, 8)}
                        </td>
                        <td className="p-3.5">
                          <span className="font-black bg-brand-yellow px-2 py-0.5 rounded-lg border border-black shadow-chunky-sm">
                            {ord.table.tableNumber}
                          </span>
                        </td>
                        <td className="p-3.5">
                          <div className="space-y-0.5">
                            {ord.items.map((it, idx) => (
                              <span key={idx} className="block text-black/80">
                                {it.quantity}x {it.menuItem.name}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="p-3.5 font-black text-brand-red">₹{ord.totalInr}</td>
                        <td className="p-3.5">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase border ${
                              ord.status === 'READY'
                                ? 'bg-amber-100 text-amber-900 border-amber-300'
                                : ord.status === 'PREPARING'
                                ? 'bg-brand-red text-white border-black'
                                : ord.status === 'SERVED'
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                : 'bg-neutral-100 text-neutral-800 border-neutral-300'
                            }`}
                          >
                            {ord.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-black/50 text-[11px]">
                          {new Date(ord.createdAt).toLocaleTimeString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: RESTAURANT & STAFF PROFILE */}
        {activeTab === 'PROFILE' && (
          <div className="space-y-6">
            <div className="mb-5">
              <h2 className="text-xl font-black uppercase text-brand-dark">Restaurant Profile & Staff Roster</h2>
              <p className="text-xs font-semibold text-black/60">
                Official entity information, operating parameters, and active terminal roles.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Restaurant Details Card */}
              <div className="bg-white rounded-3xl p-6 border-3 border-black shadow-chunky">
                <div className="flex items-center gap-3 border-b-2 border-black/10 pb-4 mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-brand-red text-white flex items-center justify-center font-black text-xl shadow-chunky-sm border border-black/20">
                    <Building2 className="w-6 h-6 stroke-[2.5]" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black uppercase text-brand-dark">Royal Rasoi Dine-In</h3>
                    <p className="text-xs font-bold text-brand-red">Flagship Outlet • Connaught Place, New Delhi</p>
                  </div>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-brand-cream border border-black/10">
                    <span className="font-bold text-black/60">FSSAI License No:</span>
                    <span className="font-mono font-black text-brand-dark">10022011000432</span>
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-brand-cream border border-black/10">
                    <span className="font-bold text-black/60">GSTIN Registration:</span>
                    <span className="font-mono font-black text-brand-dark">07AAAAA0000A1Z5</span>
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-brand-cream border border-black/10">
                    <span className="font-bold text-black/60">Registered Phone:</span>
                    <span className="font-bold text-brand-dark">+91 98112 34567</span>
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-brand-cream border border-black/10">
                    <span className="font-bold text-black/60">Table Capacity:</span>
                    <span className="font-black text-brand-red">{tables.length} Active Tables</span>
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-brand-cream border border-black/10">
                    <span className="font-bold text-black/60">Menu Varieties:</span>
                    <span className="font-black text-emerald-700">
                      {categories.reduce((acc, c) => acc + c.items.length, 0)} Dishes Configured
                    </span>
                  </div>
                </div>
              </div>

              {/* Staff Roster Card */}
              <div className="bg-white rounded-3xl p-6 border-3 border-black shadow-chunky">
                <div className="flex items-center gap-3 border-b-2 border-black/10 pb-4 mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-brand-yellow text-brand-dark flex items-center justify-center font-black text-xl shadow-chunky-sm border border-black/20">
                    <User className="w-6 h-6 stroke-[2.5]" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black uppercase text-brand-dark">Staff Roster & Terminals</h3>
                    <p className="text-xs font-bold text-black/60">Pre-Configured Operations Accounts</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="p-3 rounded-2xl bg-brand-cream border border-black/10 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-black text-xs border border-emerald-300">
                        🛡️
                      </span>
                      <div>
                        <span className="font-black text-xs block text-brand-dark">Manager Rahul</span>
                        <span className="text-[10px] text-black/50 font-mono">admin@restaurant.com</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-black uppercase bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md border border-emerald-300">
                      ADMIN
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-brand-cream border border-black/10 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-xl bg-red-100 text-red-800 flex items-center justify-center font-black text-xs border border-red-300">
                        👨‍🍳
                      </span>
                      <div>
                        <span className="font-black text-xs block text-brand-dark">Head Chef Sanjeev</span>
                        <span className="text-[10px] text-black/50 font-mono">chef@restaurant.com</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-black uppercase bg-brand-red text-white px-2 py-0.5 rounded-md border border-black">
                      KITCHEN LEAD
                    </span>
                  </div>

                  <div className="p-3 rounded-2xl bg-brand-cream border border-black/10 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-black text-xs border border-amber-300">
                        🤵
                      </span>
                      <div>
                        <span className="font-black text-xs block text-brand-dark">Captain Amit</span>
                        <span className="text-[10px] text-black/50 font-mono">waiter@restaurant.com</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-black uppercase bg-brand-yellow text-brand-dark px-2 py-0.5 rounded-md border border-black">
                      FLOOR WAITER
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <footer className="text-center text-xs font-semibold text-black/40 pt-8">
        Royal Rasoi Admin Management • PostgreSQL Persistent Data
      </footer>
    </div>
  );
}
