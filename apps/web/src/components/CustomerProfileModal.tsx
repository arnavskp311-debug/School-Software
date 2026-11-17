'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  X,
  Phone,
  Sparkles,
  Heart,
  Flame,
  Check,
  Shield,
  Utensils,
  Award,
  Crown,
  CreditCard,
} from 'lucide-react';
import { sound } from '@/lib/sound';

export interface CustomerProfile {
  name: string;
  phone: string;
  avatarEmoji: string;
  membershipTier: string;
  loyaltyPoints: number;
  dietPreference: 'ALL' | 'VEG' | 'NON_VEG' | 'JAIN';
  spiceLevel: 'MILD' | 'MEDIUM' | 'EXTRA_HOT';
  defaultNote: string;
}

export const UNIFIED_DEFAULT_PROFILE: CustomerProfile = {
  name: 'Chetan Kaushik',
  phone: '+91 98765 43210',
  avatarEmoji: '👑',
  membershipTier: 'ROYAL VIP GOLD',
  loyaltyPoints: 1450,
  dietPreference: 'ALL',
  spiceLevel: 'MEDIUM',
  defaultNote: 'Less oil, serve extra mint chutney & onions',
};

interface Props {
  isOpen: boolean;
  onClose: () => void;
  tableNumber: string;
  onProfileUpdated?: (profile: CustomerProfile) => void;
}

