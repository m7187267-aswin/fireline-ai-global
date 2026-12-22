import dynamic from 'next/dynamic';

const FirelineDashboard = dynamic(
  () => import('@/components/FirelineDashboard'),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-screen bg-[#060b14] text-slate-300 flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 rounded-full border-2 border-orange-500 border-t-transparent animate-spin" />
        <div className="text-sm font-semibold tracking-wide text-slate-100">
          Initializing FIRELINE AI Command Center...
        </div>
        <div className="text-[11px] font-mono text-slate-500">
          Loading Nilgiris terrain · 5 Autonomous Agents · Live Weather
        </div>
      </div>
    ),
  }
);

export default function HomePage() {
  return <FirelineDashboard />;
}
