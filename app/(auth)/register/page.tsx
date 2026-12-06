'use client';

import { signIn } from 'next-auth/react';
import { motion } from 'framer-motion';

export default function RegisterPage() {
  // With Google OAuth, register and login are the same flow
  const handleGoogleSignIn = () => {
    signIn('google', { callbackUrl: '/' });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="w-full max-w-sm flex flex-col items-center"
    >
      {/* Logo */}
      <div className="text-center mb-16">
        <h1 className="text-6xl font-black tracking-tight text-foreground">mibu</h1>
        <p className="text-muted-foreground text-sm mt-3">create your account</p>
      </div>

      {/* Google Sign In */}
      <motion.button
        whileTap={{ scale: 0.97 }}
        onClick={handleGoogleSignIn}
        id="google-sign-up"
        className="w-full h-14 rounded-2xl bg-foreground text-background font-semibold text-sm flex items-center justify-center gap-3 transition-all"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
        </svg>
        continue with Google
      </motion.button>

      <p className="text-xs text-muted-foreground text-center mt-8 px-4">
        by continuing, you agree to our terms & privacy policy
      </p>
    </motion.div>
  );
}
