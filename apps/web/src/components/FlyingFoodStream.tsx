'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import { Star, Flame, Sparkles } from 'lucide-react';

interface FlyingDish {
  name: string;
  price: string;
  tag: string;
  rating: string;
  image: string;
  spice: string;
}

const FLYING_DISHES: FlyingDish[] = [
  {
    name: 'Old Delhi Butter Chicken',
    price: '₹420',
    tag: "CHEF'S SIGNATURE",
    rating: '4.9',
    spice: '🌶️ Rich & Silky',
    image: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=500&auto=format&fit=crop&q=80',
  },
  {
    name: 'Dal Makhani Bukhara',
    price: '₹290',
    tag: 'SLOW-COOKED 18 HRS',
    rating: '5.0',
    spice: '🌿 Velvety Mild',
    image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&auto=format&fit=crop&q=80',
  },
  {
    name: 'Paneer Tikka Charcoal',
    price: '₹280',
    tag: 'HOT FROM TANDOOR',
    rating: '4.8',
    spice: '🌶️ Charred Spice',
    image: 'https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?w=500&auto=format&fit=crop&q=80',
  },
  {
    name: 'Dum Awadhi Biryani',
    price: '₹380',
    tag: 'ROYAL POT DUM',
    rating: '4.9',
    spice: '🌶️ Saffron Infused',
    image: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=500&auto=format&fit=crop&q=80',
  },
  {
    name: 'Garlic Butter Naan',
    price: '₹75',
    tag: 'CLAY OVEN CRISPY',
    rating: '4.9',
    spice: '🧄 Roasted Garlic',
    image: 'https://images.unsplash.com/photo-1626074353765-517a681e40be?w=500&auto=format&fit=crop&q=80',
  },
  {
    name: 'Kesari Mango Lassi',
    price: '₹140',
    tag: 'ALPHONSO SAFFRON',
    rating: '5.0',
    spice: '🥭 Chilled Sweet',
    image: 'https://images.unsplash.com/photo-1527661591475-527312dd65f5?w=500&auto=format&fit=crop&q=80',
  },
  {
    name: 'Gulab Jamun with Rabri',
    price: '₹160',
    tag: 'HOT & CHILLED DUO',
    rating: '4.9',
    spice: '✨ Rose Cardamom',
    image: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=500&auto=format&fit=crop&q=80',
  },
];

export default function FlyingFoodStream({ onSelectDish }: { onSelectDish?: (dishName: string) => void }) {
  // 2 sets are plenty for smooth infinite loop without DOM bloat
  const streamItems = [...FLYING_DISHES, ...FLYING_DISHES];

  return (
    <div className="relative w-full overflow-hidden py-3 select-none">
      {/* Subtle edge fade gradient */}
      <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-20 bg-gradient-to-r from-[#080607] to-transparent z-10" />
      <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-[#080607] to-transparent z-10" />

      {/* Floating Left to Right Infinite Stream (GPU Accelerated) */}
      <motion.div
        className="flex gap-4 w-max"
        style={{ willChange: 'transform', transform: 'translateZ(0)' }}
        animate={{
          x: [0, -1350],
        }}
        transition={{
          x: {
            repeat: Infinity,
            repeatType: 'loop',
            duration: 28,
            ease: 'linear',
          },
        }}
        whileHover={{ animationPlayState: 'paused' }}
      >
        {streamItems.map((dish, idx) => (
          <motion.div
            key={idx}
            whileHover={{ y: -8, scale: 1.05 }}
            transition={{ type: 'spring', stiffness: 350, damping: 20 }}
            onClick={() => onSelectDish && onSelectDish(dish.name)}
            className="group cursor-pointer relative w-64 sm:w-72 bg-gradient-to-b from-white/[0.12] to-white/[0.03] rounded-3xl p-3.5 border-2 border-white/20 shadow-[0_15px_35px_rgba(0,0,0,0.6)] backdrop-blur-xl flex items-center gap-3.5 transition-all hover:border-brand-yellow/80 hover:shadow-[0_0_30px_rgba(255,199,44,0.35)] shrink-0"
          >
            {/* Dish Image with Glowing Ring */}
            <div className="relative w-20 h-20 rounded-2xl overflow-hidden shrink-0 border-2 border-white/20 shadow-md">
              <Image
                src={dish.image}
                alt={dish.name}
                fill
                sizes="80px"
                className="object-cover group-hover:scale-110 transition-transform duration-500"
              />
              <div className="absolute top-1 left-1 bg-black/70 backdrop-blur-sm px-1.5 py-0.5 rounded-md text-[8px] font-black text-brand-yellow flex items-center gap-0.5">
                <Star className="w-2.5 h-2.5 fill-brand-yellow" /> {dish.rating}
              </div>
            </div>

            {/* Dish Info */}
            <div className="flex-1 min-w-0">
              <span className="text-[9px] font-black uppercase text-brand-yellow tracking-wider block truncate">
                {dish.tag}
              </span>
              <h4 className="text-sm font-black text-white uppercase truncate group-hover:text-brand-yellow transition-colors">
                {dish.name}
              </h4>
              <p className="text-[10px] text-white/60 font-semibold truncate mt-0.5">{dish.spice}</p>

              <div className="flex items-center justify-between mt-2 pt-1 border-t border-white/10">
                <span className="text-sm font-black text-brand-red">{dish.price}</span>
                <span className="text-[10px] font-black uppercase text-brand-yellow/90 group-hover:translate-x-1 transition-transform">
                  Add +
                </span>
              </div>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}
