'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  UtensilsCrossed,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  RefreshCw,
  QrCode,
  Smartphone,
  Info,
  Check,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import confetti from 'canvas-confetti';
import { PaymentSession } from '@/lib/types';

export default function CustomerCheckoutPage() {
  const params = useParams();
  const router = useRouter();
  const tableParam = params.tableNumber as string;
  const tableNumber = parseInt(tableParam, 10) || 1;

  const [session, setSession] = useState<PaymentSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Bill items accordion
  const [isItemsExpanded, setIsItemsExpanded] = useState(false);

  // UTR Form
  const [utrInput, setUtrInput] = useState('');
  const [isSubmittingUtr, setIsSubmittingUtr] = useState(false);
  const [utrError, setUtrError] = useState<string | null>(null);

  // Copy VPA toast
  const [copiedVpa, setCopiedVpa] = useState(false);

  // Countdown Timer
  const [timeLeftSec, setTimeLeftSec] = useState<number>(600); // 10 minutes default
  const prevPaymentStatus = useRef<string>('unpaid');

  // Fetch Payment Session
  const fetchSession = async () => {
    try {
      const res = await fetch(`/api/pay/${tableNumber}`);
      if (!res.ok) {
        if (res.status === 404) {
          setError('No active dining bill found for this table.');
          setLoading(false);
          return;
        }
        throw new Error('Failed to load payment session');
      }
      const json = await res.json();
      if (json.success && json.data) {
        setSession(json.data);
        setError(null);

        // Check if status transitioned to paid -> trigger confetti!
        if (prevPaymentStatus.current !== 'paid' && json.data.paymentStatus === 'paid') {
          confetti({
            particleCount: 100,
            spread: 80,
            origin: { y: 0.5 },
            colors: ['#22c55e', '#f97316', '#3b82f6', '#eab308'],
          });
        }
        prevPaymentStatus.current = json.data.paymentStatus;
      }
    } catch (err: any) {
      console.error('Error fetching payment session:', err);
      setError('Connection error loading your bill. Please notify restaurant staff.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSession();
  }, [tableNumber]);

  // Real-Time Offline Sync via SSE + 1.5s Poller
  useEffect(() => {
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource('/api/events');
      eventSource.addEventListener('pos_event', (e: MessageEvent) => {
        try {
          const payload = JSON.parse(e.data);
          if (
            payload.type === 'utr_approved' ||
            payload.type === 'utr_rejected' ||
            payload.type === 'table_updated'
          ) {
            fetchSession();
          }
        } catch {
          // ignore
        }
      });
    } catch {
      // ignore
    }

    const interval = setInterval(() => {
      fetchSession();
    }, 1500);

    return () => {
      if (eventSource) eventSource.close();
      clearInterval(interval);
    };
  }, [tableNumber]);

  // Countdown timer calculation
  useEffect(() => {
    if (!session?.paymentExpiresAt) return;
    const target = new Date(session.paymentExpiresAt).getTime();

    const updateTimer = () => {
      const diff = Math.max(0, Math.floor((target - Date.now()) / 1000));
      setTimeLeftSec(diff);
    };

    updateTimer();
    const timerInterval = setInterval(updateTimer, 1000);
    return () => clearInterval(timerInterval);
  }, [session?.paymentExpiresAt]);

  const formattedTimer = useMemo(() => {
    const mins = Math.floor(timeLeftSec / 60);
    const secs = timeLeftSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }, [timeLeftSec]);

  // Handle UTR Submission
  const handleSubmitUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = utrInput.trim();
    setUtrError(null);

    if (!/^\d{12}$/.test(clean)) {
      setUtrError('Please enter a valid 12-digit numeric UTR / Ref Number.');
      return;
    }

    setIsSubmittingUtr(true);
    try {
      const res = await fetch(`/api/pay/${tableNumber}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'submit_utr', utrNumber: clean }),
      });
      const json = await res.json();
      if (json.success) {
        setSession(json.data);
      } else {
        setUtrError(json.error || 'Failed to submit UTR. Please try again.');
      }
    } catch {
      setUtrError('Network error submitting UTR. Please try again.');
    } finally {
      setIsSubmittingUtr(false);
    }
  };

  // Copy VPA helper
  const handleCopyVpa = () => {
    if (!session?.activeVpa) return;
    navigator.clipboard.writeText(session.activeVpa);
    setCopiedVpa(true);
    setTimeout(() => setCopiedVpa(false), 2000);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs font-bold text-slate-600">Generating Secure UPI Invoice...</p>
        </div>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="max-w-md mx-auto min-h-screen bg-slate-50 text-slate-900 p-6 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 rounded-3xl bg-orange-100 text-orange-600 flex items-center justify-center mb-4">
          <UtensilsCrossed className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black text-slate-900">Table #{tableNumber} Checkout</h2>
        <p className="text-xs text-slate-500 mt-2 max-w-xs">{error || 'No bill found.'}</p>
        <button
          onClick={() => router.push(`/menu?table=${tableNumber}`)}
          className="mt-6 py-2.5 px-6 bg-slate-900 text-white rounded-xl text-xs font-bold shadow-md hover:bg-slate-800"
        >
          Return to Menu
        </button>
      </div>
    );
  }

  // SCREEN 1: PAYMENT CONFIRMED / SETTLED
  if (session.paymentStatus === 'paid') {
    return (
      <div className="max-w-md mx-auto min-h-screen bg-slate-50 text-slate-900 p-5 flex flex-col justify-between">
        <div className="space-y-6 pt-6">
          <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner animate-in zoom-in duration-300">
            <CheckCircle2 className="w-12 h-12" />
          </div>

          <div className="text-center space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
              Cashier Verified & Confirmed
            </span>
            <h1 className="text-2xl font-black text-slate-900 mt-2">Payment Received!</h1>
            <p className="text-xs text-slate-500">
              Thank you for dining at {session.restaurantName}
            </p>
          </div>

          {/* Paid Receipt Summary */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-elevated space-y-3">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 text-xs">
              <span className="text-slate-500 font-bold">Table Number</span>
              <span className="font-black text-slate-900">Table #{session.tableNumber}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-bold">Amount Paid</span>
              <span className="text-base font-black text-emerald-600">₹{session.grandTotal}</span>
            </div>
            {session.utrNumber && (
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 font-bold">UTR Reference</span>
                <span className="font-mono font-bold text-slate-800">{session.utrNumber}</span>
              </div>
            )}
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-bold">UPI Account</span>
              <span className="font-mono text-slate-700 text-[11px]">{session.activeVpa}</span>
            </div>
            <div className="flex justify-between items-center text-xs pt-2 border-t border-slate-100">
              <span className="text-slate-500 font-bold">Timestamp</span>
              <span className="text-slate-700 text-[11px]">{new Date().toLocaleTimeString('en-IN')}</span>
            </div>
          </div>
        </div>

        <div className="pb-6 pt-8 space-y-2">
          <button
            onClick={() => router.push(`/menu?table=${tableNumber}`)}
            className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs rounded-2xl shadow-md transition-all active:scale-95"
          >
            Back to Restaurant Menu
          </button>
        </div>
      </div>
    );
  }

  // SCREEN 2: UNDER REVIEW / WAITING FOR CASHIER APPROVAL
  if (session.paymentStatus === 'under_review') {
    return (
      <div className="max-w-md mx-auto min-h-screen bg-slate-50 text-slate-900 p-5 flex flex-col justify-between">
        <div className="space-y-6 pt-6">
          <div className="w-20 h-20 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto shadow-inner relative animate-pulse">
            <Clock className="w-10 h-10" />
            <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-orange-500 text-white flex items-center justify-center text-xs font-black">
              1
            </span>
          </div>

          <div className="text-center space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 bg-amber-50 border border-amber-300 px-3 py-1 rounded-full">
              Payment Under Review
            </span>
            <h1 className="text-xl font-black text-slate-900 mt-2">
              Waiting for Cashier Confirmation...
            </h1>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              We received your UTR number. The billing counter is reviewing the bank notification.
            </p>
          </div>

          {/* Under Review Card */}
          <div className="bg-white rounded-3xl p-5 border border-amber-200 shadow-card space-y-3">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100 text-xs">
              <span className="text-slate-500 font-bold">Submitted UTR</span>
              <span className="font-mono font-black text-slate-900 tracking-wider">
                {session.utrNumber}
              </span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-bold">Bill Total</span>
              <span className="text-base font-black text-orange-600">₹{session.grandTotal}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-500 font-bold">Receiving UPI ID</span>
              <span className="font-mono text-slate-700 text-[11px]">{session.activeVpa}</span>
            </div>

            <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 flex items-center gap-2.5 text-xs text-amber-900">
              <div className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping shrink-0"></div>
              <p className="text-[11px] leading-tight">
                This page will <strong>automatically update</strong> as soon as the cashier taps approve.
              </p>
            </div>
          </div>
        </div>

        <div className="pb-6 pt-8 space-y-2">
          <button
            onClick={() => fetchSession()}
            className="w-full py-3 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-2xl shadow-sm transition-all flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
            <span>Check Approval Status</span>
          </button>
        </div>
      </div>
    );
  }

  // SCREEN 3: NORMAL CHECKOUT (UNPAID OR REJECTED)
  return (
    <div className="max-w-md mx-auto min-h-screen bg-slate-50 text-slate-900 pb-20 shadow-2xl relative">
      {/* Top Header */}
      <header className="bg-white border-b border-orange-100 px-4 py-3 sticky top-0 z-30 flex items-center justify-between">
        <button
          onClick={() => router.push(`/menu?table=${tableNumber}`)}
          className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 hover:text-slate-900"
          title="Back to menu"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="text-center">
          <span className="text-[10px] font-black uppercase tracking-wider text-orange-600">
            {session.restaurantName}
          </span>
          <h1 className="text-sm font-black text-slate-900">Table #{session.tableNumber} Checkout</h1>
        </div>

        {/* 10-Min Timer Badge */}
        <div className="flex items-center gap-1 bg-amber-50 border border-amber-200 text-amber-900 px-2 py-1 rounded-xl text-xs font-black">
          <Clock className="w-3 h-3 text-amber-600" />
          <span>{formattedTimer}</span>
        </div>
      </header>

      {/* Rejection Alert Banner if previously rejected */}
      {session.paymentStatus === 'rejected' && (
        <div className="mx-4 mt-3 bg-rose-50 border border-rose-200 text-rose-900 p-3 rounded-2xl flex items-start gap-2.5 text-xs animate-in fade-in">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">UTR Verification Failed</p>
            <p className="text-[11px] text-rose-700 mt-0.5">
              {session.rejectionReason || 'The reference number could not be matched. Please re-check and enter the correct 12-digit UTR.'}
            </p>
          </div>
        </div>
      )}

      {/* Bill Total & Itemized Breakdown */}
      <section className="px-4 mt-3">
        <div className="bg-white rounded-3xl p-4 border border-slate-200 shadow-card space-y-3">
          <div className="flex justify-between items-baseline">
            <span className="text-xs font-bold text-slate-500">Total Payable Amount</span>
            <span className="text-2xl font-black text-slate-900">₹{session.grandTotal}</span>
          </div>

          {/* Toggle Bill Breakdown */}
          <button
            onClick={() => setIsItemsExpanded(!isItemsExpanded)}
            className="w-full flex items-center justify-between text-xs text-orange-600 font-bold pt-2 border-t border-slate-100"
          >
            <span>
              {session.itemsAggregated.reduce((s, it) => s + it.quantity, 0)} Items Ordered
            </span>
            <span className="flex items-center gap-1 text-[11px]">
              {isItemsExpanded ? 'Hide Details' : 'View Bill Summary'}
              {isItemsExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </span>
          </button>

          {isItemsExpanded && (
            <div className="space-y-2 pt-2 border-t border-dashed border-slate-200 text-xs text-slate-600 animate-in fade-in">
              {session.itemsAggregated.map((item, idx) => (
                <div key={idx} className="flex justify-between">
                  <span>
                    {item.name} <strong className="text-slate-800">x{item.quantity}</strong>
                  </span>
                  <span className="font-bold text-slate-900">₹{item.amount}</span>
                </div>
              ))}
              <div className="flex justify-between text-[11px] text-slate-500 pt-2 border-t">
                <span>Item Subtotal</span>
                <span>₹{session.subtotal}</span>
              </div>
              <div className="flex justify-between text-[11px] text-slate-500">
                <span>GST (5%)</span>
                <span>₹{session.taxAmount}</span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* DYNAMIC UPI QR CODE SECTION */}
      <section className="px-4 mt-4">
        <div className="bg-gradient-to-b from-orange-50 to-white rounded-3xl p-5 border border-orange-200 shadow-card flex flex-col items-center text-center">
          <div className="flex items-center gap-1.5 bg-orange-100/80 text-orange-800 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider mb-3">
            <ShieldCheck className="w-3.5 h-3.5 text-orange-600" />
            <span>Dynamic UPI Payment QR</span>
          </div>

          {/* Scannable Canvas QR */}
          <div className="p-3 bg-white border-2 border-orange-500 rounded-2xl shadow-md mb-3">
            <QRCodeCanvas
              value={session.upiUri}
              size={180}
              level="H"
              includeMargin={false}
            />
          </div>

          <p className="text-xs font-black text-slate-900">
            Scan with any UPI app to pay exact ₹{session.grandTotal}
          </p>

          {/* VPA Address with Copy Button */}
          <div className="mt-2 flex items-center gap-1.5 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-xl text-xs text-slate-600">
            <span className="font-mono text-[11px] font-semibold">{session.activeVpa}</span>
            <button
              onClick={handleCopyVpa}
              className="text-orange-600 hover:text-orange-700 ml-1 p-0.5"
              title="Copy UPI ID"
            >
              {copiedVpa ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </section>

      {/* DIRECT MOBILE UPI APP INTENT BUTTONS */}
      <section className="px-4 mt-4 space-y-2">
        <p className="text-xs font-extrabold text-slate-500 uppercase tracking-wider px-1">
          Or Tap to Pay Directly on Mobile:
        </p>

        <div className="grid grid-cols-2 gap-2">
          {/* Universal UPI Deep Link */}
          <a
            href={session.upiUri}
            className="py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs rounded-xl shadow-sm flex items-center justify-center gap-1.5 transition-all active:scale-95 text-center col-span-2"
          >
            <Smartphone className="w-3.5 h-3.5 text-orange-400" />
            <span>Pay via Any Installed UPI App</span>
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </a>

          {/* GPay Deep Link */}
          <a
            href={session.upiUri}
            className="py-2.5 px-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 font-extrabold text-xs rounded-xl shadow-sm flex items-center justify-center gap-1.5 transition-all active:scale-95"
          >
            <span className="w-2 h-2 rounded-full bg-blue-500"></span>
            <span>Google Pay</span>
          </a>

          {/* PhonePe Deep Link */}
          <a
            href={session.upiUri}
            className="py-2.5 px-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 font-extrabold text-xs rounded-xl shadow-sm flex items-center justify-center gap-1.5 transition-all active:scale-95"
          >
            <span className="w-2 h-2 rounded-full bg-purple-600"></span>
            <span>PhonePe</span>
          </a>
        </div>
      </section>

      {/* UTR / UPI REFERENCE NUMBER SUBMISSION */}
      <section className="px-4 mt-5">
        <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-card">
          <div className="flex items-center gap-2 mb-2">
            <span className="w-5 h-5 rounded-full bg-orange-500 text-white text-[11px] font-black flex items-center justify-center">
              2
            </span>
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
              Submit UTR for Verification
            </h3>
          </div>

          <p className="text-[11px] text-slate-500 mb-3 leading-relaxed">
            After completing payment in your UPI app, enter the <strong>12-digit UTR / UPI Ref No.</strong> below to notify the counter.
          </p>

          <form onSubmit={handleSubmitUtr} className="space-y-3">
            <div>
              <input
                type="text"
                maxLength={12}
                value={utrInput}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '');
                  setUtrInput(val);
                  setUtrError(null);
                }}
                placeholder="e.g. 432198765432"
                className="w-full text-center tracking-[0.25em] text-lg font-mono font-black py-3 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"
              />
              <div className="flex justify-between items-center text-[10px] text-slate-400 mt-1 px-1">
                <span>Must be exactly 12 digits</span>
                <span>{utrInput.length}/12</span>
              </div>
            </div>

            {utrError && (
              <p className="text-xs font-bold text-rose-600 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" /> {utrError}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmittingUtr || utrInput.length !== 12}
              className="w-full py-3.5 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-black text-xs rounded-2xl shadow-pop flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50"
            >
              {isSubmittingUtr ? (
                <span>Submitting to Cashier...</span>
              ) : (
                <>
                  <span>Submit UTR for Verification</span>
                  <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                </>
              )}
            </button>
          </form>

          {/* Help Info Box */}
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-2 text-[11px] text-slate-400">
            <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Check your UPI payment receipt screen for "UPI Ref No" or "UTR".</span>
          </div>
        </div>
      </section>
    </div>
  );
}
