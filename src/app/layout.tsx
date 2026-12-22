import type { Metadata, Viewport } from 'next';
import 'leaflet/dist/leaflet.css';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: '#060b14',
};

export const metadata: Metadata = {
  title: 'FIRELINE AI — Global Multi-Agent Forest Fire & Hazard Command Center',
  description:
    'Search any forest worldwide. Real-world Open-Meteo weather, DEM terrain, 5 autonomous AI agents, sunrise/sunset peak fire timing, landslide safety, Tamil/English toggle & voice alerts.',
  manifest: '/manifest.json',
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'FIRELINE AI',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased bg-[#060b14] text-slate-100">{children}</body>
    </html>
  );
}
