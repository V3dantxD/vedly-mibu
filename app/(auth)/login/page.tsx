'use client';

import { signIn } from 'next-auth/react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import {
  Sparkles, Zap, Calendar, Users, BarChart3, ArrowRight, CheckCircle2,
  Shield, RefreshCw, ShieldAlert, Award, Mail, TrendingUp, Lock,
  Target, FileDown, Bell, ChevronRight
} from 'lucide-react';
import Image from 'next/image';

function AuthErrorAlert() {
  const searchParams = useSearchParams();
  const error = searchParams.get('error');

  if (!error) return null;

  let errorMessage = 'Authentication failed. Please try signing in again.';
  if (error === 'AccessDenied') {
    errorMessage = 'Access Denied: Could not complete sign-in. Check server database connection (MongoDB Atlas IP Whitelist) or Google OAuth config.';
  } else if (error === 'OAuthSignin' || error === 'OAuthCallback') {
    errorMessage = 'OAuth Error: Please verify Authorized Redirect URIs in Google Cloud Console.';
  }

  return (
    <div className="w-full bg-rose-600 text-white border-b border-rose-700 px-6 py-3 text-center text-xs sm:text-sm font-medium flex items-center justify-center gap-2 z-50 shadow-md">
      <ShieldAlert size={18} className="shrink-0 text-rose-100" />
      <span>{errorMessage}</span>
    </div>
  );
}

