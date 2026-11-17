'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChefHat,
  Clock,
  Flame,
  CheckCircle2,
  Volume2,
  VolumeX,
  RotateCw,
  Home,
  AlertTriangle,
  Play,
  BellRing,
  User,
  Shield,
} from 'lucide-react';
import { getClientSocket } from '@/lib/socket';
import { sound } from '@/lib/sound';

interface OrderItem {
  id: string;
  quantity: number;
  notes: string | null;
  menuItem: {
    name: string;
    isVeg: boolean;
  };
}

interface ActiveOrder {
  id: string;
  tableId: string;
  table: {
    tableNumber: string;
  };
  status: 'PENDING' | 'PREPARING' | 'READY';
  createdAt: string;
  items: OrderItem[];
}

export default function KitchenKDSPage() {
  const [orders, setOrders] = useState<ActiveOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [staffInfo, setStaffInfo] = useState<{ name: string; role: string } | null>(null);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedUser = localStorage.getItem('qr_rms_user');
      if (savedUser) {
        try {
          setStaffInfo(JSON.parse(savedUser));
        } catch (e) {}
      }
    }
  }, []);

  // Live timer tick every second for kitchen urgency clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch active non-served orders
  const fetchActiveOrders = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/orders/active`);
      const data = await res.json();
      if (res.ok) {
        setOrders(data.orders);
      }
    } catch (err) {
      console.error('Error fetching KDS orders:', err);
    } finally {
      setLoading(false);
    }
  }, [API_URL]);

  useEffect(() => {
    fetchActiveOrders();

    const socket = getClientSocket();
    socket.emit('join_room', 'room:kitchen');

    // Handle new incoming order from diner
    const handleOrderCreated = (newOrder: ActiveOrder) => {
      console.log('🍳 [KDS] New order received on kitchen screen:', newOrder);
      if (soundEnabled) {
        sound.playKitchenChime();
      }
      setOrders((prev) => {
        if (prev.some((o) => o.id === newOrder.id)) return prev;
        return [...prev, newOrder];
      });
    };

    // Handle status updates from other terminals
    const handleStatusUpdated = (payload: any) => {
      setOrders((prev) => {
        if (payload.status === 'SERVED' || payload.status === 'CANCELLED') {
          return prev.filter((o) => o.id !== payload.orderId);
        }
        return prev.map((o) => (o.id === payload.orderId ? { ...o, status: payload.status } : o));
      });
    };

    socket.on('order:created', handleOrderCreated);
    socket.on('order:status_updated', handleStatusUpdated);

    return () => {
      socket.off('order:created', handleOrderCreated);
      socket.off('order:status_updated', handleStatusUpdated);
    };
  }, [fetchActiveOrders, soundEnabled]);

  // Update order status (1-Tap button transition)
  const handleUpdateStatus = async (orderId: string, nextStatus: 'PREPARING' | 'READY') => {
    sound.playTap();
    try {
      const res = await fetch(`${API_URL}/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (res.ok) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
        );
      } else {
        alert(data.error || 'Failed to update order status');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const getElapsedDisplay = (createdAt: string) => {
    const elapsedSeconds = Math.max(0, Math.floor((currentTime - new Date(createdAt).getTime()) / 1000));
    const mins = Math.floor(elapsedSeconds / 60);
    const secs = elapsedSeconds % 60;
    return {
      text: `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`,
      mins,
    };
  };

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white p-4 md:p-6 flex flex-col justify-between select-none">
      <div>
        {/* Top KDS Header */}
        <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b-2 border-white/10 pb-4 mb-6 gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-brand-red flex items-center justify-center text-white border-2 border-white/20 shadow-chunky-sm">
              <ChefHat className="w-7 h-7 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-black uppercase tracking-tight text-white">Kitchen Display</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-brand-red text-white border border-white/20">
                  LIVE KDS
                </span>
              </div>
              <p className="text-xs font-bold text-white/50">Auto-Sorted Ticket Queue • FIFO Order</p>
            </div>
          </div>

          {/* Right Header: Staff Profile & Controls */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Chef Profile Badge */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs font-bold">
              <span className="w-7 h-7 rounded-lg bg-amber-400 text-black flex items-center justify-center font-black">
                👨‍🍳
              </span>
              <div className="text-left">
                <span className="block text-white text-[11px] font-black leading-none">
                  {staffInfo?.name || 'Head Chef Sanjeev'}
                </span>
                <span className="text-[9px] text-brand-yellow font-extrabold uppercase">
                  {staffInfo?.role || 'KITCHEN LEAD'}
                </span>
              </div>
            </div>

            <button
              onClick={() => {
                sound.playTap();
                setSoundEnabled(!soundEnabled);
              }}
              className={`px-3 py-2 rounded-xl text-xs font-black uppercase flex items-center gap-1.5 border-2 transition-colors ${
                soundEnabled
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                  : 'bg-white/10 text-white/40 border-white/10'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              {soundEnabled ? 'Chime ON' : 'Muted'}
            </button>

            <button
              onClick={() => {
                sound.playTap();
                fetchActiveOrders();
              }}
              className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/10"
              title="Refresh Queue"
            >
              <RotateCw className="w-4 h-4" />
            </button>

            <Link
              href="/"
              className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/10"
              title="Home Hub"
            >
              <Home className="w-4 h-4" />
            </Link>
          </div>
        </header>

        {/* Status Bar */}
        <div className="flex items-center gap-4 mb-6 text-xs font-bold flex-wrap">
          <div className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-xl border border-white/10">
            <span className="text-white/60">Active Tickets:</span>
            <span className="text-brand-yellow font-black text-sm">{orders.length}</span>
          </div>
          <div className="flex items-center gap-2 bg-amber-500/10 text-amber-300 px-3 py-1.5 rounded-xl border border-amber-500/20">
            <span>Pending:</span>
            <span className="font-black text-sm">{orders.filter((o) => o.status === 'PENDING').length}</span>
          </div>
          <div className="flex items-center gap-2 bg-brand-red/20 text-brand-red px-3 py-1.5 rounded-xl border border-brand-red/30">
            <span>Cooking:</span>
            <span className="font-black text-sm">{orders.filter((o) => o.status === 'PREPARING').length}</span>
          </div>
        </div>

        {/* Empty State */}
        {!loading && orders.length === 0 && (
          <div className="text-center py-24 border-2 border-dashed border-white/10 rounded-3xl">
            <CheckCircle2 className="w-16 h-16 text-emerald-400 mx-auto mb-4 stroke-[1.5]" />
            <h3 className="text-2xl font-black uppercase text-white mb-1">All Clear, Chef!</h3>
            <p className="text-xs font-medium text-white/50">New orders placed by diners will chime in instantly.</p>
          </div>
        )}

        {/* KDS Order Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          <AnimatePresence>
            {orders.map((order) => {
              const elapsed = getElapsedDisplay(order.createdAt);
              const isUrgent = elapsed.mins >= 15;
              const isWarning = elapsed.mins >= 8 && elapsed.mins < 15;

              return (
                <motion.div
                  key={order.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                  className={`rounded-3xl p-5 border-3 flex flex-col justify-between transition-all ${
                    order.status === 'PREPARING'
                      ? 'bg-[#1C1818] border-brand-red shadow-[0_0_25px_rgba(218,41,28,0.25)]'
                      : 'bg-[#1A1A1A] border-white/20'
                  }`}
                >
                  <div>
                    {/* Ticket Header: Table # & Live Clock */}
                    <div className="flex items-start justify-between border-b-2 border-white/10 pb-3 mb-3">
                      <div>
                        <span className="text-[10px] font-black uppercase tracking-wider text-white/50">TABLE</span>
                        <div className="text-3xl font-black uppercase text-white tracking-tight">
                          {order.table.tableNumber}
                        </div>
                      </div>

                      <div className="text-right">
                        <div
                          className={`flex items-center gap-1 font-black text-xs px-2.5 py-1 rounded-xl border ${
                            isUrgent
                              ? 'bg-red-500/20 text-red-400 border-red-500/40 animate-pulse'
                              : isWarning
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                              : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>{elapsed.text}</span>
                        </div>
                        <span className="text-[9px] font-bold text-white/40 block mt-1">
                          #{order.id.slice(0, 6)}
                        </span>
                      </div>
                    </div>

                    {/* Order Status Badge */}
                    <div className="mb-4">
                      {order.status === 'PENDING' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full bg-amber-400 text-black border border-black shadow-chunky-sm">
                          NEW TICKET
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full bg-brand-red text-white border border-white/20 animate-pulse">
                          <Flame className="w-3.5 h-3.5 fill-brand-yellow" /> ON FIRE (COOKING)
                        </span>
                      )}
                    </div>

                    {/* Dish Items & Cooking Notes */}
                    <div className="space-y-3 mb-5">
                      {order.items.map((it) => (
                        <div
                          key={it.id}
                          className="bg-black/40 rounded-xl p-2.5 border border-white/10"
                        >
                          <div className="flex items-center justify-between text-sm font-black">
                            <span className="text-white">{it.menuItem.name}</span>
                            <span className="text-brand-yellow text-base bg-white/10 px-2 py-0.5 rounded-lg border border-white/10">
                              x{it.quantity}
                            </span>
                          </div>

                          {it.notes && (
                            <div className="mt-1.5 text-xs font-bold text-amber-300 flex items-center gap-1.5 bg-amber-950/40 px-2 py-1 rounded-lg border border-amber-800/40">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                              <span>&quot;{it.notes}&quot;</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 1-Tap Action Button */}
                  <div>
                    {order.status === 'PENDING' ? (
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleUpdateStatus(order.id, 'PREPARING')}
                        className="w-full py-3.5 px-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs uppercase tracking-wider border-2 border-black shadow-chunky-sm flex items-center justify-center gap-2"
                      >
                        <Play className="w-4 h-4 fill-black" /> Start Preparing
                      </motion.button>
                    ) : (
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={() => handleUpdateStatus(order.id, 'READY')}
                        className="w-full py-3.5 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs uppercase tracking-wider border-2 border-black shadow-chunky-sm flex items-center justify-center gap-2"
                      >
                        <BellRing className="w-4 h-4 stroke-[3]" /> Mark Ready & Alert Waiter
                      </motion.button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>

      <footer className="text-center text-[11px] font-bold text-white/30 pt-6">
        Kitchen Display System • Sub-1s Real-Time Sync via Socket.IO
      </footer>
    </div>
  );
}
