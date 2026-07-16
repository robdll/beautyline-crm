import type { Metadata } from 'next';
import { Inter, Raleway } from 'next/font/google';
import '@/styles/global.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const raleway = Raleway({
  subsets: ['latin'],
  variable: '--font-raleway',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'BeautyLine Gestionale',
    template: '%s | BeautyLine Gestionale',
  },
  description: 'Gestionale prenotazioni per centri estetici.',
  icons: {
    icon: '/icons/icon-192.png',
    apple: '/icons/apple-touch-icon.png',
  },
  appleWebApp: {
    capable: true,
    title: 'BeautyLine',
    statusBarStyle: 'default',
  },
  robots: {
    index: false,
    follow: false,
  },
};

export const viewport = {
  themeColor: '#1A1A1A',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="it" className={`${inter.variable} ${raleway.variable}`}>
      <body className="antialiased min-h-screen">{children}</body>
    </html>
  );
}
