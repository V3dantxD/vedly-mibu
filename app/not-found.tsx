'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Home, ArrowLeft, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center min-h-[80dvh] px-6 relative overflow-hidden">
      {/* Background glow elements */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] rounded-full bg-foreground/[0.03] dark:bg-foreground/[0.015] blur-[80px] pointer-events-none z-0" />
      
      {/* Animated 404 block */}
      <div className="relative z-10 flex flex-col items-center text-center max-w-md">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', duration: 0.8 }}
          className="w-24 h-24 rounded-3xl bg-secondary/50 border border-border/40 flex items-center justify-center mb-8 shadow-inner animate-float"
        >
          <AlertCircle size={44} className="text-muted-foreground stroke-[1.5]" aria-hidden="true" />
        </motion.div>

        <motion.h1
          initial={{ y: 15, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1, duration: 0.5 }}
          className="text-8xl font-black tracking-tighter text-foreground mb-4 select-none"
        >
          404
        </motion.h1>

        <motion.h2
          initial={{ y: 15, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="text-xl font-bold text-foreground mb-3"
        >
          Page not found
        </motion.h2>

        <motion.p
          initial={{ y: 15, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="text-sm text-muted-foreground mb-10 max-w-sm leading-relaxed"
        >
          The page you are looking for might have been removed, had its name changed, or is temporarily unavailable. Let&apos;s get you back on track.
        </motion.p>

        {/* Buttons */}
        <motion.div
          initial={{ y: 15, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.5 }}
          className="flex flex-col sm:flex-row items-center gap-3 w-full"
        >
          <Button variant="contrast" size="lg" asChild className="w-full sm:w-auto rounded-full">
            <Link href="/">
              <Home size={16} aria-hidden="true" />
              Go to home
            </Link>
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() => window.history.back()}
            className="w-full sm:w-auto rounded-full"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Go back
          </Button>
        </motion.div>
      </div>

      {/* Floating ambient coins/dots */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute top-[20%] left-[15%] w-3 h-3 rounded-full bg-foreground/5 dark:bg-foreground/10 animate-pulse" />
        <div className="absolute bottom-[30%] right-[10%] w-4 h-4 rounded-full bg-foreground/5 dark:bg-foreground/10 animate-bounce" style={{ animationDuration: '4s' }} />
        <div className="absolute top-[60%] right-[20%] w-2 h-2 rounded-full bg-foreground/10" />
      </div>
    </div>
  );
}
