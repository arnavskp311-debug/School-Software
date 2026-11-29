'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  UtensilsCrossed,
  ChefHat,
  QrCode,
  Smartphone,
  Receipt,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Wifi,
  Copy,
} from 'lucide-react';

export default function HomePage() {
  const [lanInfo, setLanInfo] = useState<{ ip: string; port: number; baseUrl: string }>({
    ip: 'localhost',
    port: 3000,
    baseUrl: 'http://localhost:3000',
  });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/api/network-info')
      .then((res) => res.json())
      .then((json) => {
        if (json.success) setLanInfo(json.data);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 via-white to-slate-50 text-slate-900 flex flex-col justify-between">
      {/* HEADER NAVBAR */}
      <header className="max-w-6xl w-full mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-500 flex items-center justify-center text-white shadow-pop">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight text-slate-900">Hotel Annpurna</h1>
            <p className="text-xs font-semibold text-orange-600">100% Offline LAN POS & QR System</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin"
            className="text-xs font-extrabold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 px-4 py-2 rounded-xl transition-all shadow-sm"
          >
            Admin POS (PIN: 1234)
          </Link>
          <Link
            href="/menu?table=1"
            className="text-xs font-extrabold text-white bg-orange-600 hover:bg-orange-700 px-4 py-2 rounded-xl transition-all shadow-pop"
          >
            Launch Menu Demo
          </Link>
        </div>
      </header>

      {/* HERO SECTION */}
      <main className="max-w-5xl w-full mx-auto px-6 py-8 flex-1 flex flex-col items-center justify-center text-center">
        {/* Offline LAN Badge */}
        <div className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 px-3.5 py-1.5 rounded-full text-xs font-black mb-4 shadow-sm">
          <Wifi className="w-3.5 h-3.5 text-emerald-600" />
          <span>Local Network Server Active • LAN IP: {lanInfo.ip}:{lanInfo.port}</span>
        </div>

        <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight max-w-3xl leading-[1.15]">
          100% Offline Local POS with{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-600 to-amber-600">
            Wi-Fi QR Menus & SQLite
          </span>
        </h2>

        <p className="mt-4 text-base sm:text-lg text-slate-600 max-w-2xl font-medium">
          Runs on your restaurant laptop with zero internet required. Customer phones connect over local Wi-Fi, order from printable standees, and pay via dynamic UPI QR.
        </p>

        {/* LAN URL BOX FOR PHONES */}
        <div className="mt-6 bg-slate-900 text-white rounded-2xl p-4 max-w-md w-full border border-slate-800 shadow-xl flex items-center justify-between gap-3 text-left">
          <div className="overflow-hidden">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Wi-Fi Customer Link:</p>
            <p className="text-xs font-mono font-black text-orange-400 truncate">
              {lanInfo.baseUrl}/menu?table=1
            </p>
          </div>
          <button
            onClick={() => {
              navigator.clipboard.writeText(`${lanInfo.baseUrl}/menu?table=1`);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
            className="shrink-0 text-xs font-extrabold bg-orange-600 hover:bg-orange-500 text-white px-3 py-1.5 rounded-xl transition-all active:scale-95 flex items-center gap-1"
          >
            <Copy className="w-3 h-3" />
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        {/* DUAL ACTION CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-4xl mt-8 text-left">
          {/* Card 1: Customer Digital QR Menu */}
          <div className="bg-white rounded-3xl p-7 border border-orange-100 shadow-elevated flex flex-col justify-between hover:border-orange-300 transition-all duration-200 group">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-orange-500/10 text-orange-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                <Smartphone className="w-6 h-6" />
              </div>

              <span className="text-[10px] font-black uppercase tracking-widest text-orange-600">
                Customer View (Wi-Fi Phone)
              </span>
              <h3 className="text-2xl font-black text-slate-900 mt-1">Digital QR Menu</h3>

              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Mobile-optimized menu with instant search, category filters, cooking instructions, live order status banner (SSE synced), and running table bill.
              </p>

              <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-bold text-slate-600">
                <span className="bg-slate-100 px-2.5 py-1 rounded-lg">✓ Tables 1–10</span>
                <span className="bg-slate-100 px-2.5 py-1 rounded-lg">✓ Call Waiter</span>
                <span className="bg-slate-100 px-2.5 py-1 rounded-lg">✓ Request Bill</span>
              </div>
            </div>

            <div className="mt-8 pt-5 border-t border-slate-100">
              <Link
                href="/menu?table=1"
                className="w-full py-3.5 bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white font-black text-sm rounded-2xl shadow-pop flex items-center justify-center gap-2 transition-all active:scale-95"
              >
                <span>Launch Table 1 Menu</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Card 2: Restaurant POS & Live KOT */}
          <div className="bg-slate-900 text-white rounded-3xl p-7 border border-slate-800 shadow-2xl flex flex-col justify-between hover:border-slate-700 transition-all duration-200 group">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-white/10 text-amber-400 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                <ChefHat className="w-6 h-6" />
              </div>

              <span className="text-[10px] font-black uppercase tracking-widest text-amber-400">
                Offline Terminal (Laptop/PC)
              </span>
              <h3 className="text-2xl font-black text-white mt-1">Admin POS & Live KOT</h3>

              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                Protected by 4-digit PIN lock. Features live table floor grid, audio chimes, SQLite data persistence, thermal receipt printing, Excel/Tally sales export, and daily JSON backups.
              </p>

              <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-bold text-slate-300">
                <span className="bg-slate-800 px-2.5 py-1 rounded-lg">✓ SQLite DB</span>
                <span className="bg-slate-800 px-2.5 py-1 rounded-lg">✓ UPI Settlement</span>
                <span className="bg-slate-800 px-2.5 py-1 rounded-lg">✓ Excel/Tally CSV</span>
              </div>
            </div>

            <div className="mt-8 pt-5 border-t border-slate-800">
              <Link
                href="/admin"
                className="w-full py-3.5 bg-slate-800 hover:bg-slate-700 text-white font-black text-sm rounded-2xl border border-slate-700 flex items-center justify-center gap-2 transition-all active:scale-95 shadow-sm"
              >
                <span>Enter Admin Console (PIN: 1234)</span>
                <ArrowRight className="w-4 h-4 text-amber-400" />
              </Link>
            </div>
          </div>
        </div>

        {/* FEATURE BULLETS */}
        <div className="mt-12 grid grid-cols-2 sm:grid-cols-4 gap-6 max-w-4xl text-left border-t border-slate-200 pt-6 w-full">
          <div>
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> SQLite Database
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              Protected in <code className="text-orange-600 font-bold">data/restaurant.db</code> with WAL crash resilience.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Wifi className="w-4 h-4 text-purple-600" /> LAN Auto-Detect
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              Table QR codes automatically point to laptop Wi-Fi IP for direct scanning.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <ChefHat className="w-4 h-4 text-blue-600" /> Offline Real-Time
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              Server-Sent Events stream orders instantly to kitchen with sound chimes.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Receipt className="w-4 h-4 text-orange-600" /> Reports & Backup
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              1-click Excel/Tally CSV sales reports and daily JSON database snapshots.
            </p>
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-slate-200 bg-white/70 py-6 text-center text-xs text-slate-500">
        <p className="font-semibold">
          Hotel Annpurna LAN POS System • 100% Offline Local Network Architecture
        </p>
      </footer>
    </div>
  );
}
