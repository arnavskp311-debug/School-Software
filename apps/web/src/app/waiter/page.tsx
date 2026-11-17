'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  UtensilsCrossed,
  Check,
  RotateCw,
  Home,
  Clock,
  Sparkles,
  Volume2,
  VolumeX,
  User,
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

interface ReadyOrder {
  id: string;
  tableId: string;
  table: {
    tableNumber: string;
  };
  status: 'READY' | 'SERVED';
  updatedAt: string;
  items: OrderItem[];
}

export default function WaiterPortalPage() {
  const [readyOrders, setReadyOrders] = useState<ReadyOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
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

  const fetchReadyOrders = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/orders/active`);
      const data = await res.json();
      if (res.ok) {
        const readyOnly = (data.orders || []).filter((o: any) => o.status === 'READY');
        setReadyOrders(readyOnly);
      }
    } catch (err) {
      console.error('Error fetching waiter orders:', err);
    } finally {
      setLoading(false);
    }
  }, [API_URL]);

  useEffect(() => {
    fetchReadyOrders();

    const socket = getClientSocket();
    socket.emit('join_room', 'room:waiters');

    const handleOrderReady = (order: ReadyOrder) => {
      console.log('🔔 [Waiter Alert] Food is READY for table:', order.table?.tableNumber);
      if (soundEnabled) {
        sound.playWaiterAlert();
      }
      setReadyOrders((prev) => {
        if (prev.some((o) => o.id === order.id)) return prev;
        return [order, ...prev];
      });
    };

    const handleStatusUpdated = (payload: any) => {
      if (payload.status === 'SERVED' || payload.status === 'CANCELLED') {
        setReadyOrders((prev) => prev.filter((o) => o.id !== payload.orderId));
      }
    };

    socket.on('waiter:order_ready', handleOrderReady);
    socket.on('order:status_updated', handleStatusUpdated);

    return () => {
      socket.off('waiter:order_ready', handleOrderReady);
      socket.off('order:status_updated', handleStatusUpdated);
    };
  }, [fetchReadyOrders, soundEnabled]);

  const handleMarkServed = async (orderId: string) => {
    sound.playTap();
    try {
      const res = await fetch(`${API_URL}/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'SERVED' }),
      });
      if (res.ok) {
        setReadyOrders((prev) => prev.filter((o) => o.id !== orderId));
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-brand-cream pb-16 flex flex-col justify-between">
      <div>
        {/* Sticky Header */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b-2 border-black/10 px-4 py-3.5 shadow-sm">
          <div className="max-w-md mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-brand-yellow flex items-center justify-center text-brand-dark border-2 border-black shadow-chunky-sm">
                <Bell className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div>
                <span className="font-black text-lg tracking-tight uppercase block leading-none">
                  Waiter Portal
                </span>
                <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">
                  Pickup & Serve Alerts
                </span>
              </div>
            </div>

            {/* Profile & Controls */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-brand-cream border border-black/15 text-xs font-bold">
                <span className="text-sm">🤵</span>
                <span className="text-[11px] font-black text-brand-dark hidden sm:inline">
                  {staffInfo?.name ? staffInfo.name.split(' ')[0] : 'Server'}
                </span>
              </div>

              <button
                onClick={() => {
                  sound.playTap();
                  setSoundEnabled(!soundEnabled);
                }}
                className={`p-2 rounded-xl border transition-colors ${
                  soundEnabled
                    ? 'bg-amber-100 text-amber-900 border-amber-300'
                    : 'bg-neutral-100 text-neutral-400 border-neutral-200'
                }`}
                title="Toggle Alert Sounds"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>

              <button
                onClick={fetchReadyOrders}
                className="p-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 border border-black/10"
                title="Refresh"
              >
                <RotateCw className="w-4 h-4" />
              </button>

              <Link
                href="/"
                className="p-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 border border-black/10"
                title="Home"
              >
                <Home className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </header>

        <main className="max-w-md mx-auto px-4 pt-5">
          {/* Active Badge */}
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-black uppercase tracking-wider text-black/60">
              READY TO DELIVER ({readyOrders.length})
            </span>
            {readyOrders.length > 0 && (
              <span className="flex items-center gap-1 text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-brand-red text-white animate-pulse">
                ACTION REQUIRED
              </span>
            )}
          </div>

          {/* Empty State */}
          {!loading && readyOrders.length === 0 && (
            <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-black/15 p-6 shadow-sm">
              <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-3 border border-emerald-300">
                <UtensilsCrossed className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-black uppercase text-brand-dark mb-1">No Orders Waiting</h3>
              <p className="text-xs font-medium text-black/50">
                When kitchen chefs mark a dish ready, it will pop up here with an audio alert.
              </p>
            </div>
          )}

          {/* Ready Orders List */}
          <div className="space-y-4">
            <AnimatePresence>
              {readyOrders.map((order) => (
                <motion.div
                  key={order.id}
                  layout
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                  className="bg-white rounded-3xl p-5 border-3 border-black shadow-chunky relative overflow-hidden"
                >
                  <div className="absolute top-0 right-0 bg-brand-red text-white text-[9px] font-black uppercase px-3 py-1 rounded-bl-xl tracking-wider">
                    HOT DISHES
                  </div>

                  {/* Header: Table Callout */}
                  <div className="flex items-start gap-3 mb-4">
                    <div className="w-14 h-14 rounded-2xl bg-brand-yellow text-brand-dark flex flex-col items-center justify-center border-2 border-black shadow-chunky-sm shrink-0">
                      <span className="text-[9px] font-black uppercase">TABLE</span>
                      <span className="text-xl font-black">{order.table.tableNumber}</span>
                    </div>

                    <div className="pt-0.5">
                      <h4 className="font-black text-sm uppercase text-brand-dark">Order #{order.id.slice(0, 6)}</h4>
                      <p className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" /> Plated & Ready to Serve
                      </p>
                    </div>
                  </div>

                  {/* Dishes List */}
                  <div className="bg-brand-cream rounded-2xl p-3 border border-black/10 mb-4 space-y-2">
                    {order.items.map((it) => (
                      <div key={it.id} className="flex items-center justify-between text-xs font-bold">
                        <div className="flex items-center gap-2">
                          <span className={it.menuItem.isVeg ? 'veg-badge' : 'nonveg-badge'} />
                          <span>{it.menuItem.name}</span>
                        </div>
                        <span className="font-black bg-white px-2 py-0.5 rounded-md border border-black/10">
                          x{it.quantity}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* 1-Tap Mark Served Button */}
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleMarkServed(order.id)}
                    className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider border-2 border-black shadow-chunky-sm flex items-center justify-center gap-2"
                  >
                    <Check className="w-4 h-4 stroke-[3]" /> Mark as Served to Table
                  </motion.button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </main>
      </div>

      <footer className="text-center text-xs font-semibold text-black/40 pt-6">
        Waiter Notification Portal • Real-Time Table Dispatch
      </footer>
    </div>
  );
}