export default function CustomerProfileModal({
  isOpen,
  onClose,
  tableNumber,
  onProfileUpdated,
}: Props) {
  const [profile, setProfile] = useState<CustomerProfile>(UNIFIED_DEFAULT_PROFILE);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const emojis = ['👑', '😋', '🔥', '🦁', '🌿', '🍗', '🥑', '⚡'];

  // Load from localStorage or set unified default
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('qr_rms_customer_profile');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          setProfile({ ...UNIFIED_DEFAULT_PROFILE, ...parsed });
        } catch (e) {
          console.error(e);
        }
      } else {
        // Save default so it persists everywhere
        localStorage.setItem('qr_rms_customer_profile', JSON.stringify(UNIFIED_DEFAULT_PROFILE));
        setProfile(UNIFIED_DEFAULT_PROFILE);
      }
    }
  }, [isOpen]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    sound.playTap();
    if (typeof window !== 'undefined') {
      localStorage.setItem('qr_rms_customer_profile', JSON.stringify(profile));
    }
    setSavedSuccess(true);
    if (onProfileUpdated) onProfileUpdated(profile);

    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 800);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.65 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black z-50 backdrop-blur-md"
          />

          {/* Modal Drawer */}
          <motion.div
            initial={{ y: '100%', opacity: 0.5 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0 }}
            transition={{ type: 'spring', damping: 26, stiffness: 280 }}
            className="fixed bottom-0 left-0 right-0 z-50 max-w-lg mx-auto bg-[#140D0E] text-white rounded-t-[2.5rem] border-t-3 border-x-3 border-white/20 shadow-2xl p-6 max-h-[90vh] overflow-y-auto"
          >
            {/* Header with VIP Badge */}
            <div className="flex items-center justify-between border-b border-white/15 pb-4 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-yellow to-amber-500 border-2 border-black flex items-center justify-center text-2xl shadow-md">
                  {profile.avatarEmoji}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-black uppercase text-white leading-tight">
                      {profile.name || 'Diner Profile'}
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-brand-yellow text-black border border-black flex items-center gap-1 shadow-sm">
                      <Crown className="w-3 h-3 fill-black" /> VIP
                    </span>
                  </div>
                  <p className="text-xs font-bold text-brand-yellow mt-0.5">
                    Table {tableNumber} • Unified Session Profile
                  </p>
                </div>
              </div>

              <button
                onClick={onClose}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* VIP Loyalty Card Banner */}
            <div className="bg-gradient-to-r from-amber-600/30 via-yellow-500/20 to-brand-red/30 rounded-2xl p-4 border border-brand-yellow/30 mb-5 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-black uppercase text-brand-yellow tracking-widest block">
                  ROYAL REWARDS MEMBERSHIP
                </span>
                <span className="text-xl font-black text-white">{profile.loyaltyPoints} Dining Points</span>
                <p className="text-[11px] text-white/70 font-semibold mt-0.5">
                  Worth ₹{Math.floor(profile.loyaltyPoints / 10)} instant savings at counter!
                </p>
              </div>
              <Award className="w-10 h-10 text-brand-yellow stroke-[1.5]" />
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {/* Avatar Selector */}
              <div>
                <label className="block text-[11px] font-black uppercase text-white/60 tracking-wider mb-2">
                  Select Your Foodie Avatar:
                </label>
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {emojis.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => {
                        sound.playTap();
                        setProfile((p) => ({ ...p, avatarEmoji: em }));
                      }}
                      className={`w-10 h-10 rounded-2xl text-xl flex items-center justify-center border-2 transition-transform shrink-0 ${
                        profile.avatarEmoji === em
                          ? 'bg-brand-yellow text-black border-black shadow-[0_0_15px_#FFC72C] scale-110'
                          : 'bg-white/10 border-white/15 hover:border-white/40'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              {/* Name & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-black uppercase text-white/70 mb-1">
                    Your Full Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Chetan Kaushik"
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-white/10 border border-white/20 text-xs font-bold text-white focus:outline-none focus:border-brand-yellow"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase text-white/70 mb-1">
                    Mobile Phone
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
                    <input
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={profile.phone}
                      onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-2xl bg-white/10 border border-white/20 text-xs font-bold text-white focus:outline-none focus:border-brand-yellow"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Dietary Preference Filter */}
              <div>
                <label className="block text-[11px] font-black uppercase text-white/70 mb-1.5">
                  Default Food Dietary Mode
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { key: 'ALL', label: 'All Dishes', icon: '🍽️' },
                    { key: 'VEG', label: 'Pure Veg', icon: '🌿' },
                    { key: 'NON_VEG', label: 'Non-Veg', icon: '🍗' },
                    { key: 'JAIN', label: 'Jain Friendly', icon: '🌱' },
                  ].map((d) => (
                    <button
                      key={d.key}
                      type="button"
                      onClick={() => {
                        sound.playTap();
                        setProfile({ ...profile, dietPreference: d.key as any });
                      }}
                      className={`py-2 px-2 rounded-xl text-xs font-black uppercase flex items-center justify-center gap-1.5 border-2 transition-all ${
                        profile.dietPreference === d.key
                          ? 'bg-brand-red text-white border-white/40 shadow-md'
                          : 'bg-white/10 text-white/70 border-white/10 hover:bg-white/15'
                      }`}
                    >
                      <span>{d.icon}</span>
                      <span>{d.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Spice Tolerance Level */}
              <div>
                <label className="block text-[11px] font-black uppercase text-white/70 mb-1.5">
                  Spice Tolerance Level
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: 'MILD', label: 'Mild Flavor', icon: '🌶️' },
                    { key: 'MEDIUM', label: 'Medium Spice', icon: '🌶️🌶️' },
                    { key: 'EXTRA_HOT', label: 'Fiery Indian', icon: '🔥' },
                  ].map((s) => (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => {
                        sound.playTap();
                        setProfile({ ...profile, spiceLevel: s.key as any });
                      }}
                      className={`py-2 px-2 rounded-xl text-[11px] font-black uppercase flex flex-col items-center justify-center gap-0.5 border-2 transition-all ${
                        profile.spiceLevel === s.key
                          ? 'bg-brand-yellow text-black border-black shadow-md'
                          : 'bg-white/10 text-white/70 border-white/10'
                      }`}
                    >
                      <span>{s.icon}</span>
                      <span>{s.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Default Cooking Note */}
              <div>
                <label className="block text-[11px] font-black uppercase text-white/70 mb-1">
                  Default Cooking Note (Auto-Attached to Chef Ticket)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Less oil, extra crispy naan, serve onions"
                  value={profile.defaultNote}
                  onChange={(e) => setProfile({ ...profile, defaultNote: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-white/10 border border-white/20 text-xs font-semibold text-white focus:outline-none focus:border-brand-yellow"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-2">
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="submit"
                  className={`w-full py-4 rounded-2xl font-black text-xs uppercase tracking-wider border-2 border-white/30 shadow-[0_10px_25px_rgba(218,41,28,0.5)] flex items-center justify-center gap-2 transition-all ${
                    savedSuccess
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gradient-to-r from-brand-red to-brand-orange text-white'
                  }`}
                >
                  {savedSuccess ? (
                    <>
                      <Check className="w-4 h-4 stroke-[3]" /> Profile Saved Across All Pages!
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-brand-yellow" /> Update Unified Profile
                    </>
                  )}
                </motion.button>
              </div>
            </form>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
