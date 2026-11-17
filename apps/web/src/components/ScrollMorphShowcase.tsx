'use client';

import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import { Sparkles, Flame, Star, Plus, ArrowRight, Check } from 'lucide-react';
import { sound } from '@/lib/sound';

interface ShowcaseItem {
  id: string;
  step: string;
  title: string;
  subtitle: string;
  headline: string;
  tagline: string;
  dishName: string;
  price: number;
  rating: string;
  image: string;
  badge: string;
  accentColor: string;
  accentBorder: string;
}

const SHOWCASE_ITEMS: ShowcaseItem[] = [
  {
    id: 'starter',
    step: '01 / 05',
    title: 'The Charcoal Starters',
    subtitle: 'High-Heat Tandoor Grilling',
    headline: 'CHARRED SIZZLE.',
    tagline: 'Marinated in Kashmiri chili, crushed spices, and hung curd for 12 hours.',
    dishName: 'Paneer Tikka Charcoal',
    price: 280,
    rating: '4.8',
    image: 'https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?w=800&auto=format&fit=crop&q=80',
    badge: '🔥 Clay Oven Charred',
    accentColor: 'from-amber-500 to-red-600',
    accentBorder: 'border-amber-500/50',
  },
  {
    id: 'dal',
    step: '02 / 05',
    title: 'Slow-Simmered Black Lentils',
    subtitle: 'Traditional Bukhara Heritage',
    headline: 'SIMMERED 18 HOURS.',
    tagline: 'Black urad lentils cooked overnight over slow dying charcoal coals with butter & cream.',
    dishName: 'Dal Makhani Bukhara',
    price: 290,
    rating: '5.0',
    image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=800&auto=format&fit=crop&q=80',
    badge: '🧈 Churned Desi Butter',
    accentColor: 'from-brand-red to-orange-700',
    accentBorder: 'border-brand-red/50',
  },
  {
    id: 'butter-chicken',
    step: '03 / 05',
    title: 'Old Delhi Heritage',
    subtitle: 'Velvety Silky Gravy',
    headline: 'SILKY RICH GRAVY.',
    tagline: 'Clay-oven charred chicken simmered in satin tomato, cashew butter & aromatic kasuri methi.',
    dishName: 'Old Delhi Butter Chicken',
    price: 420,
    rating: '4.9',
    image: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=800&auto=format&fit=crop&q=80',
    badge: '🍗 Velvety Fenugreek',
    accentColor: 'from-brand-orange to-red-600',
    accentBorder: 'border-brand-orange/50',
  },
  {
    id: 'naan',
    step: '04 / 05',
    title: 'Clay Oven Breads',
    subtitle: 'Blistered Leavened Flatbread',
    headline: 'BLISTERED & CRISP.',
    tagline: 'Hand-stretched dough slapped onto red-hot tandoor clay walls, finished with roasted garlic.',
    dishName: 'Garlic Butter Naan',
    price: 75,
    rating: '4.9',
    image: 'https://images.unsplash.com/photo-1626074353765-517a681e40be?w=800&auto=format&fit=crop&q=80',
    badge: '🧄 Roasted Garlic Butter',
    accentColor: 'from-yellow-500 to-amber-600',
    accentBorder: 'border-yellow-500/50',
  },
  {
    id: 'biryani',
    step: '05 / 05',
    title: 'Royal Dum Pot',
    subtitle: 'Sealed Dough Clay Cooking',
    headline: 'SAFFRON DUM POT.',
    tagline: 'Long-grain aged basmati rice layered with spiced meat, brown onions, and saffron kewra.',
    dishName: 'Awadhi Chicken Biryani',
    price: 380,
    rating: '5.0',
    image: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=800&auto=format&fit=crop&q=80',
    badge: '👑 Sealed Clay Handi',
    accentColor: 'from-emerald-500 to-amber-600',
    accentBorder: 'border-emerald-500/50',
  },
];

interface Props {
  onQuickAddDish?: (dishName: string, price: number) => void;
}

