'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  ShieldCheck,
  ChefHat,
  Bell,
  KeyRound,
  ArrowRight,
  Flame,
  Sparkles,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Zap,
  CheckCircle2,
  AlertCircle,
  Home,
} from 'lucide-react';
import ParticleCanvas from '@/components/ParticleCanvas';
import { sound } from '@/lib/sound';

type RoleKey = 'ADMIN' | 'KITCHEN' | 'WAITER';

const ROLE_PRESETS: Record<
  RoleKey,
  { title: string; email: string; pass: string; icon: any; color: string; route: string; badge: string }
> = {
  ADMIN: {
    title: 'Manager / Admin',
    email: 'admin@restaurant.com',
    pass: 'admin123',
    icon: ShieldCheck,
    color: 'from-amber-500 to-yellow-600',
    route: '/admin',
    badge: 'FULL ACCESS',
  },
  KITCHEN: {
    title: 'Kitchen Chef',
    email: 'chef@restaurant.com',
    pass: 'chef123',
    icon: ChefHat,
    color: 'from-brand-red to-orange-600',
    route: '/kitchen',
    badge: 'KDS SCREEN',
  },
  WAITER: {
    title: 'Floor Waiter',
    email: 'waiter@restaurant.com',
    pass: 'waiter123',
    icon: Bell,
    color: 'from-emerald-500 to-teal-600',
    route: '/waiter',
    badge: 'DISPATCH READY',
  },
};

