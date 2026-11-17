'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  Flame,
  Search,
  ShoppingBag,
  Plus,
  Minus,
  Star,
  Sparkles,
  ArrowRight,
  X,
  KeyRound,
  Utensils,
  ChefHat,
  Bell,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Heart,
  SlidersHorizontal,
  ChevronDown,
} from 'lucide-react';
import ParticleCanvas from '@/components/ParticleCanvas';
import FlyingFoodStream from '@/components/FlyingFoodStream';
import ScrollMorphShowcase from '@/components/ScrollMorphShowcase';
import CustomerProfileModal, { CustomerProfile } from '@/components/CustomerProfileModal';
import { sound } from '@/lib/sound';

interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  priceInr: number;
  isVeg: boolean;
  isAvailable: boolean;
  imageUrl: string | null;
}

interface MenuCategory {
  id: string;
  name: string;
  sortOrder: number;
  items: MenuItem[];
}

interface CartItem {
  menuItemId: string;
  item: MenuItem;
  quantity: number;
  notes: string;
}

export default function RestaurantHomePage() {
  const router = useRouter();
  const [selectedTable, setSelectedTable] = useState('T01');
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters (McDelivery Section & Dietary Navigation)
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [dietFilter, setDietFilter] = useState<'ALL' | 'VEG' | 'NON_VEG'>('ALL');

  // Cart
  const [cart, setCart] = useState<Map<string, CartItem>>(new Map());
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Profile
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile | null>(null);

  // Scroll Progress
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 100, damping: 30, restDelta: 0.001 });

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
  const tableList = ['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08'];

  // Fast Initial Cache Load (0ms instant render - zero lag!)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('qr_rms_customer_profile');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          setCustomerProfile(parsed);
          if (parsed.dietPreference === 'VEG') {
            setDietFilter('VEG');
          } else if (parsed.dietPreference === 'NON_VEG') {
            setDietFilter('NON_VEG');
          }
        } catch (e) {}
      }

      // Restore cached menu immediately so screen never freezes or waits
      const cachedMenu = localStorage.getItem('qr_rms_menu_cache');
      if (cachedMenu) {
        try {
          const parsed = JSON.parse(cachedMenu);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setCategories(parsed);
            setLoading(false);
          }
        } catch (e) {}
      }
    }
  }, []);

  // Background Data Revalidation (Non-blocking, silky smooth)
  useEffect(() => {
    let isMounted = true;
    async function fetchMenu() {
      try {
        const res = await fetch(`${API_URL}/api/menu?table=${selectedTable}`);
        const data = await res.json();
        if (isMounted && res.ok && data.categories) {
          setCategories(data.categories);
          if (typeof window !== 'undefined') {
            localStorage.setItem('qr_rms_menu_cache', JSON.stringify(data.categories));
          }
        }
      } catch (err) {
        console.error('Failed to load menu on home screen:', err);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchMenu();
    return () => {
      isMounted = false;
    };
  }, [selectedTable, API_URL]);

  // Cart actions
  const addToCart = (item: MenuItem) => {
    sound.playTap();
    setCart((prev) => {
      const next = new Map(prev);
      const existing = next.get(item.id);
      if (existing) {
        next.set(item.id, { ...existing, quantity: existing.quantity + 1 });
      } else {
        const defaultNote = customerProfile?.defaultNote || '';
        next.set(item.id, { menuItemId: item.id, item, quantity: 1, notes: defaultNote });
      }
      return next;
    });
  };

  const removeFromCart = (itemId: string) => {
    sound.playTap();
    setCart((prev) => {
      const next = new Map(prev);
      const existing = next.get(itemId);
      if (!existing) return prev;
      if (existing.quantity <= 1) {
        next.delete(itemId);
      } else {
        next.set(itemId, { ...existing, quantity: existing.quantity - 1 });
      }
      return next;
    });
  };

  const updateItemNotes = (itemId: string, notes: string) => {
    setCart((prev) => {
      const next = new Map(prev);
      const existing = next.get(itemId);
      if (existing) {
        next.set(itemId, { ...existing, notes });
      }
      return next;
    });
  };

  const totalItemCount = useMemo(() => {
    let count = 0;
    cart.forEach((val) => (count += val.quantity));
    return count;
  }, [cart]);

  const totalAmount = useMemo(() => {
    let sum = 0;
    cart.forEach((val) => (sum += val.quantity * val.item.priceInr));
    return sum;
  }, [cart]);

  // Helper to get vibrant icons for each McDelivery section
  const getCategoryEmoji = (name: string) => {
    const n = name.toLowerCase();
    if (n.includes('meals') || n.includes('combos')) return '🔥';
    if (n.includes('veg') && n.includes('burger')) return '🍔';
    if (n.includes('non-veg') || n.includes('chicken') || n.includes('fish')) return '🍗';
    if (n.includes('fries') || n.includes('nuggets') || n.includes('sides')) return '🍟';
    if (n.includes('mccafé') || n.includes('beverage') || n.includes('coffee') || n.includes('shake')) return '☕';
    if (n.includes('dessert') || n.includes('soft serve') || n.includes('sundae')) return '🍦';
    if (n.includes('tandoor') || n.includes('heritage') || n.includes('rasoi')) return '👑';
    return '🍽️';
  };

  // Smooth Section Jump (McDelivery UX)
  const scrollToSection = (catId: string) => {
    sound.playTap();
    setSelectedCategory('ALL');
    setTimeout(() => {
      const el = document.getElementById(`section-${catId}`);
      if (el) {
        const offset = 135;
        const bodyRect = document.body.getBoundingClientRect().top;
        const elementRect = el.getBoundingClientRect().top;
        const elementPosition = elementRect - bodyRect;
        const offsetPosition = elementPosition - offset;
        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth',
        });
      }
    }, 40);
  };

  // Filtered menu (Optimized memory search with McDelivery section-wise filtering)
  const filteredCategories = useMemo(() => {
    return categories
      .map((cat) => {
        let items = cat.items;
        if (dietFilter === 'VEG') {
          items = items.filter((i) => i.isVeg);
        } else if (dietFilter === 'NON_VEG') {
          items = items.filter((i) => !i.isVeg);
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          items = items.filter(
            (i) => i.name.toLowerCase().includes(q) || (i.description && i.description.toLowerCase().includes(q))
          );
        }
        return { ...cat, items };
      })
      .filter((cat) => {
        if (selectedCategory !== 'ALL' && cat.id !== selectedCategory) return false;
        return cat.items.length > 0;
      });
  }, [categories, selectedCategory, dietFilter, searchQuery]);

  // Submit Order directly to Kitchen
  const handlePlaceOrder = async () => {
    if (cart.size === 0) return;

    try {
      setIsSubmitting(true);
      const idempotencyKey = `req_${selectedTable}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

      const orderPayload = {
        tableToken: selectedTable,
        idempotencyKey,
        items: Array.from(cart.values()).map((ci) => {
          let itemNote = ci.notes || '';
          if (customerProfile?.name) {
            itemNote = `[${customerProfile.name}] ${itemNote}`.trim();
          }
          return {
            menuItemId: ci.menuItemId,
            quantity: ci.quantity,
            notes: itemNote || null,
          };
        }),
      };

      const res = await fetch(`${API_URL}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Order submission failed.');
      }

      confetti({
        particleCount: 100,
        spread: 80,
        origin: { y: 0.65 },
        colors: ['#DA291C', '#FFC72C', '#FF6B00', '#10B981'],
      });

      setCart(new Map());
      setIsCartOpen(false);
      router.push(`/order/${data.order.id}`);
    } catch (err: any) {
      alert(`Order Failed: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#080607] text-white selection:bg-brand-red selection:text-white overflow-x-hidden">
      {/* 3D Tandoor Particle Embers */}
      <ParticleCanvas />

      {/* Top Scroll Indicator */}
      <motion.div
        style={{ scaleX }}
        className="fixed top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-brand-red via-brand-yellow to-brand-orange origin-left z-50 shadow-[0_0_15px_#DA291C]"
      />

      {/* Atmospheric Glow Mesh Orbs */}
      <div className="pointer-events-none fixed -top-40 left-1/4 w-[600px] h-[600px] rounded-full bg-brand-red/20 blur-[160px]" />
      <div className="pointer-events-none fixed top-1/2 -right-40 w-[500px] h-[500px] rounded-full bg-brand-orange/15 blur-[160px]" />

      {/* Announcement Live Banner */}
      <div className="relative z-30 bg-gradient-to-r from-brand-red via-brand-orange to-brand-red text-white py-1.5 px-4 text-center text-[11px] font-black uppercase tracking-wider border-b border-white/20 flex items-center justify-center gap-2">
        <span className="w-2 h-2 rounded-full bg-brand-yellow animate-ping" />
        <span>Royal Rasoi Flagship Dine-In • Connaught Place, New Delhi • Fresh Clay-Oven Specials Active</span>
      </div>

      {/* Main Header */}
      <header className="sticky top-0 z-40 bg-black/85 backdrop-blur-xl border-b border-white/10 px-4 sm:px-8 py-3.5 shadow-lg">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-11 h-11 rounded-2xl bg-brand-red flex items-center justify-center text-white border border-white/20 shadow-[0_0_20px_rgba(218,41,28,0.5)] group-hover:scale-105 transition-transform">
              <Flame className="w-6 h-6 fill-brand-yellow stroke-brand-yellow" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-xl tracking-tight uppercase leading-none">Royal Rasoi</span>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-brand-yellow text-black border border-black shadow-sm">
                  DINE-IN
                </span>
              </div>
              <p className="text-[10px] font-semibold text-white/50 mt-0.5">Authentic Clay Tandoor & Mughlai</p>
            </div>
          </Link>

          {/* Center / Right Header: Table Selector & Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Table Number Selector Dropdown */}
            <div className="flex items-center gap-1.5 bg-white/10 border border-white/15 px-3 py-1.5 rounded-2xl backdrop-blur-md">
              <span className="text-[10px] font-black uppercase text-brand-yellow">Table:</span>
              <select
                value={selectedTable}
                onChange={(e) => {
                  sound.playTap();
                  setSelectedTable(e.target.value);
                }}
                className="bg-transparent font-black text-xs text-white focus:outline-none cursor-pointer"
              >
                {tableList.map((t) => (
                  <option key={t} value={t} className="bg-neutral-900 text-white font-bold">
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {/* Customer Profile Pill Button */}
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                sound.playTap();
                setIsProfileOpen(true);
              }}
              className="px-3 py-1.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-black uppercase flex items-center gap-1.5 transition-colors"
              title="My Foodie Taste & Spice Profile"
            >
              <span>{customerProfile?.avatarEmoji || '👤'}</span>
              <span className="hidden md:inline text-[11px]">
                {customerProfile?.name ? customerProfile.name.split(' ')[0] : 'My Profile'}
              </span>
            </motion.button>

            {/* Staff Login Priority Shortcut */}
            <Link
              href="/login"
              onClick={() => sound.playTap()}
              className="px-3.5 py-1.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-black uppercase flex items-center gap-1.5 transition-colors text-white/90 hover:text-white"
              title="Staff Terminal Login"
            >
              <KeyRound className="w-3.5 h-3.5 text-brand-yellow" />
              <span className="hidden sm:inline">Staff Login</span>
            </Link>

            {/* Tray Cart Floating Pill in Header */}
            {totalItemCount > 0 && (
              <motion.button
                whileTap={{ scale: 0.93 }}
                onClick={() => setIsCartOpen(true)}
                className="px-3.5 py-1.5 rounded-2xl bg-brand-red text-white font-black text-xs uppercase flex items-center gap-1.5 shadow-[0_0_15px_rgba(218,41,28,0.7)] border border-white/30"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{totalItemCount}</span>
              </motion.button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative z-20 max-w-7xl mx-auto px-4 sm:px-8 pt-8 pb-4 text-center">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-yellow/15 border border-brand-yellow/30 text-brand-yellow font-black text-xs uppercase tracking-wider mb-3 shadow-sm backdrop-blur-md"
        >
          <Sparkles className="w-4 h-4 text-brand-orange" />
          Dine-In Table {selectedTable} • Instant Kitchen Routing
        </motion.div>

        <h1 className="text-4xl sm:text-6xl md:text-7xl font-black uppercase tracking-tight leading-none mb-3">
          CHARRED HOT. <br />
          <span className="bg-gradient-to-r from-brand-red via-brand-yellow to-brand-orange bg-clip-text text-transparent">
            SERVED AT YOUR TABLE.
          </span>
        </h1>

        <p className="text-xs sm:text-base font-medium text-white/70 max-w-2xl mx-auto mb-6">
          Browse the fresh menu below, customize cooking notes, and tap order. Your ticket chimes directly on Head Chef Sanjeev&apos;s kitchen display in seconds.
        </p>

        {/* Real Restaurant Trust Badges (Removed all developer jargon) */}
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6 text-xs font-bold text-white/80 mb-6">
          <div className="flex items-center gap-2 bg-white/5 border border-white/10 px-3.5 py-1.5 rounded-full backdrop-blur-sm">
            <span className="text-brand-yellow font-black">🔥</span>
            <span>Clay Tandoor Fresh</span>
          </div>
          <div className="flex items-center gap-2 bg-white/5 border border-white/10 px-3.5 py-1.5 rounded-full backdrop-blur-sm">
            <span className="text-emerald-400 font-black">🌿</span>
            <span>100% Desi Ghee & Spices</span>
          </div>
          <div className="flex items-center gap-2 bg-white/5 border border-white/10 px-3.5 py-1.5 rounded-full backdrop-blur-sm">
            <span className="text-amber-400 font-black">⭐</span>
            <span>4.9/5 Rating (2,400+ Diners)</span>
          </div>
          <div className="flex items-center gap-2 bg-white/5 border border-white/10 px-3.5 py-1.5 rounded-full backdrop-blur-sm">
            <span className="text-brand-orange font-black">⏱️</span>
            <span>Zero Waiter Order Delays</span>
          </div>
        </div>
      </section>

      {/* FLYING 3D FOOD ITEMS STREAM (Left to Right continuous marquee) */}
      <section className="relative z-20 py-2 mb-6">
        <div className="max-w-7xl mx-auto px-4 mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-black uppercase text-brand-yellow tracking-wider">
            <Flame className="w-4 h-4 fill-brand-yellow" />
            <span>Chef Sanjeev&apos;s Signature Highlights (Floating Stream):</span>
          </div>
          <span className="text-[10px] font-bold text-white/40 uppercase hidden sm:inline">
            Hover to Pause • Tap to Jump
          </span>
        </div>
        <FlyingFoodStream
          onSelectDish={(name) => {
            setSearchQuery(name);
            const el = document.getElementById('menu-catalog');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }}
        />
      </section>

      {/* 3D SCROLL-DRIVEN DISH MORPH SHOWCASE */}
      <section className="relative z-20 mb-8">
        <ScrollMorphShowcase
          onQuickAddDish={(dishName, price) => {
            let foundItem: MenuItem | undefined;
            for (const cat of categories) {
              foundItem = cat.items.find(
                (i) => i.name.toLowerCase().includes(dishName.toLowerCase()) || dishName.toLowerCase().includes(i.name.toLowerCase())
              );
              if (foundItem) break;
            }
            if (foundItem) {
              addToCart(foundItem);
            } else {
              addToCart({
                id: `dish-${dishName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
                name: dishName,
                description: 'Chef Sanjeev Flagship Charcoal Special',
                priceInr: price,
                isVeg: !dishName.toLowerCase().includes('chicken') && !dishName.toLowerCase().includes('mutton'),
                isAvailable: true,
                imageUrl: null,
              });
            }
          }}
        />
      </section>

      {/* FULL INTERACTIVE MENU DIRECTLY ON HOME SCREEN */}
      <section id="menu-catalog" className="relative z-20 max-w-7xl mx-auto px-4 sm:px-8 pb-32">
        {/* Menu Controls: Search, Dietary Mode, and Category Chips */}
        <div className="sticky top-16 z-30 bg-[#080607]/95 backdrop-blur-xl pt-4 pb-4 border-b border-white/10 mb-8">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 mb-4">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
              <input
                type="text"
                placeholder="Search dishes (Tikka, Butter Chicken, Dal Makhani)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-white/10 border border-white/15 text-xs font-bold text-white placeholder:text-white/40 focus:outline-none focus:border-brand-yellow shadow-inner"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-white/50 hover:text-white"
                >
                  Clear
                </button>
              )}
            </div>

            {/* McDelivery 3-Mode Dietary Switcher & Profile Shortcut */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsProfileOpen(true)}
                className="px-3.5 py-2 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-black uppercase text-brand-yellow flex items-center gap-1.5"
                title="My Foodie Profile"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-brand-orange" />
                <span>Spice: {customerProfile?.spiceLevel || 'Medium'}</span>
              </button>

              {/* McDelivery Dietary Filter Pills */}
              <div className="flex items-center gap-1 bg-white/10 p-1 rounded-2xl border border-white/15">
                <button
                  onClick={() => {
                    sound.playTap();
                    setDietFilter('ALL');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase transition-all ${
                    dietFilter === 'ALL'
                      ? 'bg-brand-red text-white shadow-sm'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  All
                </button>
                <button
                  onClick={() => {
                    sound.playTap();
                    setDietFilter('VEG');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase flex items-center gap-1.5 transition-all ${
                    dietFilter === 'VEG'
                      ? 'bg-emerald-600 text-white shadow-[0_0_12px_rgba(16,185,129,0.5)]'
                      : 'text-emerald-400 hover:text-white'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-400 border border-white" />
                  Veg
                </button>
                <button
                  onClick={() => {
                    sound.playTap();
                    setDietFilter('NON_VEG');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase flex items-center gap-1.5 transition-all ${
                    dietFilter === 'NON_VEG'
                      ? 'bg-red-700 text-white shadow-[0_0_12px_rgba(220,38,38,0.5)]'
                      : 'text-red-400 hover:text-white'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-red-500 border border-white" />
                  Non-Veg
                </button>
              </div>
            </div>
          </div>

          {/* McDelivery Section-Wise Sticky Horizontal Navigation Bar */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              onClick={() => {
                sound.playTap();
                setSelectedCategory('ALL');
              }}
              className={`px-4 py-2 rounded-2xl text-xs font-black uppercase tracking-tight shrink-0 border-2 transition-transform ${
                selectedCategory === 'ALL'
                  ? 'bg-brand-red text-white border-white/30 shadow-[0_0_15px_rgba(218,41,28,0.5)] scale-105'
                  : 'bg-white/10 text-white/70 border-white/10 hover:bg-white/15'
              }`}
            >
              All Sections ({categories.reduce((acc, c) => acc + c.items.length, 0)})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => scrollToSection(cat.id)}
                className={`px-4 py-2 rounded-2xl text-xs font-black uppercase tracking-tight shrink-0 border-2 transition-transform flex items-center gap-1.5 ${
                  selectedCategory === cat.id
                    ? 'bg-brand-yellow text-black border-black shadow-[0_0_15px_rgba(255,199,44,0.5)] scale-105'
                    : 'bg-white/10 text-white/70 border-white/10 hover:bg-white/15'
                }`}
              >
                <span>{getCategoryEmoji(cat.name)}</span>
                <span>{cat.name}</span>
                <span className="text-[10px] opacity-70">({cat.items.length})</span>
              </button>
            ))}
          </div>
        </div>

        {/* Live Menu Catalog Grid (Zero Lag with McDelivery Skeletons) */}
        {loading && categories.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div key={n} className="rounded-3xl bg-white/[0.05] p-4 border border-white/10 animate-pulse">
                <div className="w-full h-44 rounded-2xl bg-white/10 mb-3.5" />
                <div className="w-2/3 h-5 rounded-lg bg-white/15 mb-2" />
                <div className="w-full h-3 rounded bg-white/10 mb-1" />
                <div className="w-4/5 h-3 rounded bg-white/10 mb-4" />
                <div className="flex justify-between items-center pt-2 border-t border-white/10">
                  <div className="w-16 h-5 rounded bg-white/15" />
                  <div className="w-20 h-8 rounded-xl bg-white/15" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-12">
            {filteredCategories.map((category) => (
              <section key={category.id} id={`section-${category.id}`} className="scroll-mt-36">
                {/* McDelivery Section Header */}
                <div className="flex items-center justify-between gap-3 mb-5 border-b border-white/10 pb-3">
                  <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white flex items-center gap-2">
                    <span className="text-2xl">{getCategoryEmoji(category.name)}</span>
                    <span>{category.name}</span>
                  </h2>
                  <span className="px-3 py-1 rounded-full text-xs font-black bg-white/10 text-brand-yellow border border-white/10">
                    {category.items.length} items
                  </span>
                </div>

                {/* Dishes 3D Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {category.items.map((item) => {
                    const cartItem = cart.get(item.id);
                    const qty = cartItem?.quantity || 0;

                    return (
                      <motion.div
                        key={item.id}
                        layout
                        whileHover={{ y: -6, scale: 1.02 }}
                        transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                        className={`rounded-3xl bg-gradient-to-b from-white/[0.10] to-white/[0.03] p-4 border-2 border-white/15 shadow-[0_15px_35px_rgba(0,0,0,0.6)] backdrop-blur-xl flex flex-col justify-between hover:border-brand-yellow/60 transition-all ${
                          !item.isAvailable ? 'opacity-40 grayscale' : ''
                        }`}
                      >
                        <div>
                          {/* Dish Image with High-Res Aspect */}
                          <div className="relative w-full h-44 rounded-2xl overflow-hidden mb-3.5 border border-white/15 shadow-md bg-neutral-900">
                            {item.imageUrl ? (
                              <Image
                                src={item.imageUrl}
                                alt={item.name}
                                fill
                                sizes="(max-width: 768px) 100vw, 300px"
                                className="object-cover group-hover:scale-105 transition-transform duration-500"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs font-bold text-white/30">
                                Fresh Dish
                              </div>
                            )}

                            {/* Veg / Non-Veg Badge */}
                            <div className="absolute top-2.5 left-2.5 bg-black/75 backdrop-blur-md p-1.5 rounded-lg border border-white/20">
                              <span className={item.isVeg ? 'veg-badge' : 'nonveg-badge'} />
                            </div>

                            {/* Rating Star Badge */}
                            <div className="absolute top-2.5 right-2.5 bg-black/75 backdrop-blur-md px-2 py-0.5 rounded-lg border border-white/20 text-[10px] font-black text-brand-yellow flex items-center gap-1">
                              <Star className="w-3 h-3 fill-brand-yellow text-brand-yellow" /> 4.9
                            </div>
                          </div>

                          {/* Title & Price */}
                          <div className="flex items-start justify-between gap-2 mb-1.5">
                            <h3 className="font-black text-base text-white uppercase leading-snug line-clamp-1">
                              {item.name}
                            </h3>
                            <span className="text-base font-black text-brand-yellow shrink-0">
                              ₹{item.priceInr}
                            </span>
                          </div>

                          {/* Description */}
                          {item.description && (
                            <p className="text-xs text-white/60 font-medium line-clamp-2 leading-relaxed mb-3">
                              {item.description}
                            </p>
                          )}
                        </div>

                        {/* Bottom Action Area */}
                        <div>
                          {!item.isAvailable ? (
                            <div className="py-2 text-center bg-white/10 text-white/50 rounded-2xl text-xs font-black uppercase border border-white/10">
                              Sold Out For Today
                            </div>
                          ) : qty === 0 ? (
                            <motion.button
                              whileTap={{ scale: 0.94 }}
                              onClick={() => addToCart(item)}
                              className="w-full py-2.5 rounded-2xl bg-gradient-to-r from-brand-red to-brand-orange hover:from-brand-redHover hover:to-orange-500 text-white text-xs font-black uppercase tracking-wider border border-white/20 shadow-md flex items-center justify-center gap-1.5 transition-all"
                            >
                              Add to Table Tray <Plus className="w-4 h-4 stroke-[3]" />
                            </motion.button>
                          ) : (
                            <div className="w-full py-1.5 rounded-2xl bg-white text-black font-black flex items-center justify-between px-3 border border-white shadow-md">
                              <button
                                onClick={() => removeFromCart(item.id)}
                                className="p-1 hover:text-brand-red transition-colors"
                              >
                                <Minus className="w-4 h-4 stroke-[3]" />
                              </button>
                              <span className="text-xs font-black">{qty} in Tray</span>
                              <button
                                onClick={() => addToCart(item)}
                                className="p-1 hover:text-emerald-700 transition-colors"
                              >
                                <Plus className="w-4 h-4 stroke-[3]" />
                              </button>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </section>

      {/* Floating Sticky Tray Bar (Direct on Home Screen) */}
      <AnimatePresence>
        {totalItemCount > 0 && !isCartOpen && (
          <motion.div
            initial={{ y: 90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 90, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 350, damping: 25 }}
            className="fixed bottom-5 left-0 right-0 z-50 px-4"
          >
            <div className="max-w-lg mx-auto">
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  sound.playTap();
                  setIsCartOpen(true);
                }}
                className="w-full py-4 px-6 rounded-3xl bg-gradient-to-r from-brand-red via-brand-orange to-brand-red bg-[length:200%_auto] text-white flex items-center justify-between border-2 border-white/30 shadow-[0_10px_35px_rgba(218,41,28,0.7)] backdrop-blur-md"
              >
                <div className="text-left">
                  <span className="text-[10px] font-black uppercase text-brand-yellow block tracking-widest">
                    TABLE {selectedTable} • {totalItemCount} {totalItemCount === 1 ? 'DISH' : 'DISHES'}
                  </span>
                  <span className="text-lg font-black tracking-tight">₹{totalAmount}</span>
                </div>

                <div className="flex items-center gap-2 font-black text-xs uppercase tracking-wider bg-black/30 px-4 py-2 rounded-2xl border border-white/20">
                  <span>Review & Send to Kitchen</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cart Drawer Modal */}
      <AnimatePresence>
        {isCartOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCartOpen(false)}
              className="fixed inset-0 bg-black z-50 backdrop-blur-md"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="fixed bottom-0 left-0 right-0 z-50 max-w-lg mx-auto bg-[#140D0E] text-white rounded-t-[2.5rem] border-t-3 border-x-3 border-white/20 shadow-2xl p-6 max-h-[85vh] flex flex-col justify-between"
            >
              <div>
                {/* Header */}
                <div className="flex items-center justify-between border-b border-white/15 pb-4 mb-4">
                  <div>
                    <h3 className="text-xl font-black uppercase text-white">Review Your Table Tray</h3>
                    <p className="text-xs font-bold text-brand-yellow">
                      Table {selectedTable} {customerProfile?.name ? `• ${customerProfile.name}` : ''}
                    </p>
                  </div>
                  <button
                    onClick={() => setIsCartOpen(false)}
                    className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Items List */}
                <div className="overflow-y-auto max-h-[45vh] space-y-3 pr-1">
                  {Array.from(cart.values()).map((ci) => (
                    <div
                      key={ci.menuItemId}
                      className="p-3.5 rounded-2xl bg-white/5 border border-white/10"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className={ci.item.isVeg ? 'veg-badge' : 'nonveg-badge'} />
                          <span className="font-black text-sm text-white">{ci.item.name}</span>
                        </div>
                        <span className="font-extrabold text-sm text-brand-yellow">
                          ₹{ci.item.priceInr * ci.quantity}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <input
                          type="text"
                          placeholder="Cooking note (e.g. less butter, extra spicy)..."
                          value={ci.notes}
                          onChange={(e) => updateItemNotes(ci.menuItemId, e.target.value)}
                          className="flex-1 text-[11px] font-semibold bg-black/40 px-3 py-1.5 rounded-xl border border-white/15 text-white placeholder:text-white/30 focus:outline-none focus:border-brand-yellow"
                        />

                        <div className="flex items-center gap-2 bg-white text-black px-2.5 py-1 rounded-xl text-xs font-black">
                          <button
                            onClick={() => removeFromCart(ci.menuItemId)}
                            className="hover:text-brand-red"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span>{ci.quantity}</span>
                          <button
                            onClick={() => addToCart(ci.item)}
                            className="hover:text-emerald-700"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom Summary & Send to Kitchen Button */}
              <div className="pt-4 border-t border-white/15 mt-4 space-y-3">
                <div className="flex items-center justify-between font-black text-sm">
                  <span className="text-white/70">Total Amount Payable at Counter:</span>
                  <span className="text-2xl text-brand-yellow">₹{totalAmount}</span>
                </div>

                <motion.button
                  whileTap={{ scale: 0.96 }}
                  disabled={isSubmitting}
                  onClick={handlePlaceOrder}
                  className="w-full py-4 rounded-2xl bg-gradient-to-r from-brand-red to-brand-orange hover:from-brand-redHover hover:to-orange-500 disabled:bg-neutral-600 text-white font-black text-sm uppercase tracking-wider border border-white/30 shadow-[0_10px_25px_rgba(218,41,28,0.6)] flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    'Routing Directly to Kitchen Screen...'
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-brand-yellow" />
                      Place Order & Alert Chef Sanjeev
                    </>
                  )}
                </motion.button>
                <p className="text-[10px] text-center font-bold text-white/50">
                  Sub-1s Real-Time Routing • No Waiting for Servers • Pay after dining
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Customer Profile Modal Component */}
      <CustomerProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        tableNumber={selectedTable}
        onProfileUpdated={(updated) => {
          setCustomerProfile(updated);
          if (updated.dietPreference === 'VEG') {
            setDietFilter('VEG');
          } else if (updated.dietPreference === 'NON_VEG') {
            setDietFilter('NON_VEG');
          }
        }}
      />

      {/* Operations Quick Switcher Footer */}
      <footer className="relative z-20 border-t border-white/10 py-10 bg-black/60 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 text-center">
          <span className="text-[10px] font-black uppercase text-brand-yellow tracking-widest block mb-3">
            RESTAURANT OPERATIONS TERMINALS
          </span>
          <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
            <Link
              href="/kitchen"
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-black uppercase flex items-center gap-1.5 text-white/80 hover:text-white"
            >
              <ChefHat className="w-4 h-4 text-brand-red" />
              Kitchen KDS
            </Link>
            <Link
              href="/waiter"
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-black uppercase flex items-center gap-1.5 text-white/80 hover:text-white"
            >
              <Bell className="w-4 h-4 text-brand-yellow" />
              Waiter Alerts
            </Link>
            <Link
              href="/admin"
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-black uppercase flex items-center gap-1.5 text-white/80 hover:text-white"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Admin Portal
            </Link>
            <Link
              href="/login"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-brand-red to-brand-orange text-white text-xs font-black uppercase flex items-center gap-1.5 border border-white/20 shadow-sm"
            >
              <KeyRound className="w-4 h-4" />
              Staff Login
            </Link>
          </div>
          <p className="text-xs font-semibold text-white/40">
            Royal Rasoi RMS • Clay-Oven Cuisine • Phase 1 MVP
          </p>
        </div>
      </footer>
    </div>
  );
}
