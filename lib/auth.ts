
import type { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import UserPreferences from '@/models/UserPreferences';

/**
 * Read at module scope on purpose: `getEnv()` is deliberately not used here.
 * This module is pulled in transitively by every Server Action, so validating
 * at import time would make `next build` fail on any machine without
 * production secrets. Presence is instead enforced at server boot by
 * `instrumentation.ts`.
 */
export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === 'google') {
        try {
          if (!user?.email) {
            console.error('[auth] Sign in failed: Google profile did not return an email address.');
            return false;
          }

          await connectDB();

          const email = user.email.toLowerCase();

          // Check if user already exists
          let existingUser = await User.findOne({ email });

          if (!existingUser) {
            // Create new user from Google profile
            existingUser = await User.create({
              name: user.name || 'User',
              email,
              password: 'google-oauth', // placeholder, not used for login
              avatar: user.image || '',
              currency: 'INR',
            });

            // Create default preferences
            await UserPreferences.create({
              userId: existingUser._id,
              frequentPeople: [],
              frequentMerchants: [],
              frequentReasons: [],
              frequentCards: [],
              monthlyBudget: 0,
            });
          } else if (existingUser.password === 'placeholder-account') {
            // Upgrade placeholder account
            existingUser.name = user.name || existingUser.name;
            existingUser.avatar = user.image || existingUser.avatar;
            existingUser.password = 'google-oauth';
            await existingUser.save();
          }

          return true;
        } catch (error) {
          console.error('[auth] Error during sign in callback (DB/User creation):', error);
          return false;
        }
      }
      return true;
    },
    async jwt({ token, user }) {
      // Resolve the DB user id into the token. This retries on every request
      // until it succeeds: previously it only ran on the sign-in request, so a
      // transient database error left the token permanently without an id and
      // every action failed with "Not signed in" until the user cleared their
      // cookies.
      if (token.id) return token;

      const email = user?.email ?? token.email;
      if (!email) return token;

      try {
        await connectDB();
        const dbUser = await User.findOne({ email: email.toLowerCase() })
          .select('_id')
          .lean<{ _id: { toString(): string } } | null>();

        if (dbUser) {
          token.id = dbUser._id.toString();
        }
      } catch (e) {
        console.error('[auth] jwt callback DB error:', e);
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) {
        (session.user as { id: string }).id = token.id as string;
      }
      return session;
    },
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  secret: process.env.NEXTAUTH_SECRET,
};

// Helper to get current user ID from session
export async function getCurrentUserId(): Promise<string | null> {
  try {
    const { getServerSession } = await import('next-auth');
    const session = await getServerSession(authOptions);
    return (session?.user as { id: string } | undefined)?.id || null;
  } catch {
    return null;
  }
}
