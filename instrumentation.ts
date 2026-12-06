import { PHASE_PRODUCTION_BUILD } from 'next/constants';

/**
 * Next.js boot hook. Runs once per server instance, before the first request.
 *
 * Its only job is to fail loudly in the deploy log when the environment is
 * misconfigured, instead of letting every request 500 with an opaque digest.
 */
export async function register() {
  // The Edge runtime has no access to most of `process.env` and cannot open a
  // database connection, so the check only applies to the Node.js server.
  // Skip during build phase so static generation can proceed on machines
  // without production secrets.
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  if (process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD) return;

  const { assertEnv } = await import('@/lib/env');

  try {
    assertEnv();
  } catch (error) {
    console.error('\n[boot] Refusing to start with an invalid environment.\n');
    console.error(error instanceof Error ? error.message : error);
    console.error('');
    throw error;
  }
}
