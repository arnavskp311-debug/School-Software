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
} from 'lucide-react';

export default function HomePage() {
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
            <p className="text-xs font-semibold text-orange-600">QR-RMS • Digital Dining & POS System</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin"
            className="text-xs font-extrabold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 px-4 py-2 rounded-xl transition-all shadow-sm"
          >
            Admin POS Login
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
      <main className="max-w-5xl w-full mx-auto px-6 py-10 flex-1 flex flex-col items-center justify-center text-center">
        <div className="inline-flex items-center gap-2 bg-orange-100 border border-orange-200 text-orange-800 px-3.5 py-1.5 rounded-full text-xs font-black mb-6">
          <Sparkles className="w-3.5 h-3.5 text-orange-600" />
          <span>Production-Grade Restaurant QR & Live POS Suite</span>
        </div>

        <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight max-w-3xl leading-[1.15]">
          Supercharge Your Restaurant with{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-600 to-amber-600">
            Instant QR Menus & Live KOT
          </span>
        </h2>

        <p className="mt-4 text-base sm:text-lg text-slate-600 max-w-2xl font-medium">
          Dine-in customers scan printable QR standees, browse appetizing Indian cuisine, customize orders, and settle bills via dynamic UPI deep links in real time.
        </p>

        {/* DUAL ACTION CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-4xl mt-12 text-left">
          {/* Card 1: Customer Digital QR Menu */}
          <div className="bg-white rounded-3xl p-7 border border-orange-100 shadow-elevated flex flex-col justify-between hover:border-orange-300 transition-all duration-200 group">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-orange-500/10 text-orange-600 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
                <Smartphone className="w-6 h-6" />
              </div>

              <span className="text-[10px] font-black uppercase tracking-widest text-orange-600">
                Customer Perspective
              </span>
              <h3 className="text-2xl font-black text-slate-900 mt-1">Digital QR Menu</h3>

              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Mobile-first digital menu with live search, category pills (Starters, Mains, Naans, Beverages, Desserts), Veg-only filter, stepper cart, cooking instructions, and live order status tracker.
              </p>

              <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-bold text-slate-600">
                <span className="bg-slate-100 px-2.5 py-1 rounded-lg">✓ Table 1 to 10</span>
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
                Staff & Kitchen Console
              </span>
              <h3 className="text-2xl font-black text-white mt-1">Admin POS & Live KOT</h3>

              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                Desktop-first POS console: 10-table floor grid, incoming order tickets with Web Audio chimes, 1-click status progression, menu pricing controls, standee QR exporter, and dynamic UPI bill generator.
              </p>

              <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-bold text-slate-300">
                <span className="bg-slate-800 px-2.5 py-1 rounded-lg">✓ Floor Grid</span>
                <span className="bg-slate-800 px-2.5 py-1 rounded-lg">✓ UPI Deep Links</span>
                <span className="bg-slate-800 px-2.5 py-1 rounded-lg">✓ Audio Chimes</span>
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
        <div className="mt-14 grid grid-cols-2 sm:grid-cols-4 gap-6 max-w-4xl text-left border-t border-slate-200 pt-8 w-full">
          <div>
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Persistent Store
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              Survives reloads with atomic file storage in <code className="text-orange-600">data/db.json</code>.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Receipt className="w-4 h-4 text-purple-600" /> Dynamic UPI Bills
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              Exact UPI link with 5% GST and instant QR scan for any UPI app.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <ChefHat className="w-4 h-4 text-blue-600" /> Live Kitchen KOT
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              Auto-polled chef queue with Web Audio synthesizers and thermal receipt printing.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <QrCode className="w-4 h-4 text-orange-600" /> Standee Generator
            </h4>
            <p className="text-xs text-slate-500 mt-1">
              Instant PNG canvas export and batch printing for acrylic table standees.
            </p>
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-slate-200 bg-white/70 py-6 text-center text-xs text-slate-500">
        <p className="font-semibold">
          Hotel Annpurna Digital QR-RMS • Built with Next.js App Router, Tailwind CSS & TypeScript
        </p>
      </footer>
    </div>
  );
}