export default function AwardWinningLoginPage() {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<RoleKey>('ADMIN');
  const [email, setEmail] = useState(ROLE_PRESETS.ADMIN.email);
  const [password, setPassword] = useState(ROLE_PRESETS.ADMIN.pass);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

  // 3D Tilt Card Physics with Framer Motion Springs
  const cardRef = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { damping: 24, stiffness: 220 };
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [10, -10]), springConfig);
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-10, 10]), springConfig);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  // Switch role preset
  const handleSelectRole = (role: RoleKey) => {
    sound.playTap();
    setSelectedRole(role);
    setEmail(ROLE_PRESETS[role].email);
    setPassword(ROLE_PRESETS[role].pass);
    setError(null);
  };

  // Authenticate
  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!email || !password) {
      setError('Please provide your staff email and password.');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed.');
      }

      sound.playTap();
      setIsSuccess(true);

      // Save session
      localStorage.setItem('qr_rms_token', data.token);
      localStorage.setItem('qr_rms_user', JSON.stringify(data.user));

      // Confetti burst
      confetti({
        particleCount: 100,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#DA291C', '#FFC72C', '#FF6B00', '#10B981'],
      });

      // Target route
      const targetRoute =
        data.user.role === 'ADMIN'
          ? '/admin'
          : data.user.role === 'KITCHEN'
          ? '/kitchen'
          : data.user.role === 'WAITER'
          ? '/waiter'
          : '/';

      setTimeout(() => {
        router.push(targetRoute);
      }, 700);
    } catch (err: any) {
      setError(err.message || 'Server connection failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#0A0708] text-white flex flex-col justify-between overflow-hidden selection:bg-brand-red selection:text-white">
      {/* 3D Animated Ambient Particles Background */}
      <ParticleCanvas />

      {/* Atmospheric Glow Mesh Orbs */}
      <div className="pointer-events-none fixed -top-40 -left-40 w-96 h-96 rounded-full bg-brand-red/25 blur-[130px]" />
      <div className="pointer-events-none fixed top-1/2 -right-40 w-96 h-96 rounded-full bg-brand-orange/20 blur-[140px]" />
      <div className="pointer-events-none fixed -bottom-40 left-1/3 w-96 h-96 rounded-full bg-brand-yellow/15 blur-[150px]" />

      {/* Top Navigation */}
      <header className="relative z-20 max-w-6xl mx-auto w-full px-4 sm:px-8 pt-6 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-11 h-11 rounded-2xl bg-brand-red flex items-center justify-center text-white border border-white/20 shadow-[0_0_20px_rgba(218,41,28,0.4)] group-hover:scale-105 transition-transform">
            <Flame className="w-6 h-6 fill-brand-yellow stroke-brand-yellow" />
          </div>
          <div>
            <span className="font-black text-xl tracking-tight uppercase flex items-center gap-2">
              Royal Rasoi <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-white/10 text-brand-yellow border border-white/10">RMS</span>
            </span>
            <span className="text-[11px] font-semibold text-white/50 block">Next-Gen Real-Time Floor Engine</span>
          </div>
        </Link>

        <Link
          href="/"
          className="px-4 py-2 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-black uppercase flex items-center gap-1.5 backdrop-blur-md transition-all shadow-sm"
        >
          <Home className="w-4 h-4 text-brand-yellow" />
          <span className="hidden sm:inline">Demo Hub</span>
        </Link>
      </header>

      {/* Main 3D Card Section */}
      <main className="relative z-20 flex-1 flex items-center justify-center px-4 py-10">
        <div className="max-w-md w-full" style={{ perspective: 1200 }}>
          <motion.div
            ref={cardRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            style={{
              rotateX,
              rotateY,
              transformStyle: 'preserve-3d',
            }}
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', damping: 20, stiffness: 200 }}
            className="relative rounded-[2.5rem] bg-gradient-to-b from-white/[0.12] to-white/[0.04] p-7 sm:p-9 border-2 border-white/20 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.8),0_0_30px_rgba(218,41,28,0.2)] backdrop-blur-2xl overflow-hidden"
          >
            {/* Dynamic Card Spotlight Glow that follows cursor */}
            <div
              className="pointer-events-none absolute -inset-px rounded-[2.5rem] opacity-40 transition-opacity"
              style={{
                background:
                  'radial-gradient(600px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), rgba(255,255,255,0.15), transparent 40%)',
              }}
            />

            {/* Header with Two-Word Kinetic Anchor */}
            <div className="text-center mb-7 relative" style={{ transform: 'translateZ(30px)' }}>
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', delay: 0.1 }}
                className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-brand-red to-brand-orange flex items-center justify-center text-white mx-auto mb-4 border-2 border-white/30 shadow-[0_10px_25px_rgba(218,41,28,0.5)]"
              >
                <KeyRound className="w-8 h-8 stroke-[2.5]" />
              </motion.div>

              <span className="text-[11px] font-black uppercase tracking-widest text-brand-yellow">
                ENTER RESTAURANT TERMINAL
              </span>
              <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white mt-1">
                ACCESS SYSTEM.
              </h1>
              <p className="text-xs font-semibold text-white/60 mt-1">
                Select your staff terminal or click Quick Launch
              </p>
            </div>

            {/* 3D Role Switcher Pill Tabs */}
            <div
              className="bg-black/40 p-1.5 rounded-2xl border border-white/10 grid grid-cols-3 gap-1 mb-6 relative"
              style={{ transform: 'translateZ(20px)' }}
            >
              {(Object.keys(ROLE_PRESETS) as RoleKey[]).map((rKey) => {
                const item = ROLE_PRESETS[rKey];
                const Icon = item.icon;
                const isSelected = selectedRole === rKey;

                return (
                  <button
                    key={rKey}
                    type="button"
                    onClick={() => handleSelectRole(rKey)}
                    className="relative py-2.5 px-2 rounded-xl text-xs font-black uppercase flex flex-col items-center justify-center gap-1 transition-colors z-10"
                  >
                    {isSelected && (
                      <motion.div
                        layoutId="activeRoleTab"
                        transition={{ type: 'spring', stiffness: 380, damping: 26 }}
                        className="absolute inset-0 rounded-xl bg-gradient-to-r from-brand-red to-brand-orange border border-white/30 shadow-[0_4px_12px_rgba(218,41,28,0.5)] z-[-1]"
                      />
                    )}
                    <Icon className={`w-4 h-4 ${isSelected ? 'text-white' : 'text-white/50'}`} />
                    <span className={`text-[10px] tracking-tight ${isSelected ? 'text-white' : 'text-white/60'}`}>
                      {rKey === 'ADMIN' ? 'Manager' : rKey === 'KITCHEN' ? 'Kitchen' : 'Waiter'}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Error Banner */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 rounded-2xl bg-red-500/20 border border-red-500/40 text-red-300 text-xs font-bold mb-4 flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </motion.div>
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-4" style={{ transform: 'translateZ(25px)' }}>
              <div>
                <label className="block text-[11px] font-black uppercase tracking-wider text-white/70 mb-1.5">
                  Terminal Account
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@restaurant.com"
                    className="w-full pl-10 pr-4 py-3 rounded-2xl bg-black/40 border-2 border-white/15 text-xs font-bold text-white placeholder:text-white/30 focus:outline-none focus:border-brand-yellow transition-colors shadow-inner"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-black uppercase tracking-wider text-white/70 mb-1.5">
                  Access Key / Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-11 py-3 rounded-2xl bg-black/40 border-2 border-white/15 text-xs font-bold text-white placeholder:text-white/30 focus:outline-none focus:border-brand-yellow transition-colors shadow-inner"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white p-1"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* High-Impact Sign In Button */}
              <motion.button
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.95, y: 3 }}
                type="submit"
                disabled={loading || isSuccess}
                className="w-full mt-2 py-4 rounded-2xl bg-gradient-to-r from-brand-red via-brand-orange to-brand-red bg-[length:200%_auto] hover:bg-right text-white font-black text-xs uppercase tracking-wider border-2 border-white/30 shadow-[0_10px_25px_rgba(218,41,28,0.5)] flex items-center justify-center gap-2 transition-all"
              >
                {isSuccess ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                    <span>Access Granted! Opening...</span>
                  </>
                ) : loading ? (
                  <span>Authenticating Credentials...</span>
                ) : (
                  <>
                    <span>Enter {ROLE_PRESETS[selectedRole].title}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </motion.button>
            </form>

            {/* Quick 1-Tap Fast Launch Bar */}
            <div className="mt-6 pt-5 border-t border-white/10" style={{ transform: 'translateZ(15px)' }}>
              <div className="flex items-center justify-between text-[10px] font-bold text-white/50 mb-2">
                <span className="uppercase tracking-wider">Fast 1-Click Launch:</span>
                <span className="text-brand-yellow font-extrabold flex items-center gap-1">
                  <Zap className="w-3 h-3 fill-brand-yellow" /> Instant Auth
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(ROLE_PRESETS) as RoleKey[]).map((rk) => {
                  const item = ROLE_PRESETS[rk];
                  return (
                    <button
                      key={rk}
                      onClick={() => {
                        handleSelectRole(rk);
                        handleSubmit();
                      }}
                      className="py-2 px-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-[10px] font-black uppercase flex items-center justify-center gap-1 text-white/80 hover:text-white transition-colors"
                    >
                      <span>{rk === 'ADMIN' ? '🛡️ Admin' : rk === 'KITCHEN' ? '👨‍🍳 KDS' : '🤵 Waiter'}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-20 text-center text-xs font-semibold text-white/40 pb-6 px-4">
        Royal Rasoi RMS • Awwwards-Caliber Kinetic Architecture • Phase 1 MVP
      </footer>
    </div>
  );
}
