import type React from 'react';
import { Inter, Fraunces, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/sonner';
import { ReactQueryClientProvider } from '@/components/providers/ReactQueryClientProvider';
import { Metadata, Viewport } from 'next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { Analytics } from '@vercel/analytics/next';
import Script from 'next/script';
import { ClientLayoutWrapper } from '@/components/layout/ClientLayoutWrapper';
import { SessionProviderWrapper } from '@/components/providers/SessionProviderWrapper';
import { ThemeProvider } from '@/components/providers/ThemeProvider';
import { ThemeColorSync } from '@/components/providers/ThemeColorSync';
import { headers } from 'next/headers';
import { SITE_URL, classifyHost } from '@/lib/site';
import { THEME_BACKGROUNDS, getSiteLook } from '@/lib/siteLook';
import { getUserData } from './[username]/utils';
import { SITE_DESCRIPTION, SITE_TITLE } from '@/lib/pageMetadata';

// 600 is only for emphasis inside the landing-page search tile
const fontSans = Inter({
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-body',
});

const fontSerif = Fraunces({
  weight: ['400', '500'],
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-serif-display',
});

const fontMono = JetBrains_Mono({
  weight: ['400'],
  subsets: ['latin'],
  variable: '--font-code',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  icons: {
    other: [
      {
        rel: 'mask-icon',
        url: '/mask-icon.svg',
        color: '#000000',
      },
    ],
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    siteName: 'Portfoliofy',
    images: [
      {
        url: '/opengraph-image.png',
        width: 1200,
        height: 630,
      },
    ],
    type: 'website',
  },
  other: {
    'og:logo': `${SITE_URL}/favicon.ico`,
  },
  verification: {
    google: 'QgVm-W9_sWA8B47coaItOUCg-3pX84KbM2wEtP9Jpm4',
  },
  appleWebApp: {
    capable: true,
    title: 'Portfoliofy',
    statusBarStyle: 'default',
  },
};

// Set on a subdomain or custom domain only, where the owner's look applies.
async function getRequestLook() {
  const host = (await headers()).get('host');
  const site = classifyHost(host);
  if (site.kind === 'main') return getSiteLook(host, undefined);

  const { resume } = await getUserData(
    site.kind === 'subdomain' ? site.username : site.hostname,
  );
  return getSiteLook(host, resume?.resumeData?.design);
}

export async function generateViewport(): Promise<Viewport> {
  const { theme } = await getRequestLook();

  return {
    themeColor: theme
      ? THEME_BACKGROUNDS[theme]
      : [
          { media: '(prefers-color-scheme: light)', color: '#ffffff' },
          { media: '(prefers-color-scheme: dark)', color: '#222222' },
        ],
    colorScheme: theme ? 'only light' : 'light dark',
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID || 'G-B99MN9ZMBL';

  const headersList = await headers();
  // A user's own subdomain or custom domain renders without the app chrome.
  const isCustomDomain = classifyHost(headersList.get('host')).kind !== 'main';
  const { theme, typography } = await getRequestLook();

  return (
    <SessionProviderWrapper>
      <ReactQueryClientProvider>
        <html
          lang="en"
          className={`${fontSans.variable} ${fontSerif.variable} ${fontMono.variable}${theme ? ` theme-${theme}` : ''}`}
          data-site-font={typography === 'sans' ? undefined : typography}
        >
          <head>
            {/* Registered in the HTML so install checks find it before React loads. */}
            <script
              dangerouslySetInnerHTML={{
                __html: `if('serviceWorker' in navigator&&location.protocol==='https:'){navigator.serviceWorker.register('/sw.js')}`,
              }}
            />
            {/* rest of your scripts go under */}
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              // Loads when the browser is idle so it doesn't compete with
              // the page's own images (it's ~170 KiB).
              strategy="lazyOnload"
            />
            <Script id="google-analytics" strategy="lazyOnload">
              {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${gaId}');`}
            </Script>
          </head>
          <body className="flex min-h-screen flex-col font-sans antialiased">
            {/* A custom theme looks the same whatever the visitor's setting. */}
            <ThemeProvider
              attribute="class"
              defaultTheme="system"
              enableSystem
              forcedTheme={theme ? 'light' : undefined}
            >
              <ThemeColorSync />
              <main className="flex flex-1 flex-col">
                {isCustomDomain ? (
                  children
                ) : (
                  <ClientLayoutWrapper>{children}</ClientLayoutWrapper>
                )}
                <SpeedInsights />
                <Analytics />
              </main>
              <Toaster richColors position="top-right" />
            </ThemeProvider>
          </body>
        </html>
      </ReactQueryClientProvider>
    </SessionProviderWrapper>
  );
}
