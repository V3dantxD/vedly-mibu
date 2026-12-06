import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Toaster } from "sonner";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Mibu Tracker | Minimal Shared Expense & Budget Room",
    template: "%s | Mibu Tracker"
  },
  description: "Mibu Expense Tracker is a minimal multiplayer budgeting app to track balances, simplify group splits, vote on ledger proposals, and manage personal accounts.",
  // Google has ignored this tag since 2009 and Bing treats stuffing as a
  // negative signal. Five genuine terms, no brand permutations.
  keywords: [
    "expense tracker",
    "split bills",
    "group expenses",
    "budget app",
    "mibu",
  ],
  authors: [{ name: "Mibu Team" }],
  metadataBase: new URL("https://mibu-tracker.vercel.app"),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Mibu Tracker | Minimal Shared Expense & Budget Room",
    description: "Mibu Expense Tracker is a minimal multiplayer budgeting app to track balances, simplify group splits, vote on ledger proposals, and manage personal accounts.",
    url: "https://mibu-tracker.vercel.app",
    siteName: "Mibu Tracker",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Mibu Tracker — minimal shared expense and budget room",
      }
    ]
  },
  twitter: {
    // `summary` renders a small square thumbnail; this is a landing page and
    // wants the full-width card.
    card: "summary_large_image",
    title: "Mibu Tracker | Minimal Shared Expense & Budget Room",
    description: "Mibu Expense Tracker is a minimal multiplayer budgeting app to track balances, simplify group splits, vote on ledger proposals, and manage personal accounts.",
    images: ["/og-image.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/favicon-32.png",
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "mibu",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // `maximumScale: 1` / `userScalable: false` are deliberately absent. Blocking
  // pinch-zoom fails WCAG 1.4.4, and this UI leans on 9–10px labels for amounts
  // and dates, which are exactly what someone would zoom in to read.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FBFBFF" },
    { media: "(prefers-color-scheme: dark)", color: "#0A0A0F" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `
          try {
            if (localStorage.theme === 'dark') {
              document.documentElement.classList.add('dark');
            } else {
              document.documentElement.classList.remove('dark');
            }
          } catch (_) {}
        ` }} />
        <script dangerouslySetInnerHTML={{ __html: `
          if ('serviceWorker' in navigator) {
            window.addEventListener('load', function() {
              navigator.serviceWorker.register('/sw.js').catch(function() {});
            });
          }
        ` }} />
        {/* apple-touch-icon and apple-mobile-web-app-* are emitted by the
            `icons` and `appleWebApp` metadata above — declaring them here too
            produced duplicate tags pointing at a JPEG named .png. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              "name": "Mibu Tracker",
              "operatingSystem": "All",
              "applicationCategory": "FinanceApplication",
              "offers": {
                "@type": "Offer",
                "price": "0",
                "priceCurrency": "USD"
              },
              "description": "Mibu Expense Tracker is a minimal multiplayer budgeting app to track balances, simplify group splits, vote on ledger proposals, and manage personal accounts.",
              "image": "https://mibu-tracker.vercel.app/og-image.jpg"
            })
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-background" suppressHydrationWarning>
        <Providers>
          <div className="min-h-dvh flex flex-col bg-background">
            {children}
          </div>
          <Toaster
            position="top-center"
            // 6s: these toasts confirm deletions and failures, which is more
            // than sonner's 4s default gives a user time to read and act on.
            duration={6000}
            closeButton
            toastOptions={{
              style: {
                background: 'var(--foreground)',
                color: 'var(--background)',
                border: 'none',
                borderRadius: '9999px',
                padding: '12px 20px',
                fontSize: '14px',
                fontWeight: '500',
              },
            }}
          />
        </Providers>
      </body>
    </html>
  );
}
