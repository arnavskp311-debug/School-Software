'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Clock,
  ChefHat,
  BellRing,
  UtensilsCrossed,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Flame,
  RotateCw,
} from 'lucide-react';
import { getClientSocket } from '@/lib/socket';

interface OrderItem {
  id: string;
  quantity: number;
  notes: string | null;
  priceInr: number;
  menuItem: {
    name: string;
    isVeg: boolean;
  };
}

interface OrderData {
  id: string;
  tableId: string;
  table: {
    tableNumber: string;
    qrToken: string;
  };
  status: 'PENDING' | 'PREPARING' | 'READY' | 'SERVED' | 'CANCELLED';
  totalInr: number;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}

export default function OrderTrackerPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params.id as string;

  const [order, setOrder] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

  const fetchOrder = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`${API_URL}/api/orders/${orderId}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to fetch order details.');
      }
      setOrder(data.order);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();

    // Setup Socket.IO listener
    const socket = getClientSocket();

    const handleStatusUpdate = (payload: any) => {
      console.log('⚡ [Socket] Status updated for order:', payload);
      if (payload.orderId === orderId) {
        setOrder((prev) => (prev ? { ...prev, status: payload.status, updatedAt: payload.updatedAt } : null));
      }
    };

    socket.on('order:status_updated', handleStatusUpdate);

    return () => {
      socket.off('order:status_updated', handleStatusUpdate);
    };
  }, [orderId, API_URL]);

  // Join table room when order is loaded
  useEffect(() => {
    if (order?.tableId) {
      const socket = getClientSocket();
      socket.emit('join_room', `room:table:${order.tableId}`);
    }
  }, [order?.tableId]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-brand-cream p-4">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
          className="w-10 h-10 border-4 border-brand-red border-t-transparent rounded-full mb-3"
        />
        <p className="text-xs font-black uppercase text-brand-dark">Loading your live ticket...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-brand-cream p-6 text-center">
        <AlertCircle className="w-12 h-12 text-brand-red mb-3" />
        <h2 className="text-xl font-black uppercase mb-2">Order Not Found</h2>
        <p className="text-xs text-black/60 mb-6">{error || 'Could not find this order ticket.'}</p>
        <button
          onClick={() => router.push('/')}
          className="px-5 py-2 rounded-xl bg-black text-white text-xs font-bold uppercase shadow-chunky-sm"
        >
          Go Back Home
        </button>
      </div>
    );
  }

  const steps = [
    {
      key: 'PENDING',
      title: 'Order Received',
      sub: 'Ticket sent to kitchen screen',
      icon: Clock,
      color: 'bg-amber-500',
    },
    {
      key: 'PREPARING',
      title: 'Chef Preparing',
      sub: 'Cooking with fresh spices',
      icon: ChefHat,
      color: 'bg-brand-red',
    },
    {
      key: 'READY',
      title: 'Food Ready',
      sub: 'Plated hot • Server notified',
      icon: BellRing,
      color: 'bg-brand-orange',
    },
    {
      key: 'SERVED',
      title: 'Delivered & Served',
      sub: 'Enjoy your meal at Table ' + order.table.tableNumber,
      icon: UtensilsCrossed,
      color: 'bg-emerald-600',
    },
  ];

  const statusIndexMap: Record<string, number> = {
    PENDING: 0,
    PREPARING: 1,
    READY: 2,
    SERVED: 3,
    CANCELLED: -1,
  };

  const currentStep = statusIndexMap[order.status] ?? 0;

  return (
    <div className="min-h-screen bg-brand-cream pb-16">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b-2 border-black/10 px-4 py-3.5">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <Link
            href={`/menu?table=${order.table.qrToken}`}
            className="flex items-center gap-1.5 text-xs font-black uppercase text-black/80 hover:text-black"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Menu
          </Link>

          <button
            onClick={fetchOrder}
            className="p-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-black/70 flex items-center gap-1 text-[11px] font-bold"
            title="Refresh order status"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 pt-5">
        {/* Order Ticket Card */}
        <div className="bg-white rounded-3xl p-5 border-3 border-black shadow-chunky mb-6">
          <div className="flex items-start justify-between border-b-2 border-dashed border-black/15 pb-4 mb-5">
            <div>
              <span className="text-[10px] font-black uppercase text-black/40 tracking-wider">ORDER TICKET</span>
              <h1 className="text-xl font-black uppercase text-brand-dark">#{order.id.slice(0, 8)}</h1>
              <p className="text-xs font-bold text-black/60">
                {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>

            <div className="text-right">
              <span className="text-[10px] font-black uppercase text-brand-red block tracking-wider">YOUR TABLE</span>
              <span className="text-2xl font-black uppercase bg-brand-yellow px-3 py-1 rounded-xl border border-black shadow-chunky-sm inline-block mt-0.5">
                {order.table.tableNumber}
              </span>
            </div>
          </div>

          {/* Live Timeline Stepper */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-black uppercase tracking-wider text-black/60">LIVE PREPARATION STATUS</span>
              <span className="flex items-center gap-1 text-[11px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Live Sync
              </span>
            </div>

            <div className="space-y-4 relative before:absolute before:left-5 before:top-4 before:bottom-4 before:w-1 before:bg-neutral-200">
              {steps.map((st, idx) => {
                const Icon = st.icon;
                const isPassed = currentStep > idx;
                const isCurrent = currentStep === idx;

                return (
                  <motion.div
                    key={st.key}
                    layout
                    className={`flex items-start gap-4 relative z-10 transition-opacity ${
                      idx > currentStep ? 'opacity-40' : 'opacity-100'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border-2 border-black transition-all ${
                        isCurrent
                          ? `${st.color} text-white shadow-chunky-sm scale-110`
                          : isPassed
                          ? 'bg-black text-white'
                          : 'bg-white text-black/40 border-black/20'
                      }`}
                    >
                      {isPassed ? <CheckCircle2 className="w-5 h-5" /> : <Icon className="w-5 h-5 stroke-[2.5]" />}
                    </div>

                    <div className="pt-0.5">
                      <div className="flex items-center gap-2">
                        <h4 className="font-black text-sm uppercase text-brand-dark">{st.title}</h4>
                        {isCurrent && (
                          <span className="text-[9px] font-black uppercase bg-brand-red text-white px-2 py-0.5 rounded-md animate-pulse">
                            ACTIVE
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-semibold text-black/60">{st.sub}</p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Itemized Order Summary */}
          <div className="border-t-2 border-black/10 pt-4">
            <h4 className="text-xs font-black uppercase tracking-wider text-black/60 mb-3">YOUR DISHES</h4>
            <div className="space-y-2.5">
              {order.items.map((it) => (
                <div key={it.id} className="flex items-start justify-between text-xs">
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-brand-dark">
                      <span className={it.menuItem.isVeg ? 'veg-badge' : 'nonveg-badge'} />
                      <span>
                        {it.quantity}x {it.menuItem.name}
                      </span>
                    </div>
                    {it.notes && (
                      <p className="text-[10px] text-brand-orange font-semibold italic pl-5">
                        &quot;{it.notes}&quot;
                      </p>
                    )}
                  </div>
                  <span className="font-extrabold text-black/80">₹{it.priceInr * it.quantity}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-dashed border-black/20 mt-4 pt-3 flex items-center justify-between font-black text-sm">
              <span>Total Payable at Counter:</span>
              <span className="text-base text-brand-red">₹{order.totalInr}</span>
            </div>
          </div>
        </div>

        {/* Footer Note */}
        <div className="text-center text-xs font-bold text-black/50">
          Need extra water or assistance? Alert your waiter at Table {order.table.tableNumber}.
        </div>
      </main>
    </div>
  );
}
