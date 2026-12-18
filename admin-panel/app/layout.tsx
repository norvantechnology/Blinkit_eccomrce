import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, Geist_Mono } from 'next/font/google';
import './globals.css';
import { BRAND_ASSETS } from '@/lib/brand-assets';

const jakarta = Plus_Jakarta_Sans({
  variable: '--font-jakarta',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Tapi Grocery Admin',
  description: 'Tapi Grocery single-store admin dashboard',
  icons: {
    icon: [{ url: BRAND_ASSETS.favicon, type: 'image/jpeg', sizes: '150x150' }],
    apple: [{ url: BRAND_ASSETS.faviconLg, type: 'image/jpeg', sizes: '400x400' }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Tapi Grocery Admin',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#0C831F',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${jakarta.variable} ${geistMono.variable} h-full`}>
      <body className="min-h-full bg-[var(--background)] font-sans text-[var(--foreground)] antialiased">
        {children}
      </body>
    </html>
  );
}