export default function ScrollMorphShowcase({ onQuickAddDish }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [addedItem, setAddedItem] = useState<string | null>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  // Calculate active index based on scroll position smoothly without audio lag
  useEffect(() => {
    const unsubscribe = scrollYProgress.on('change', (latest) => {
      const newIdx = Math.min(
        SHOWCASE_ITEMS.length - 1,
        Math.max(0, Math.floor(latest * SHOWCASE_ITEMS.length))
      );
      setActiveIndex((prev) => (prev !== newIdx ? newIdx : prev));
    });
    return () => unsubscribe();
  }, [scrollYProgress]);

  const activeDish = SHOWCASE_ITEMS[activeIndex];

  const handleAdd = () => {
    sound.playTap();
    setAddedItem(activeDish.dishName);
    if (onQuickAddDish) {
      onQuickAddDish(activeDish.dishName, activeDish.price);
    }
    setTimeout(() => setAddedItem(null), 1200);
  };

  return (
    <div ref={containerRef} className="relative w-full py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between border-b border-white/10 pb-4 mb-8 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-yellow/15 border border-brand-yellow/30 text-brand-yellow font-black text-xs uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5 text-brand-orange" />
              Scroll-Driven Culinary Journey
            </div>
            <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-white">
              WATCH DISHES MORPH ON SCROLL.
            </h2>
          </div>

          {/* Interactive Step Switcher Dots */}
          <div className="flex items-center gap-2">
            {SHOWCASE_ITEMS.map((item, idx) => (
              <button
                key={item.id}
                onClick={() => {
                  sound.playTap();
                  setActiveIndex(idx);
                }}
                className={`transition-all rounded-full ${
                  activeIndex === idx
                    ? 'w-8 h-3 bg-brand-yellow shadow-[0_0_12px_#FFC72C]'
                    : 'w-3 h-3 bg-white/20 hover:bg-white/40'
                }`}
                title={`Jump to ${item.dishName}`}
              />
            ))}
          </div>
        </div>

        {/* 3D Showcase Card Viewport */}
        <div className="relative rounded-[2.5rem] bg-gradient-to-b from-white/[0.12] to-white/[0.03] border-2 border-white/20 shadow-[0_30px_90px_rgba(0,0,0,0.85)] backdrop-blur-2xl p-6 sm:p-10 overflow-hidden">
          {/* Ambient Spotlight Glow that morphs with dish */}
          <div
            className={`pointer-events-none absolute -top-40 -left-40 w-96 h-96 rounded-full bg-gradient-to-br ${activeDish.accentColor} opacity-25 blur-[120px] transition-all duration-700`}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Column: Text & Kinetic Headlines (5 cols) */}
            <div className="lg:col-span-6 space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-black text-brand-yellow bg-black/40 px-2.5 py-1 rounded-lg border border-white/10">
                  {activeDish.step}
                </span>
                <span className="text-xs font-bold uppercase tracking-wider text-white/50">
                  {activeDish.subtitle}
                </span>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeDish.id + '_text'}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                >
                  <h3 className="text-4xl sm:text-6xl font-black uppercase tracking-tight text-white leading-none mb-3">
                    {activeDish.headline}
                  </h3>
                  <h4 className="text-xl sm:text-2xl font-black text-brand-yellow uppercase mb-2">
                    {activeDish.dishName}
                  </h4>
                  <p className="text-sm font-medium text-white/70 leading-relaxed max-w-lg mb-4">
                    {activeDish.tagline}
                  </p>

                  <div className="flex items-center gap-4 pt-2">
                    <span className="text-3xl font-black text-white">₹{activeDish.price}</span>
                    <span className="text-xs font-bold text-amber-300 bg-amber-500/20 border border-amber-500/30 px-2.5 py-1 rounded-xl flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {activeDish.rating} Rating
                    </span>
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Add To Tray Action Button */}
              <div className="pt-3">
                <motion.button
                  whileHover={{ scale: 1.03, y: -2 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={handleAdd}
                  className="px-6 py-3.5 rounded-2xl bg-gradient-to-r from-brand-red to-brand-orange hover:from-brand-redHover hover:to-orange-500 text-white font-black text-xs uppercase tracking-wider border-2 border-white/20 shadow-[0_10px_25px_rgba(218,41,28,0.5)] flex items-center gap-2"
                >
                  {addedItem === activeDish.dishName ? (
                    <>
                      <Check className="w-4 h-4 stroke-[3] text-emerald-300" />
                      <span>Added to Table Tray!</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4 stroke-[3]" />
                      <span>Order {activeDish.dishName}</span>
                    </>
                  )}
                </motion.button>
              </div>
            </div>

            {/* Right Column: 3D Morphing Dish Image (6 cols) */}
            <div className="lg:col-span-6 flex justify-center items-center relative">
              <div className="relative w-full max-w-md h-72 sm:h-96">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeDish.id + '_image'}
                    initial={{ opacity: 0, scale: 0.88, rotate: -6 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    exit={{ opacity: 0, scale: 1.08, rotate: 6 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 24 }}
                    className="relative w-full h-full rounded-[2.5rem] overflow-hidden border-3 border-white/25 shadow-[0_20px_50px_rgba(0,0,0,0.8)] bg-neutral-900 group"
                  >
                    <Image
                      src={activeDish.image}
                      alt={activeDish.dishName}
                      fill
                      priority
                      sizes="(max-width: 768px) 100vw, 500px"
                      className="object-cover group-hover:scale-105 transition-transform duration-700"
                    />

                    {/* Floating 3D Badge on Image */}
                    <div className="absolute top-4 left-4 bg-black/80 backdrop-blur-md px-3.5 py-1.5 rounded-2xl border border-white/20 text-xs font-black text-brand-yellow flex items-center gap-1.5 shadow-lg">
                      <Flame className="w-3.5 h-3.5 fill-brand-yellow" />
                      <span>{activeDish.badge}</span>
                    </div>

                    <div className="absolute bottom-4 right-4 bg-brand-red text-white text-[11px] font-black uppercase px-3.5 py-1.5 rounded-2xl border border-white/20 shadow-md">
                      ₹{activeDish.price}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
