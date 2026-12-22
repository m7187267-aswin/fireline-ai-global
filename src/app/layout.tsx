import type { Metadata } from 'next';
import 'leaflet/dist/leaflet.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'FIRELINE AI — Mission 01 · Nilgiris Multi-Agent Wildfire Command Center',
  description:
    'Ooty Hacks 2026 Mission 01: The Fireline. Real-world Nilgiris terrain, live Open-Meteo weather, physics-based fire spread simulation, and 5 autonomous AI agents.',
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
