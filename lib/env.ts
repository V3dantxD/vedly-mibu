import { z } from 'zod';

/**
 * Runtime environment contract.
 *
 * Everything the server genuinely cannot run without is `required`. Optional
 * entries degrade gracefully (email falls back to console logging).
 *
 * Validation is lazy so that `next build` can prerender static shells on a
 * machine without production secrets; `assertEnv()` is called from
 * `instrumentation.ts` so a misconfigured *server* fails at boot rather than
 * on a user's first request.
 */
const envSchema = z.object({
  // --- Database ---
  MONGODB_URI: z
    .string()
    .min(1, 'MONGODB_URI is required (no localhost fallback in production)')
    .refine((v) => v.startsWith('mongodb://') || v.startsWith('mongodb+srv://'), {
      message: 'MONGODB_URI must start with mongodb:// or mongodb+srv://',
    }),
  MONGODB_DB_NAME: z.string().min(1).default('mibu'),

  // --- Auth ---
  NEXTAUTH_SECRET: z
    .string()
    .min(32, 'NEXTAUTH_SECRET must be at least 32 characters (use `openssl rand -base64 48`)'),
  NEXTAUTH_URL: z.url('NEXTAUTH_URL must be an absolute URL').optional(),
  GOOGLE_CLIENT_ID: z.string().min(1, 'GOOGLE_CLIENT_ID is required'),
  GOOGLE_CLIENT_SECRET: z.string().min(1, 'GOOGLE_CLIENT_SECRET is required'),

  // --- Cron ---
  CRON_SECRET: z
    .string()
    .min(16, 'CRON_SECRET must be at least 16 characters'),

  // --- Email (optional: falls back to console logging when absent) ---
  GMAIL_USER: z.email('GMAIL_USER must be a valid email address').optional(),
  GMAIL_APP_PASSWORD: z.string().min(1).optional(),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | null = null;

function formatIssues(error: z.ZodError): string {
  return error.issues
    .map((issue) => `  • ${issue.path.join('.') || '(root)'}: ${issue.message}`)
    .join('\n');
}

/**
 * Returns the validated environment. Throws a single, readable error listing
 * every problem at once rather than failing one variable at a time.
 */
export function getEnv(): Env {
  if (cached) return cached;

  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(
      `Invalid environment configuration:\n${formatIssues(parsed.error)}\n\n` +
        'Set these in .env.local (development) or your hosting provider (production).'
    );
  }

  cached = parsed.data;
  return cached;
}

/**
 * Called once at server boot from `instrumentation.ts`. Surfaces configuration
 * problems in deploy logs instead of as opaque 500s during a request.
 */
export function assertEnv(): void {
  getEnv();

  const { GMAIL_USER, GMAIL_APP_PASSWORD } = getEnv();
  if (Boolean(GMAIL_USER) !== Boolean(GMAIL_APP_PASSWORD)) {
    console.warn(
      '[env] GMAIL_USER and GMAIL_APP_PASSWORD must be set together. ' +
        'Email delivery is disabled; messages will be logged to the console.'
    );
  }
}
