'use client';

import { useEffect, useState, useMemo, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  ShoppingBag,
  Plus,
  Minus,
  Search,
  CheckCircle2,
  AlertCircle,
  X,
  MessageSquare,
  Sparkles,
  ArrowRight,
  Flame,
  User,
  Star,
  SlidersHorizontal,
} from 'lucide-react';
import { sound } from '@/lib/sound';
import CustomerProfileModal, { CustomerProfile } from '@/components/CustomerProfileModal';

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

function MenuContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tableParam = searchParams.get('table') || 'T01';

  const [tableInfo, setTableInfo] = useState<{ id: string; tableNumber: string } | null>(null);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & State (McDelivery Section & Dietary Navigation)
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [dietFilter, setDietFilter] = useState<'ALL' | 'VEG' | 'NON_VEG'>('ALL');

  // Profile Modal State
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile | null>(null);

  // Cart State
  const [cart, setCart] = useState<Map<string, CartItem>>(new Map());
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

  // Fast Instant Cache Load (0ms instant render - zero lag!)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('qr_rms_customer_profile');
      if (stored) {
        try {
          const parsed: CustomerProfile = JSON.parse(stored);
          setCustomerProfile(parsed);
          if (parsed.dietPreference === 'VEG') {
            setDietFilter('VEG');
          } else if (parsed.dietPreference === 'NON_VEG') {
            setDietFilter('NON_VEG');
          }
        } catch (e) {
          console.error(e);
        }
      }

      const cached = localStorage.getItem('qr_rms_menu_cache');
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setCategories(parsed);
            setLoading(false);
          }
        } catch (e) {}
      }
    }
  }, []);

  // Background Live Revalidation
  useEffect(() => {
    let isMounted = true;
    async function fetchMenu() {
      try {
        const res = await fetch(`${API_URL}/api/menu?table=${tableParam}`);
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || 'Failed to load restaurant menu.');
        }

        if (isMounted) {
          setTableInfo(data.table);
          setCategories(data.categories);
          if (typeof window !== 'undefined') {
            localStorage.setItem('qr_rms_menu_cache', JSON.stringify(data.categories));
          }
        }
      } catch (err: any) {
        if (isMounted) setError(err.message || 'Could not connect to restaurant server.');
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchMenu();
    return () => {
      isMounted = false;
    };
  }, [tableParam, API_URL]);

  // Cart operations
  const addToCart = (item: MenuItem) => {
    sound.playTap();
    setCart((prev) => {
      const next = new Map(prev);
      const existing = next.get(item.id);
      if (existing) {
        next.set(item.id, { ...existing, quantity: existing.quantity + 1 });
      } else {
        // Auto-attach default note if available in profile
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

  // Cart calculations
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

  // McDelivery Category Icons Helper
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

  const scrollToSection = (catId: string) => {
    sound.playTap();
    setSelectedCategory('ALL');
    setTimeout(() => {
      const el = document.getElementById(`section-${catId}`);
      if (el) {
        const offset = 80;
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

  // Filtered menu items (McDelivery section-wise & dietary filters)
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

  // Order Placement
  const handlePlaceOrder = async () => {
    if (cart.size === 0 || !tableInfo) return;

    try {
      setIsSubmitting(true);
      const idempotencyKey = `req_${tableParam}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

      const orderPayload = {
        tableToken: tableParam,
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
        throw new Error(data.error || 'Failed to place order.');
      }

      // Celebratory Confetti Burst
      confetti({
        particleCount: 90,
        spread: 70,
        origin: { y: 0.65 },
        colors: ['#DA291C', '#FFC72C', '#FF6B00', '#15803D'],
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

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-brand-cream p-4">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.1, ease: 'linear' }}
          className="w-12 h-12 border-4 border-brand-red border-t-transparent rounded-full mb-3"
        />
        <h2 className="text-base font-black uppercase text-brand-dark tracking-wide">Cooking up your menu...</h2>
        <p className="text-xs font-semibold text-black/50">Binding Table {tableParam}</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-brand-cream p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center text-brand-red mb-4 border-2 border-brand-red">
          <AlertCircle className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-black uppercase text-brand-dark mb-2">Table Not Found</h2>
        <p className="text-sm text-black/70 max-w-sm mb-6">{error}</p>
        <button
          onClick={() => router.push('/')}
          className="px-6 py-2.5 rounded-full bg-black text-white font-bold text-xs uppercase shadow-chunky-sm"
        >
          Return to Home
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-cream pb-32">
      {/* Appetizing Sticky Brand Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b-2 border-black/10 px-4 py-3 shadow-sm">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-brand-red flex items-center justify-center text-white shadow-chunky-sm border border-black/20">
              <Flame className="w-6 h-6 fill-brand-yellow stroke-brand-yellow" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-lg tracking-tight uppercase leading-none">Royal Rasoi</span>
                <span className="px-2 py-0.5 rounded-lg text-[10px] font-black bg-brand-yellow text-brand-dark border border-black shadow-chunky-sm">
                  Table {tableInfo?.tableNumber}
                </span>
              </div>
              <p className="text-[10px] font-bold text-brand-red uppercase tracking-wider mt-0.5">
                Authentic Clay-Oven Flavors
              </p>
            </div>
          </div>

          {/* Right Header: Profile Button + Quick Cart */}
          <div className="flex items-center gap-2">
            {/* Customer Profile Button */}
            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                sound.playTap();
                setIsProfileOpen(true);
              }}
              className="px-3 py-1.5 rounded-2xl bg-brand-cream hover:bg-neutral-100 text-brand-dark font-black text-xs uppercase flex items-center gap-1.5 border-2 border-black/20 shadow-sm"
              title="Customer Profile & Taste Preferences"
            >
              <span className="text-sm">{customerProfile?.avatarEmoji || '👤'}</span>
              <span className="hidden sm:inline text-[11px]">
                {customerProfile?.name ? customerProfile.name.split(' ')[0] : 'Profile'}
              </span>
            </motion.button>

            {/* Quick Cart Pill Button */}
            {totalItemCount > 0 && (
              <motion.button
                whileTap={{ scale: 0.94 }}
                onClick={() => setIsCartOpen(true)}
                className="px-3 py-1.5 rounded-2xl bg-brand-red text-white font-black text-xs uppercase flex items-center gap-1.5 shadow-chunky-sm border border-black"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{totalItemCount}</span>
              </motion.button>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-md mx-auto px-4 pt-4">
        {/* Tadakta Bhadakta Two-Word Hero Banner */}
        <div className="bg-gradient-to-r from-brand-red to-brand-orange text-white rounded-3xl p-5 border-3 border-black shadow-chunky mb-5 relative overflow-hidden">
          <div className="relative z-10">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 text-white font-black text-[10px] uppercase tracking-wider mb-2 border border-white/30 backdrop-blur-sm">
              <Sparkles className="w-3 h-3 text-brand-yellow" /> Direct From Clay Oven
            </span>
            <h2 className="text-2xl font-black uppercase tracking-tight leading-tight">
              FRESH BITES. <br />
              <span className="text-brand-yellow">FAST SERVE.</span>
            </h2>
            <p className="text-xs font-semibold text-white/90 mt-1">
              Tap any dish to order straight to Chef Sanjeev&apos;s kitchen screen.
            </p>
          </div>

          <div className="absolute -right-4 -bottom-4 text-7xl opacity-20 select-none">
            🥘
          </div>
        </div>

        {/* Search Bar & Dietary Filter Toggle */}
        <div className="space-y-3 mb-5">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-black/40" />
            <input
              type="text"
              placeholder="Search dishes (Tikka, Dal Makhani, Biryani)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border-2 border-black/15 text-xs font-bold placeholder:text-black/40 focus:outline-none focus:border-black shadow-sm"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-black/50"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex items-center justify-between">
            <button
              onClick={() => setIsProfileOpen(true)}
              className="text-[11px] font-black uppercase text-brand-dark flex items-center gap-1 hover:underline"
            >
              <SlidersHorizontal className="w-3 h-3 text-brand-red" />
              <span>Taste: {customerProfile?.spiceLevel || 'Medium'}</span>
            </button>

            {/* McDelivery 3-Mode Dietary Pills */}
            <div className="flex items-center gap-1 bg-black/5 p-1 rounded-2xl border border-black/10">
              <button
                onClick={() => {
                  sound.playTap();
                  setDietFilter('ALL');
                }}
                className={`px-2.5 py-1 rounded-xl text-[10px] font-black uppercase transition-all ${
                  dietFilter === 'ALL'
                    ? 'bg-brand-red text-white shadow-sm'
                    : 'text-neutral-600 hover:text-black'
                }`}
              >
                All
              </button>
              <button
                onClick={() => {
                  sound.playTap();
                  setDietFilter('VEG');
                }}
                className={`px-2.5 py-1 rounded-xl text-[10px] font-black uppercase flex items-center gap-1 transition-all ${
                  dietFilter === 'VEG'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-emerald-700 hover:text-emerald-900'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 border border-white" />
                Veg
              </button>
              <button
                onClick={() => {
                  sound.playTap();
                  setDietFilter('NON_VEG');
                }}
                className={`px-2.5 py-1 rounded-xl text-[10px] font-black uppercase flex items-center gap-1 transition-all ${
                  dietFilter === 'NON_VEG'
                    ? 'bg-red-700 text-white shadow-sm'
                    : 'text-red-700 hover:text-red-900'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-red-600 border border-white" />
                Non-Veg
              </button>
            </div>
          </div>
        </div>

        {/* McDelivery Section Horizontal Scrolling Chips */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-3 mb-5 -mx-4 px-4 sticky top-16 z-20 bg-[#fbf6f0]/95 backdrop-blur-md pt-2">
          <button
            onClick={() => {
              sound.playTap();
              setSelectedCategory('ALL');
            }}
            className={`px-3.5 py-1.5 rounded-2xl text-xs font-black uppercase tracking-tight shrink-0 border-2 transition-transform ${
              selectedCategory === 'ALL'
                ? 'bg-brand-dark text-white border-black shadow-chunky-sm scale-105'
                : 'bg-white text-black/70 border-black/15'
            }`}
          >
            All Sections ({categories.reduce((acc, c) => acc + c.items.length, 0)})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => scrollToSection(cat.id)}
              className={`px-3.5 py-1.5 rounded-2xl text-xs font-black uppercase tracking-tight shrink-0 border-2 transition-transform flex items-center gap-1.5 ${
                selectedCategory === cat.id
                  ? 'bg-brand-red text-white border-black shadow-chunky-sm scale-105'
                  : 'bg-white text-black/70 border-black/15'
              }`}
            >
              <span>{getCategoryEmoji(cat.name)}</span>
              <span>{cat.name}</span>
              <span className="text-[10px] opacity-70">({cat.items.length})</span>
            </button>
          ))}
        </div>

        {/* Menu Items by McDelivery Section */}
        <div className="space-y-8">
          {filteredCategories.map((category) => (
            <section key={category.id} id={`section-${category.id}`} className="scroll-mt-28">
              <div className="flex items-center justify-between border-b border-black/10 pb-2 mb-3.5">
                <h2 className="text-base font-black uppercase text-brand-dark tracking-tight flex items-center gap-1.5">
                  <span className="text-xl">{getCategoryEmoji(category.name)}</span>
                  <span>{category.name}</span>
                </h2>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-brand-red/10 text-brand-red border border-brand-red/20">
                  {category.items.length} items
                </span>
              </div>

              <div className="space-y-3.5">
                {category.items.map((item) => {
                  const cartItem = cart.get(item.id);
                  const qty = cartItem?.quantity || 0;

                  return (
                    <motion.div
                      key={item.id}
                      layout
                      whileHover={{ y: -4, scale: 1.015 }}
                      whileTap={{ scale: 0.98 }}
                      transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                      className={`bg-white rounded-3xl p-4 border-2 border-black/10 hover:border-black/30 hover:shadow-chunky transition-all flex gap-3.5 ${
                        !item.isAvailable ? 'opacity-50 grayscale' : ''
                      }`}
                    >
                      {/* Left: Info */}
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-1.5">
                            <span className={item.isVeg ? 'veg-badge' : 'nonveg-badge'} />
                            <h3 className="font-black text-sm text-brand-dark leading-snug">
                              {item.name}
                            </h3>
                          </div>

                          <div className="flex items-center gap-2 mb-1.5">
                            <span className="text-sm font-black text-brand-red">₹{item.priceInr}</span>
                            <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 flex items-center gap-0.5">
                              <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" /> 4.9
                            </span>
                          </div>

                          {item.description && (
                            <p className="text-[11px] text-black/60 font-medium line-clamp-2 leading-relaxed">
                              {item.description}
                            </p>
                          )}
                        </div>

                        {/* Cooking Notes Preview / Quick Tag */}
                        {qty > 0 && cartItem?.notes && (
                          <div className="mt-2 text-[10px] font-bold text-brand-orange flex items-center gap-1 bg-amber-50 px-2.5 py-1 rounded-xl border border-amber-200">
                            <MessageSquare className="w-3 h-3 shrink-0" />
                            <span className="truncate">&quot;{cartItem.notes}&quot;</span>
                          </div>
                        )}
                      </div>

                      {/* Right: Image & Tactile Add/Quantity Button */}
                      <div className="relative w-28 shrink-0 flex flex-col items-center">
                        <div className="relative w-28 h-24 rounded-2xl overflow-hidden bg-neutral-100 border border-black/10 shadow-sm">
                          {item.imageUrl ? (
                            <Image
                              src={item.imageUrl}
                              alt={item.name}
                              fill
                              sizes="112px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-black/30">
                              Delicious
                            </div>
                          )}
                        </div>

                        {/* Add / Quantity Button Overlaid */}
                        <div className="absolute -bottom-2.5 w-[88%]">
                          {!item.isAvailable ? (
                            <div className="py-1 text-center bg-neutral-200 text-neutral-600 rounded-xl text-[10px] font-black uppercase border border-black/20">
                              Sold Out
                            </div>
                          ) : qty === 0 ? (
                            <motion.button
                              whileTap={{ scale: 0.93, y: 2 }}
                              onClick={() => addToCart(item)}
                              className="w-full py-1.5 rounded-xl bg-brand-yellow hover:bg-amber-400 text-brand-dark text-xs font-black uppercase tracking-wider border border-black shadow-chunky-sm flex items-center justify-center gap-1"
                            >
                              ADD <Plus className="w-3.5 h-3.5 stroke-[3]" />
                            </motion.button>
                          ) : (
                            <div className="w-full py-1.5 rounded-xl bg-brand-dark text-white text-xs font-black flex items-center justify-between px-2.5 border border-black shadow-chunky-sm">
                              <button
                                onClick={() => removeFromCart(item.id)}
                                className="hover:text-brand-yellow p-0.5"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="text-xs font-black">{qty}</span>
                              <button
                                onClick={() => addToCart(item)}
                                className="hover:text-brand-yellow p-0.5"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </main>

      {/* Floating Bottom Sticky Bar */}
      <AnimatePresence>
        {totalItemCount > 0 && !isCartOpen && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 350, damping: 25 }}
            className="fixed bottom-4 left-0 right-0 z-40 px-4"
          >
            <div className="max-w-md mx-auto">
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  sound.playTap();
                  setIsCartOpen(true);
                }}
                className="w-full py-3.5 px-5 rounded-2xl bg-brand-red hover:bg-brand-redHover text-white flex items-center justify-between border-2 border-black shadow-chunky transition-transform"
              >
                <div className="text-left">
                  <span className="text-[10px] font-black uppercase text-brand-yellow block tracking-widest">
                    {totalItemCount} {totalItemCount === 1 ? 'ITEM' : 'ITEMS'} IN TRAY
                  </span>
                  <span className="text-base font-black tracking-tight">₹{totalAmount}</span>
                </div>

                <div className="flex items-center gap-2 font-black text-xs uppercase tracking-wider bg-black/20 px-3.5 py-1.5 rounded-xl border border-white/20">
                  <span>Review Order</span>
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
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCartOpen(false)}
              className="fixed inset-0 bg-black z-50 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="fixed bottom-0 left-0 right-0 z-50 max-w-md mx-auto bg-white rounded-t-3xl border-t-3 border-x-3 border-black shadow-2xl p-5 max-h-[85vh] flex flex-col justify-between"
            >
              <div>
                {/* Header */}
                <div className="flex items-center justify-between border-b-2 border-black/10 pb-3 mb-4">
                  <div>
                    <h3 className="text-lg font-black uppercase text-brand-dark">Review Your Order</h3>
                    <p className="text-xs font-bold text-brand-red">
                      Table {tableInfo?.tableNumber} {customerProfile?.name ? `• ${customerProfile.name}` : ''}
                    </p>
                  </div>
                  <button
                    onClick={() => setIsCartOpen(false)}
                    className="w-8 h-8 rounded-full bg-neutral-100 flex items-center justify-center text-black/70 hover:bg-neutral-200"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Items List */}
                <div className="overflow-y-auto max-h-[45vh] space-y-3.5 pr-1">
                  {Array.from(cart.values()).map((ci) => (
                    <div
                      key={ci.menuItemId}
                      className="p-3.5 rounded-2xl bg-brand-cream border border-black/10"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className={ci.item.isVeg ? 'veg-badge' : 'nonveg-badge'} />
                          <span className="font-black text-sm text-brand-dark">{ci.item.name}</span>
                        </div>
                        <span className="font-extrabold text-sm text-brand-red">
                          ₹{ci.item.priceInr * ci.quantity}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <input
                          type="text"
                          placeholder="Special cooking note (e.g. less butter)..."
                          value={ci.notes}
                          onChange={(e) => updateItemNotes(ci.menuItemId, e.target.value)}
                          className="flex-1 text-[11px] font-semibold bg-white px-2.5 py-1.5 rounded-xl border border-black/15 focus:outline-none focus:border-black"
                        />

                        <div className="flex items-center gap-2 bg-white px-2.5 py-1 rounded-xl border border-black/20 text-xs font-black">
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
              <div className="pt-4 border-t-2 border-black/10 mt-4 space-y-3">
                <div className="flex items-center justify-between font-black text-sm">
                  <span>Total Amount (Taxes Included)</span>
                  <span className="text-xl text-brand-red">₹{totalAmount}</span>
                </div>

                <motion.button
                  whileTap={{ scale: 0.96 }}
                  disabled={isSubmitting}
                  onClick={handlePlaceOrder}
                  className="w-full py-4 rounded-2xl bg-brand-red hover:bg-brand-redHover disabled:bg-neutral-400 text-white font-black text-sm uppercase tracking-wider border-2 border-black shadow-chunky flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    'Routing to Chef Screen...'
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-brand-yellow" />
                      Place Order & Alert Kitchen
                    </>
                  )}
                </motion.button>
                <p className="text-[10px] text-center font-bold text-black/50">
                  Zero wait time • Direct Kitchen Routing • Pay at counter after dining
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
        tableNumber={tableInfo?.tableNumber || tableParam}
        onProfileUpdated={(updated) => {
          setCustomerProfile(updated);
          if (updated.dietPreference === 'VEG') {
            setDietFilter('VEG');
          } else if (updated.dietPreference === 'NON_VEG') {
            setDietFilter('NON_VEG');
          }
        }}
      />
    </div>
  );
}

export default function MenuPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-brand-cream">
          <p className="font-black uppercase text-sm">Loading Menu...</p>
        </div>
      }
    >
      <MenuContent />
    </Suspense>
  );
}