export default function LoginPage() {
  const [mockAmount, setMockAmount] = useState('0');
  const [mockCategory, setMockCategory] = useState('food');
  const [demoStep, setDemoStep] = useState<'amount' | 'details' | 'success'>('amount');
  const [loggedDemoTx, setLoggedDemoTx] = useState<{ amount: string; category: string } | null>(null);

  const handleGoogleSignIn = () => {
    signIn('google', { callbackUrl: '/' });
  };

  const pressDemoKey = (val: string) => {
    if (demoStep !== 'amount') return;
    if (val === '⌫') {
      setMockAmount(prev => prev.length <= 1 ? '0' : prev.slice(0, -1));
    } else if (val === '.') {
      if (!mockAmount.includes('.')) setMockAmount(prev => prev + '.');
    } else {
      setMockAmount(prev => prev === '0' ? val : prev + val);
    }
  };

  const confirmDemo = () => {
    if (parseFloat(mockAmount) <= 0) return;
    setDemoStep('details');
  };

  const saveDemo = () => {
    setLoggedDemoTx({ amount: mockAmount, category: mockCategory });
    setDemoStep('success');
  };

  const resetDemo = () => {
    setMockAmount('0');
    setMockCategory('food');
    setDemoStep('amount');
    setLoggedDemoTx(null);
  };

  return (
    <div className="w-full min-h-dvh bg-background text-foreground flex flex-col overflow-x-hidden select-none">

      {/* ── STICKY NAV ── */}
      <header className="sticky top-0 z-50 w-full bg-background/80 backdrop-blur-xl border-b border-border/60">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl overflow-hidden relative shadow-sm">
              <Image src="/logo.jpg" alt="mibu logo" fill sizes="36px" className="object-cover" priority />
            </div>
            <div className="leading-tight">
              <span className="font-black text-lg tracking-tight text-foreground block">mibu</span>
              <span className="text-eyebrow text-muted-foreground font-bold tracking-widest uppercase">Budget Room</span>
            </div>
          </div>
          <button
            onClick={handleGoogleSignIn}
            className="px-5 py-2 rounded-xl bg-foreground text-background text-xs font-black transition-all hover:opacity-90 hover:scale-[1.02] active:scale-[0.97] cursor-pointer"
          >
            Get Started →
          </button>
        </div>
      </header>
      <Suspense fallback={null}>
        <AuthErrorAlert />
      </Suspense>

      {/* ════════════════════════════════════════════
          SECTION 1 — HERO
          Dark atmosphere, full viewport, diagonal gradient, phone simulator
      ════════════════════════════════════════════ */}
      <section className="relative w-full min-h-[100vh] bg-zinc-950 flex flex-col items-center justify-center overflow-hidden">
        {/* Radial glow background */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-violet-600/10 blur-[120px]" />
          <div className="absolute bottom-0 right-0 w-[300px] h-[300px] rounded-full bg-blue-600/8 blur-[80px]" />
        </div>

        {/* Grid texture */}
        <div className="absolute inset-0 opacity-[0.03]"
          style={{ backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)', backgroundSize: '40px 40px' }} />

        <div className="relative z-10 max-w-7xl w-full mx-auto px-6 py-20 grid grid-cols-1 lg:grid-cols-12 gap-16 items-center">
          {/* Left: Phone Simulator */}
          <div className="lg:col-span-5 flex justify-center order-2 lg:order-1">
            <div className="w-full max-w-[300px] aspect-[9/19] rounded-[2.8rem] bg-zinc-900 border-[5px] border-zinc-700/80 p-3 shadow-2xl shadow-black/60 relative flex flex-col overflow-hidden">
              <div className="absolute top-3 left-1/2 -translate-x-1/2 w-24 h-3.5 rounded-full bg-zinc-800 z-30" />
              <div className="w-full h-full rounded-[2.2rem] bg-black p-4 pt-8 flex flex-col justify-between overflow-hidden text-white">
                <AnimatePresence mode="wait">
                  {demoStep === 'amount' && (
                    <motion.div key="amount" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="flex-1 flex flex-col justify-between">
                      <div className="text-center pt-4">
                        <span className="text-[9px] text-white/30 font-bold uppercase tracking-wider block mb-2">Live Demo</span>
                        <div className="text-4xl font-black tracking-tight text-white tabular-nums">
                          ₹{parseFloat(mockAmount).toLocaleString('en-IN')}
                        </div>
                        <span className="text-[9px] text-white/25 mt-1 block">Tap keys below</span>
                      </div>
                      <div className="space-y-1.5">
                        <div className="grid grid-cols-3 gap-1.5">
                          {['1','2','3','4','5','6','7','8','9','.','0','⌫'].map(k => (
                            <button key={k} onClick={() => pressDemoKey(k)}
                              className="h-10 rounded-2xl bg-zinc-900 active:bg-white active:text-black font-black text-sm flex items-center justify-center transition-colors cursor-pointer border border-zinc-800">
                              {k}
                            </button>
                          ))}
                        </div>
                        <button onClick={confirmDemo} disabled={parseFloat(mockAmount) <= 0}
                          className="w-full h-10 rounded-2xl bg-violet-600 text-white font-black text-xs flex items-center justify-center gap-1.5 disabled:opacity-30 cursor-pointer">
                          Next <ArrowRight size={12} />
                        </button>
                      </div>
                    </motion.div>
                  )}
                  {demoStep === 'details' && (
                    <motion.div key="details" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="flex-1 flex flex-col justify-between">
                      <div className="space-y-3 pt-2">
                        <div className="text-center">
                          <span className="text-[9px] text-white/30 uppercase font-bold">Amount</span>
                          <div className="text-2xl font-black text-white">₹{mockAmount}</div>
                        </div>
                        <div>
                          <p className="text-[9px] text-white/40 uppercase font-black mb-1.5">Category</p>
                          <div className="grid grid-cols-2 gap-1">
                            {['food','shopping','coffee','bills'].map(c => (
                              <button key={c} onClick={() => setMockCategory(c)}
                                className={`py-1.5 rounded-lg text-[9px] font-bold capitalize border cursor-pointer transition-all ${mockCategory===c?'bg-white text-black border-white':'bg-zinc-900 border-zinc-800 text-white/60'}`}>
                                {c}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-1.5">
                        <button onClick={() => setDemoStep('amount')} className="flex-1 py-2 rounded-lg bg-zinc-800 text-white font-black text-[9px] cursor-pointer">Back</button>
                        <button onClick={saveDemo} className="flex-1 py-2 rounded-lg bg-violet-600 text-white font-black text-[9px] cursor-pointer">Save</button>
                      </div>
                    </motion.div>
                  )}
                  {demoStep === 'success' && (
                    <motion.div key="success" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
                      <div className="w-14 h-14 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center">
                        <CheckCircle2 size={26} className="text-green-400" />
                      </div>
                      <div>
                        <p className="font-black text-white text-sm">Logged!</p>
                        <p className="text-[10px] text-white/40 mt-1">₹{loggedDemoTx?.amount} · {loggedDemoTx?.category}</p>
                      </div>
                      <button onClick={resetDemo} className="text-[9px] font-bold text-white/40 hover:text-white flex items-center gap-1 cursor-pointer">
                        <RefreshCw size={10} /> Reset
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {/* Right: Hero Copy */}
          <div className="lg:col-span-7 space-y-8 order-1 lg:order-2 text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-300 text-[10px] font-black tracking-widest uppercase">
              <Sparkles size={10} className="animate-pulse" /> Personal Finance, Reimagined
            </div>
            <h1 className="text-5xl sm:text-7xl font-black tracking-tight text-white leading-[0.9] relative">
              Budget<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-blue-400">without</span><br />
              the noise.
            </h1>
            <p className="text-base text-zinc-400 max-w-md font-medium leading-relaxed">
              A premium expense tracker built for speed, transparency, and shared money management. No ads. No bloat. Just clarity.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <button onClick={handleGoogleSignIn} id="google-sign-in"
                className="group flex items-center justify-center gap-3 px-7 py-4 rounded-2xl bg-white text-black font-black text-sm transition-all hover:bg-zinc-100 active:scale-[0.98] cursor-pointer shadow-xl shadow-white/10">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                Continue with Google
                <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
            <div className="flex items-center gap-6 pt-2">
              {[['Free','Forever'],['No','Ads'],['Open','Source']].map(([a,b]) => (
                <div key={a} className="text-center">
                  <div className="text-xs font-black text-white">{a}</div>
                  <div className="text-[9px] text-zinc-500 font-bold">{b}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Scroll cue */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 text-zinc-600 animate-bounce">
          <span className="text-[9px] font-bold tracking-widest uppercase">Scroll</span>
          <div className="w-px h-8 bg-gradient-to-b from-zinc-600 to-transparent" />
        </div>
      </section>

      {/* ════════════════════════════════════════════
          SECTION 2 — INSTANT NUMPAD
          Warm amber/orange left-heavy diagonal split
      ════════════════════════════════════════════ */}
      <section className="relative w-full overflow-hidden bg-amber-950">
        <div className="absolute inset-0 bg-gradient-to-br from-amber-900 via-amber-950 to-zinc-950" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl" />

        <div className="relative z-10 max-w-7xl mx-auto px-6 py-24 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Visual: Giant numpad sketch */}
          <div className="flex items-center justify-center">
            <div className="relative w-72 h-72">
              {/* Decorative circles */}
              <div className="absolute inset-0 rounded-full border border-amber-500/10" />
              <div className="absolute inset-6 rounded-full border border-amber-500/15" />
              {/* Numpad grid */}
              <div className="absolute inset-12 grid grid-cols-3 gap-3 p-4">
                {['1','2','3','4','5','6','7','8','9'].map((n, i) => (
                  <motion.div key={n}
                    initial={{ opacity: 0, scale: 0 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.06, type: 'spring' }}
                    viewport={{ once: true }}
                    className="aspect-square rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-300 font-black text-lg">
                    {n}
                  </motion.div>
                ))}
              </div>
              {/* Central amount display */}
              <div className="absolute -bottom-4 -right-4 px-5 py-3 rounded-2xl bg-amber-500 text-black font-black text-sm shadow-lg shadow-amber-500/30">
                ₹560 ↵
              </div>
            </div>
          </div>

          {/* Copy */}
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[10px] font-black tracking-widest uppercase">
                <Zap size={10} className="animate-pulse" /> Feature 01
              </div>
              <div className="text-[10px] text-amber-600 font-black tracking-widest uppercase">The 3-Second Entry</div>
            </div>
            <h2 className="text-4xl sm:text-5xl font-black text-white leading-tight">
              Log it before<br />you forget it.
            </h2>
            <p className="text-amber-200/60 text-sm leading-relaxed font-medium">
              Other apps force you through keyboard pop-ups, category menus and save dialogs. mibu&apos;s numpad gets you from pocket to logged in under 3 seconds — every single time.
            </p>
            <div className="space-y-3">
              {[
                ['Tap numbers', 'Custom web numpad — no mobile keyboard jitter'],
                ['Pick category', 'One-tap category chips, not a buried dropdown'],
                ['Hit save', 'Entry lands in your ledger instantly'],
              ].map(([title, desc], i) => (
                <div key={title} className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-amber-500/20 border border-amber-500/30 flex items-center justify-center shrink-0 mt-0.5">
                    <span className="text-[9px] font-black text-amber-400">{i+1}</span>
                  </div>
                  <div>
                    <p className="text-xs font-black text-amber-100">{title}</p>
                    <p className="text-[11px] text-amber-300/50">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════
          SECTION 3 — CALENDAR HEATMAP
          Clean white / very light mint, data-forward
      ════════════════════════════════════════════ */}
      <section className="relative w-full overflow-hidden bg-white dark:bg-zinc-50">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top_left,_#d1fae5_0%,_transparent_60%)]" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 py-24 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Copy */}
          <div className="space-y-6 order-2 lg:order-1">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 border border-emerald-200 text-emerald-700 text-[10px] font-black tracking-widest uppercase">
                <Calendar size={10} /> Feature 02
              </div>
              <div className="text-[10px] text-emerald-500 font-black tracking-widest uppercase">The Calendar Heatmap</div>
            </div>
            <h2 className="text-4xl sm:text-5xl font-black text-zinc-900 leading-tight">
              See your money<br />in time.
            </h2>
            <p className="text-zinc-500 text-sm leading-relaxed font-medium">
              Transaction lists are noise. mibu maps your daily spend onto a living calendar — the darker the cell, the heavier the spend. Patterns emerge before you even look for them.
            </p>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'Spend spikes', desc: 'Spot heavy days at a glance', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
                { label: 'Empty days', desc: 'Track disciplined no-spend days', color: 'bg-zinc-100 text-zinc-500 border-zinc-200' },
                { label: 'Patterns', desc: 'Weekend vs weekday habits', color: 'bg-teal-100 text-teal-700 border-teal-200' },
                { label: 'Month view', desc: 'Zoom out on any month', color: 'bg-cyan-100 text-cyan-700 border-cyan-200' },
              ].map(({ label, desc, color }) => (
                <div key={label} className={`p-3 rounded-xl border ${color} space-y-0.5`}>
                  <p className="text-[11px] font-black">{label}</p>
                  <p className="text-[10px] opacity-70">{desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Visual: Calendar mockup */}
          <div className="order-1 lg:order-2 flex justify-center">
            <div className="w-full max-w-[340px] p-5 rounded-3xl bg-white shadow-2xl shadow-zinc-200 border border-zinc-100">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-black text-zinc-900">July 2026</span>
                <span className="text-[10px] text-zinc-400 font-bold">₹18,240 spent</span>
              </div>
              <div className="grid grid-cols-7 gap-1.5 text-center text-[9px] font-black text-zinc-400 mb-2">
                {['M','T','W','T','F','S','S'].map((d,i) => <span key={i}>{d}</span>)}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {[
                  ...Array(1).fill(null),
                  ...[ {v:120,h:'low'},{v:0,h:'none'},{v:890,h:'high'},{v:200,h:'med'},{v:0,h:'none'},{v:440,h:'med'},
                  {v:1200,h:'v-high'},{v:310,h:'med'},{v:0,h:'none'},{v:560,h:'high'},{v:90,h:'low'},{v:720,h:'high'},{v:0,h:'none'},
                  {v:1450,h:'v-high'},{v:200,h:'med'},{v:330,h:'med'},{v:0,h:'none'},{v:870,h:'high'},{v:150,h:'low'},{v:600,h:'high'},
                  {v:0,h:'none'},{v:420,h:'med'},{v:880,h:'high'},{v:100,h:'low'},{v:1100,h:'v-high'},{v:0,h:'none'},{v:550,h:'high'},
                  {v:0,h:'none'},{v:330,h:'med'},{v:710,h:'high'},{v:80,h:'low'}
                ]
                ].map((cell, i) => {
                  if (!cell) return <div key={i} />;
                  const heat: Record<string,string> = {
                    'none': 'bg-zinc-100 text-zinc-300',
                    'low': 'bg-emerald-100 text-emerald-600',
                    'med': 'bg-emerald-300 text-emerald-800',
                    'high': 'bg-emerald-500 text-white',
                    'v-high': 'bg-emerald-700 text-white',
                  };
                  return (
                    <div key={i} className={`aspect-square rounded-md flex items-center justify-center text-[7px] font-black ${heat[cell.h as string] || 'bg-zinc-100'}`}>
                      {i}
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 flex items-center gap-1.5">
                <span className="text-[8px] text-zinc-400 font-bold">Less</span>
                {['bg-zinc-100','bg-emerald-100','bg-emerald-300','bg-emerald-500','bg-emerald-700'].map((c,i) => (
                  <div key={i} className={`w-4 h-4 rounded-sm ${c}`} />
                ))}
                <span className="text-[8px] text-zinc-400 font-bold">More</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════
          SECTION 4 — GROUP LEDGERS
          Deep indigo / night-blue, multiplayer feel
      ════════════════════════════════════════════ */}
      <section className="relative w-full overflow-hidden bg-indigo-950">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,_#4f46e5_0%,_transparent_60%)] opacity-20" />
        {/* Floating avatar rings */}
        <div className="absolute top-12 right-12 w-32 h-32 rounded-full border border-indigo-500/10" />
        <div className="absolute top-20 right-20 w-16 h-16 rounded-full border border-indigo-500/20" />
        <div className="absolute bottom-12 left-8 w-24 h-24 rounded-full border border-blue-500/10" />

        <div className="relative z-10 max-w-7xl mx-auto px-6 py-24 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Copy */}
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-[10px] font-black tracking-widest uppercase">
                <Users size={10} /> Feature 03
              </div>
              <div className="text-[10px] text-indigo-400 font-black tracking-widest uppercase">Multiplayer Finance</div>
            </div>
            <h2 className="text-4xl sm:text-5xl font-black text-white leading-tight">
              Shared rooms.<br />Zero drama.
            </h2>
            <p className="text-indigo-200/50 text-sm leading-relaxed font-medium">
              Whether it&apos;s a trip, a flat, or a dinner split — mibu&apos;s group ledgers let everyone track together. Debts resolve to the fewest possible transfers. No calculator needed.
            </p>
            {/* Member avatars mockup */}
            <div className="p-5 rounded-2xl bg-indigo-900/40 border border-indigo-500/20 space-y-4">
              <p className="text-[10px] font-black text-indigo-400 uppercase tracking-wider">Goa Trip · 4 members</p>
              <div className="space-y-2">
                {[
                  { name: 'You', paid: 3200, owes: 0, color: 'bg-indigo-500' },
                  { name: 'Priya', paid: 800, owes: 600, color: 'bg-pink-500' },
                  { name: 'Arjun', paid: 0, owes: 1800, color: 'bg-blue-500' },
                  { name: 'Neha', paid: 400, owes: 800, color: 'bg-teal-500' },
                ].map(m => (
                  <div key={m.name} className="flex items-center gap-3">
                    <div className={`w-7 h-7 rounded-full ${m.color} flex items-center justify-center text-[9px] font-black text-white shrink-0`}>
                      {m.name[0]}
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-white">{m.name}</span>
                        <span className={`text-[10px] font-black ${m.owes > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                          {m.owes > 0 ? `owes ₹${m.owes}` : 'settled'}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-indigo-900 mt-1">
                        <div className={`h-full rounded-full ${m.color}`} style={{ width: `${Math.min((m.paid / 3200) * 100, 100)}%` }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="pt-2 border-t border-indigo-500/20 text-[10px] text-indigo-300/60 font-medium">
                ⚡ Simplified to 2 transfers · ₹5,000 total spend
              </div>
            </div>
          </div>

          {/* Visual: Transfer graph */}
          <div className="flex justify-center items-center">
            <div className="relative w-64 h-64">
              {[
                { label: 'You', x: 128, y: 20, color: '#6366f1' },
                { label: 'Priya', x: 240, y: 120, color: '#ec4899' },
                { label: 'Arjun', x: 180, y: 240, color: '#3b82f6' },
                { label: 'Neha', x: 50, y: 200, color: '#14b8a6' },
              ].map(({ label, x, y, color }) => (
                <div key={label} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: x, top: y }}>
                  <div className="w-12 h-12 rounded-full border-2 flex items-center justify-center font-black text-xs text-white shadow-lg"
                    style={{ backgroundColor: color + '33', borderColor: color }}>
                    {label[0]}
                  </div>
                  <p className="text-[9px] font-bold text-white/50 text-center mt-1">{label}</p>
                </div>
              ))}
              <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 256 256">
                <line x1="128" y1="20" x2="50" y2="200" stroke="#6366f1" strokeWidth="1.5" strokeDasharray="4,3" opacity="0.4" />
                <line x1="240" y1="120" x2="128" y2="20" stroke="#ec4899" strokeWidth="1.5" strokeDasharray="4,3" opacity="0.4" />
                <line x1="180" y1="240" x2="128" y2="20" stroke="#3b82f6" strokeWidth="1.5" strokeDasharray="4,3" opacity="0.4" />
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════
          SECTION 5 — PROPOSAL VOTING
          Cinematic dark rose / red: democratic tension
      ════════════════════════════════════════════ */}
      <section className="relative w-full overflow-hidden bg-rose-950">
        <div className="absolute inset-0 bg-gradient-to-tl from-rose-900/50 to-zinc-950" />
        <div className="absolute -top-20 -left-20 w-80 h-80 rounded-full bg-rose-600/5 blur-3xl" />

        <div className="relative z-10 max-w-7xl mx-auto px-6 py-24 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Visual: Proposal card */}
          <div className="flex justify-center order-2 lg:order-1">
            <div className="w-full max-w-[340px] space-y-3">
              {/* Proposal card */}
              <div className="p-5 rounded-2xl bg-rose-900/40 border border-rose-500/20 space-y-4 shadow-xl shadow-rose-950">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-black text-rose-400 uppercase tracking-wider">Pending Vote</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 text-[8px] font-black">2/3 needed</span>
                </div>
                <div>
                  <p className="text-xs font-black text-white">Edit expense: Groceries</p>
                  <p className="text-[10px] text-rose-300/50 mt-1">₹450 → ₹680 · proposed by Priya</p>
                </div>
                <div className="space-y-2">
                  {['You ✓', 'Arjun ✓', 'Neha ⋯'].map((v, i) => (
                    <div key={v} className="flex items-center gap-2">
                      <div className={`w-4 h-4 rounded-full border flex items-center justify-center text-[8px] ${i < 2 ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' : 'border-rose-500/30 text-rose-500/30'}`}>
                        {i < 2 ? '✓' : '·'}
                      </div>
                      <span className="text-[10px] font-bold text-white/60">{v}</span>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button className="py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-black text-[10px] cursor-pointer">✓ Approve</button>
                  <button className="py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 font-black text-[10px] cursor-pointer">✕ Reject</button>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-700/40 text-[10px] text-zinc-500 font-medium text-center">
                Passed when majority votes approve
              </div>
            </div>
          </div>

          {/* Copy */}
          <div className="space-y-6 order-1 lg:order-2">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[10px] font-black tracking-widest uppercase">
                <Shield size={10} /> Feature 04
              </div>
              <div className="text-[10px] text-rose-500 font-black tracking-widest uppercase">Democratic Voting</div>
            </div>
            <h2 className="text-4xl sm:text-5xl font-black text-white leading-tight">
              No edits without<br />consent.
            </h2>
            <p className="text-rose-200/40 text-sm leading-relaxed font-medium">
              A shared ledger must be trusted by everyone. Any change — adding members, editing amounts, closing the room — requires a group vote. No single person controls your data.
            </p>
            <div className="space-y-3 text-sm">
              {[
                ['✓', 'Majority must approve any edit'],
                ['✓', 'Proposer cannot vote on their own change'],
                ['✓', 'Creator can cancel proposals instantly'],
                ['✓', 'Full audit trail of all votes'],
              ].map(([icon, text]) => (
                <div key={text} className="flex items-center gap-3 text-rose-200/60 font-medium text-xs">
                  <span className="text-rose-400 font-black">{icon}</span> {text}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════
          SECTION 6 — MEMBER REMOVAL
          Hard zinc/charcoal with amber warning accents
      ════════════════════════════════════════════ */}
      <section className="relative w-full overflow-hidden bg-zinc-900">
        <div className="absolute right-0 top-0 h-full w-1/3 bg-gradient-to-l from-amber-500/3 to-transparent" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 py-24 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Copy */}
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-black tracking-widest uppercase">
                <ShieldAlert size={10} /> Feature 05
              </div>
              <div className="text-[10px] text-amber-600 font-black tracking-widest uppercase">Fair Eviction Protocol</div>
            </div>
            <h2 className="text-4xl sm:text-5xl font-black text-white leading-tight">
              Removing someone<br />is democratic too.
            </h2>
            <p className="text-zinc-400 text-sm leading-relaxed font-medium">
              Eviction proposals automatically exclude the target member from voting — preventing bias. A strict majority of remaining members must agree. Clean, fair, and deadlock-proof.
            </p>
            {/* Rule box */}
            <div className="p-5 rounded-2xl bg-amber-500/5 border border-amber-500/15 space-y-3">
              <p className="text-[10px] font-black text-amber-500 uppercase tracking-wider">The Rule</p>
              <div className="font-mono text-sm text-white/80 bg-zinc-950/60 p-3 rounded-xl border border-zinc-700/50">
                votes_needed = <span className="text-amber-400">⌊eligible / 2⌋ + 1</span>
              </div>
              <p className="text-[11px] text-zinc-500 font-medium">
                Where eligible = all members excluding the person being removed.
              </p>
            </div>
          </div>

          {/* Visual: Eviction diagram */}
          <div className="flex justify-center">
            <div className="w-full max-w-[320px] space-y-3">
              {[
                { name: 'Admin (You)', status: 'votes', color: 'bg-amber-500', vote: '✓ Voted' },
                { name: 'Priya', status: 'votes', color: 'bg-pink-500', vote: '✓ Voted' },
                { name: 'Arjun', status: 'excluded', color: 'bg-zinc-600', vote: '⊘ Cannot vote' },
              ].map(m => (
                <div key={m.name} className={`flex items-center gap-3 p-3 rounded-xl border ${m.status === 'excluded' ? 'bg-zinc-800/40 border-zinc-700/30 opacity-50' : 'bg-zinc-800/70 border-zinc-600/40'}`}>
                  <div className={`w-8 h-8 rounded-full ${m.color} flex items-center justify-center font-black text-xs text-white shrink-0`}>
                    {m.name[0]}
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-bold text-white">{m.name}</p>
                    <p className={`text-[10px] font-bold ${m.status === 'excluded' ? 'text-red-400' : 'text-emerald-400'}`}>{m.vote}</p>
                  </div>
                  {m.status === 'excluded' && (
                    <div className="w-5 h-5 rounded-full border-2 border-zinc-600 flex items-center justify-center">
                      <span className="text-[8px] text-zinc-500">✕</span>
                    </div>
                  )}
                </div>
              ))}
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-center">
                <span className="text-[10px] font-black text-amber-400">Votes needed: 2 of 2 eligible</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════
          SECTION 7 — PROPOSAL CANCELLATION
          Soft blue / sky, lighter feel, relief after tension
      ════════════════════════════════════════════ */}
      <section className="relative w-full overflow-hidden bg-sky-950">
        <div className="absolute inset-0 bg-gradient-to-br from-sky-900/30 to-zinc-950" />
        <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-sky-500/5 blur-3xl" />

        <div className="relative z-10 max-w-7xl mx-auto px-6 py-24 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Visual: withdrawal card */}
          <div className="flex justify-center order-2 lg:order-1">
            <div className="w-full max-w-[300px] space-y-3">
              <div className="p-5 rounded-2xl bg-sky-900/30 border border-sky-500/15 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-black text-sky-400 uppercase tracking-wider">Your Proposal</span>
                  <span className="px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-400 text-[8px] font-black border border-sky-500/20">You Created</span>
                </div>
                <div>
                  <p className="text-xs font-black text-white">Add member: riya@email.com</p>
                  <p className="text-[10px] text-sky-300/40 mt-1">Awaiting votes · 0 of 2</p>
                </div>
                {/* Disabled vote buttons */}
                <div className="grid grid-cols-2 gap-2 opacity-40">
                  <div className="py-2 rounded-xl bg-zinc-800 border border-zinc-700 text-zinc-500 font-black text-[10px] text-center">Approve</div>
                  <div className="py-2 rounded-xl bg-zinc-800 border border-zinc-700 text-zinc-500 font-black text-[10px] text-center">Reject</div>
                </div>
                <p className="text-[9px] text-zinc-600 text-center font-medium">You can&apos;t vote on your own proposal</p>
                <button className="w-full py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 font-black text-xs cursor-pointer hover:bg-red-500/20 transition-colors">
                  ✕ Withdraw Proposal
                </button>
              </div>
              <p className="text-[10px] text-sky-500/40 text-center font-medium">Withdrawing removes it instantly, no voting needed</p>
            </div>
          </div>

          {/* Copy */}
          <div className="space-y-6 order-1 lg:order-2">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-500/30 text-sky-300 text-[10px] font-black tracking-widest uppercase">
                <RefreshCw size={10} /> Feature 06
              </div>
              <div className="text-[10px] text-sky-500 font-black tracking-widest uppercase">Proposal Control</div>
            </div>
            <h2 className="text-4xl sm:text-5xl font-black text-white leading-tight">
              Changed your<br />mind? Withdraw it.
            </h2>
            <p className="text-sky-200/40 text-sm leading-relaxed font-medium">
              Made a mistake? Proposed the wrong amount? mibu lets you cancel any proposal you created — instantly, without requiring votes. Clean rooms, clean conscience.
            </p>
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-4 rounded-xl bg-sky-900/20 border border-sky-500/10">
                <Lock size={14} className="text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-black text-white">Proposers cannot vote</p>
                  <p className="text-[11px] text-sky-300/40 mt-1">Approve/Reject buttons are disabled for whoever created the proposal — only others decide.</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 rounded-xl bg-sky-900/20 border border-sky-500/10">
                <Target size={14} className="text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-black text-white">Instant withdrawal</p>
                  <p className="text-[11px] text-sky-300/40 mt-1">One click, no confirmation loop — the proposal disappears from the room immediately.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════
          SECTION 8 — ANALYTICS & EXPORTS
          High-energy orange/electric, data dashboard feel
      ════════════════════════════════════════════ */}
      <section className="relative w-full overflow-hidden bg-orange-950">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-900/40 to-zinc-950" />
        <div className="absolute top-0 left-0 w-80 h-80 rounded-full bg-orange-500/5 blur-3xl" />

        <div className="relative z-10 max-w-7xl mx-auto px-6 py-24 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Copy */}
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/30 text-orange-400 text-[10px] font-black tracking-widest uppercase">
                <BarChart3 size={10} /> Feature 07
              </div>
              <div className="text-[10px] text-orange-500 font-black tracking-widest uppercase">Analytics & Exports</div>
            </div>
            <h2 className="text-4xl sm:text-5xl font-black text-white leading-tight">
              Your data,<br />your format.
            </h2>
            <p className="text-orange-200/40 text-sm leading-relaxed font-medium">
              Category breakdowns, monthly trends, currency switching — all live. When you need the raw numbers, export to CSV in one tap for Excel or Sheets analysis.
            </p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: TrendingUp, label: 'Trend Charts', desc: 'Month-on-month curves' },
                { icon: BarChart3, label: 'Category Pie', desc: 'See where money goes' },
                { icon: FileDown, label: 'CSV Export', desc: 'Full raw data backup' },
                { icon: Sparkles, label: 'Multi-currency', desc: 'INR · USD · EUR · GBP' },
              ].map(({ icon: Icon, label, desc }) => (
                <div key={label} className="p-3 rounded-xl bg-orange-900/20 border border-orange-500/10 space-y-1">
                  <Icon size={14} className="text-orange-400" />
                  <p className="text-xs font-black text-white">{label}</p>
                  <p className="text-[10px] text-orange-300/40">{desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Visual: Bar chart mockup */}
          <div className="flex justify-center">
            <div className="w-full max-w-[340px] p-5 rounded-2xl bg-orange-900/20 border border-orange-500/15 space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-white">Monthly Spend</span>
                <span className="text-[10px] text-orange-400 font-bold px-2 py-0.5 rounded-full bg-orange-500/10">INR ₹</span>
              </div>
              {/* Bars */}
              <div className="flex items-end gap-2 h-28">
                {[
                  { month: 'Apr', val: 12400, pct: 55 },
                  { month: 'May', val: 18900, pct: 84 },
                  { month: 'Jun', val: 14200, pct: 63 },
                  { month: 'Jul', val: 22500, pct: 100 },
                ].map(({ month, val, pct }) => (
                  <div key={month} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-[8px] font-black text-orange-300/60">₹{(val/1000).toFixed(0)}k</span>
                    <motion.div
                      initial={{ height: 0 }}
                      whileInView={{ height: `${pct}%` }}
                      transition={{ duration: 0.8, delay: 0.1 }}
                      viewport={{ once: true }}
                      className="w-full rounded-t-xl bg-gradient-to-t from-orange-600 to-orange-400 min-h-[4px]"
                      style={{ maxHeight: '90%' }}
                    />
                    <span className="text-[8px] font-bold text-orange-400/60">{month}</span>
                  </div>
                ))}
              </div>
              {/* Category legend */}
              <div className="grid grid-cols-3 gap-2 text-[9px]">
                {[['Food','bg-orange-500'],['Bills','bg-amber-500'],['Other','bg-yellow-500']].map(([c,bg]) => (
                  <div key={c} className="flex items-center gap-1.5">
                    <div className={`w-2 h-2 rounded-sm ${bg}`} />
                    <span className="text-orange-300/50 font-bold">{c}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════
          SECTION 9 — EMAIL DIGESTS / BUDGETS
          Soft pink/fuchsia, calm and closing
      ════════════════════════════════════════════ */}
      <section className="relative w-full overflow-hidden bg-fuchsia-950">
        <div className="absolute inset-0 bg-gradient-to-tr from-fuchsia-900/30 to-zinc-950" />
        <div className="absolute bottom-0 right-0 w-80 h-80 rounded-full bg-fuchsia-500/5 blur-3xl" />

        <div className="relative z-10 max-w-7xl mx-auto px-6 py-24 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          {/* Visual: Email card */}
          <div className="flex justify-center order-2 lg:order-1">
            <div className="w-full max-w-[320px] space-y-3">
              <div className="p-5 rounded-2xl bg-fuchsia-900/30 border border-fuchsia-500/15 space-y-4 shadow-2xl shadow-fuchsia-950">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-fuchsia-500/20 border border-fuchsia-500/30 flex items-center justify-center">
                    <Mail size={12} className="text-fuchsia-400" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-white">Weekly Digest</p>
                    <p className="text-[9px] text-fuchsia-400/60">from: mibu@budgetroom.app</p>
                  </div>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-white/70 font-medium">
                    <span>This week</span>
                    <span className="font-black text-fuchsia-300">₹8,420</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-fuchsia-950">
                    <div className="h-full w-[68%] rounded-full bg-gradient-to-r from-fuchsia-500 to-pink-400" />
                  </div>
                  <div className="flex justify-between text-[10px]">
                    <span className="text-fuchsia-400/50">68% of ₹12,000 budget</span>
                    <span className="text-fuchsia-400 font-bold flex items-center gap-0.5"><Bell size={9} /> Alert set</span>
                  </div>
                </div>
                <div className="space-y-1.5 text-[10px]">
                  {[
                    ['Food', '₹3,200', 'text-orange-400'],
                    ['Bills', '₹2,800', 'text-blue-400'],
                    ['Shopping', '₹2,420', 'text-pink-400'],
                  ].map(([cat, amt, col]) => (
                    <div key={cat} className="flex justify-between">
                      <span className="text-white/40">{cat}</span>
                      <span className={`font-black ${col}`}>{amt}</span>
                    </div>
                  ))}
                </div>
              </div>
              <p className="text-[10px] text-fuchsia-500/30 text-center font-medium">Delivered every Sunday · no spam ever</p>
            </div>
          </div>

          {/* Copy */}
          <div className="space-y-6 order-1 lg:order-2">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-fuchsia-500/10 border border-fuchsia-500/30 text-fuchsia-300 text-[10px] font-black tracking-widest uppercase">
                <Mail size={10} /> Feature 08
              </div>
              <div className="text-[10px] text-fuchsia-500 font-black tracking-widest uppercase">Digest & Alerts</div>
            </div>
            <h2 className="text-4xl sm:text-5xl font-black text-white leading-tight">
              Know before<br />you overspend.
            </h2>
            <p className="text-fuchsia-200/40 text-sm leading-relaxed font-medium">
              Set a monthly budget cap. mibu watches your spend in real-time and sends you a friendly alert before you cross the line — and a weekly digest summarizing where everything went.
            </p>
            <div className="space-y-3">
              {[
                ['Budget limits', 'Set caps per month — alerts fire automatically'],
                ['Weekly digest', 'Category breakdown delivered to your inbox'],
                ['Threshold alerts', 'Get notified at 70%, 90% and 100% of budget'],
              ].map(([title, desc]) => (
                <div key={title} className="flex items-start gap-3 text-sm">
                  <CheckCircle2 size={14} className="text-fuchsia-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-black text-white text-xs">{title} </span>
                    <span className="text-fuchsia-300/40 text-[11px]">— {desc}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════
          FINAL CTA — Full-bleed dark call to action
      ════════════════════════════════════════════ */}
      <section className="relative w-full overflow-hidden bg-zinc-950 py-28">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_#7c3aed_0%,_transparent_60%)] opacity-10" />
        <div className="relative z-10 max-w-2xl mx-auto px-6 text-center space-y-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-500/10 border border-violet-500/20 text-violet-300 text-[10px] font-black tracking-widest uppercase">
            <Award size={10} className="text-amber-400" /> Free Forever
          </div>
          <h2 className="text-5xl sm:text-7xl font-black text-white leading-[0.9] tracking-tight">
            Start tracking<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-pink-400">today.</span>
          </h2>
          <p className="text-zinc-500 text-sm font-medium leading-relaxed">
            No credit card. No trial period. No lock-in. Just sign in with Google and you&apos;re in.
          </p>
          <button onClick={handleGoogleSignIn}
            className="group mx-auto flex items-center justify-center gap-3 px-10 py-5 rounded-2xl bg-white text-black font-black text-base transition-all hover:bg-zinc-100 active:scale-[0.98] cursor-pointer shadow-2xl shadow-white/10">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            Sign in with Google
            <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full bg-zinc-950 border-t border-zinc-800/60 px-6 py-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-600 font-semibold">
          <span>&copy; {new Date().getFullYear()} mibu budget room. All rights reserved.</span>
          <div className="flex gap-5">
            <a href="#" className="hover:text-zinc-400 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-zinc-400 transition-colors">Terms of Service</a>
          </div>
        </div>
      </footer>

    </div>
  );
}
