'use client';
import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface WaterBalanceTooltipProps {
  active?: boolean;
  payload?: Array<{
    value?: number;
    payload?: { name: string; value: number; color: string; category: string };
  }>;
}

const WaterBalanceTooltip = ({ active, payload }: WaterBalanceTooltipProps) => {
  if (!active || !payload?.length || !payload[0]?.payload) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl bg-[#031629] border border-cyan-500/30 px-3 py-2 text-[11px] shadow-xl">
      <div className="font-bold text-white">{item.name}</div>
      <div className="text-[10px] text-blue-300/80 mb-0.5">{item.category}</div>
      <div className="font-mono font-bold" style={{ color: item.color }}>
        {item.value.toFixed(1)} MLD
      </div>
    </div>
  );
};

export default function WaterBalancePage() {
  const [mounted, setMounted] = useState<boolean>(false);

  // Input parameters (in Million Litres per Day - MLD) — Canonical HMWSSB Hyderabad Grid
  const [siv, setSiv] = useState<number>(2600);
  const [billedMetered, setBilledMetered] = useState<number>(1638);
  const [billedUnmetered] = useState<number>(52);
  const [unbilledMetered] = useState<number>(39);
  const [unbilledUnmetered] = useState<number>(65);
  const [unauthorizedConsumption] = useState<number>(104);
  const [meterErrors, setMeterErrors] = useState<number>(182);
  const [storageOverflow] = useState<number>(39);
  const [tariffPerKl, setTariffPerKl] = useState<number>(15.0); // INR per 1,000 Litres (blended)

  useEffect(() => {
    setMounted(true);
  }, []);

  const resetBaseline = () => {
    setSiv(2600);
    setBilledMetered(1638);
    setMeterErrors(182);
    setTariffPerKl(15.0);
  };

  // Derived calculations according to IWA / AWWA M36 Standard
  const authorizedConsumption = billedMetered + billedUnmetered + unbilledMetered + unbilledUnmetered;
  const revenueWater = billedMetered + billedUnmetered;
  const nonRevenueWater = Math.max(0, siv - revenueWater);
  const nrwPercentage = siv > 0 ? (nonRevenueWater / siv) * 100 : 0;

  const apparentLosses = unauthorizedConsumption + meterErrors;
  const realLosses = Math.max(0, siv - authorizedConsumption - apparentLosses);
  const mainsLeakage = Math.max(0, realLosses - storageOverflow);

  // Economic valuation: 1 MLD = 1,000 KL/day = 365,000 KL/year
  const dailyRevenueLossLakh = (nonRevenueWater * 1000 * tariffPerKl) / 100000;
  const annualRevenueLossCrore = (nonRevenueWater * 1000 * 365 * tariffPerKl) / 10000000;

  // Infrastructure Leakage Index (ILI) = CARL / UARL
  // For HMWSSB Hyderabad 12,304 km network (14.4L connections), UARL ≈ 115.0 MLD
  const uarl = 115.0;
  const ili = parseFloat((realLosses / uarl).toFixed(2));
  const iliRating =
    ili < 2.0
      ? 'Band A (Excellent)'
      : ili < 4.0
      ? 'Band B (Good - Manageable)'
      : 'Band C (Poor - Action Needed)';

  const waterBalanceData = [
    { name: 'Billed Metered', value: billedMetered, color: '#00ff88', category: 'Revenue Water' },
    { name: 'Billed Unmetered', value: billedUnmetered, color: '#00d4ff', category: 'Revenue Water' },
    { name: 'Unbilled Auth', value: unbilledMetered + unbilledUnmetered, color: '#38bdf8', category: 'Non-Revenue' },
    { name: 'Apparent Loss', value: apparentLosses, color: '#ff6b35', category: 'Commercial Loss' },
    { name: 'Real Loss (Mains)', value: mainsLeakage, color: '#ff3366', category: 'Physical Leak' },
    { name: 'MBR Overflow', value: storageOverflow, color: '#e11d48', category: 'Physical Leak' },
  ];

  const physicalSharePct =
    nonRevenueWater > 0 ? Math.min(100, Math.round((mainsLeakage / nonRevenueWater) * 100)) : 0;

  return (
    <div className="p-6 md:p-8 min-h-screen" style={{ background: 'linear-gradient(135deg, #020b18, #031629)' }}>
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 pb-4 border-b border-cyan-500/15 gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-black text-white tracking-tight">
              HMWSSB IWA Standard Water Balance Audit
            </h1>
            <span
              className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest"
              style={{ background: 'rgba(0,255,136,0.15)', color: '#00ff88', border: '1px solid rgba(0,255,136,0.3)' }}
            >
              IWA / AWWA M36 • CAG AUDIT
            </span>
          </div>
          <p className="text-xs text-blue-300/80 mt-1.5">
            Hyderabad 12,304 km Metro Grid (14.4 Lakh Connections) • Isolating physical trunk bursts from commercial metering discrepancies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={resetBaseline}
            className="px-3.5 py-2.5 rounded-xl font-bold text-xs bg-blue-950/60 text-blue-200 border border-blue-700/40 hover:border-cyan-400/50 transition-all cursor-pointer"
          >
            ↺ Reset HMWSSB Baseline
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2.5 rounded-xl font-bold text-xs bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/20 transition-all flex items-center gap-2 cursor-pointer"
          >
            <span>📄</span>
            <span>Export IWA Audit PDF</span>
          </button>
        </div>
      </div>

      {/* High-Level Scorecards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="glass-card p-4">
          <div className="text-[11px] font-semibold text-blue-300 uppercase">System Input Volume (SIV)</div>
          <div className="text-2xl font-black font-mono text-cyan-400 mt-1">
            {siv.toLocaleString('en-IN', { maximumFractionDigits: 1 })}{' '}
            <span className="text-xs font-sans font-normal">MLD</span>
          </div>
          <div className="text-[10px] text-blue-400/80 mt-1">
            {(siv * 1000).toLocaleString('en-IN')} KL/Day treated (Krishna / Godavari / Manjeera)
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="text-[11px] font-semibold text-blue-300 uppercase">Non-Revenue Water (NRW)</div>
          <div className="text-2xl font-black font-mono text-rose-400 mt-1">{nrwPercentage.toFixed(1)}%</div>
          <div className="text-[10px] text-rose-300/80 mt-1">
            {nonRevenueWater.toFixed(1)} MLD unaccounted gap • ₹{dailyRevenueLossLakh.toFixed(1)}L/day
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="text-[11px] font-semibold text-blue-300 uppercase">Annual Revenue at Risk</div>
          <div className="text-2xl font-black font-mono text-amber-400 mt-1">
            ₹{annualRevenueLossCrore.toFixed(2)} <span className="text-xs font-sans font-normal">Cr</span>
          </div>
          <div className="text-[10px] text-amber-300/80 mt-1">
            At ₹{tariffPerKl.toFixed(2)}/KL blended • CAG Est: ₹4.71Cr/d
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="text-[11px] font-semibold text-blue-300 uppercase">Leakage Index (ILI)</div>
          <div className="text-2xl font-black font-mono text-emerald-400 mt-1">{ili.toFixed(2)}</div>
          <div className="text-[10px] text-emerald-300/80 mt-1">
            {iliRating} • UARL {uarl.toFixed(0)} MLD
          </div>
        </div>
      </div>

      {/* Main IWA Matrix View */}
      <div className="glass-card p-6 mb-6">
        <div className="text-sm font-bold text-white mb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <span>Official IWA Water Balance Matrix Decomposition — HMWSSB Hyderabad</span>
          <span className="text-xs text-blue-400 font-mono">Units: Million Litres / Day (MLD)</span>
        </div>
        <p className="text-xs text-blue-300/75 mb-5">
          Based on IWA / AWWA M36 methodology calibrated to Hyderabad&apos;s 12,304 km distribution network &amp; CAG performance audit benchmarks.
        </p>

        {/* Tree Grid Hierarchy */}
        <div className="grid grid-cols-12 gap-3 text-xs">
          {/* Level 1: System Input (3 cols) */}
          <div className="col-span-12 md:col-span-3 p-4 rounded-2xl bg-cyan-950/40 border border-cyan-500/30 flex flex-col justify-between">
            <div>
              <div className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider">Level 1: System Input</div>
              <div className="text-lg font-black text-white mt-1">System Input Volume (SIV)</div>
              <p className="text-[11px] text-blue-300/80 mt-2">
                Bulk treated water delivered from Krishna, Godavari, Manjeera, and Twin Lakes into Hyderabad&apos;s Master Balancing Reservoirs (MBRs).
              </p>
            </div>
            <div className="mt-6 p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30">
              <span className="text-2xl font-black font-mono text-cyan-300">{siv.toFixed(1)}</span>
              <span className="text-xs text-cyan-400 ml-1">MLD (100%)</span>
            </div>
          </div>

          {/* Level 2: Authorized vs Losses (4 cols) */}
          <div className="col-span-12 md:col-span-4 space-y-3">
            <div className="p-4 rounded-xl bg-blue-950/40 border border-blue-500/30">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Level 2: Authorized</div>
                  <div className="text-sm font-bold text-white mt-0.5">Authorised Consumption</div>
                </div>
                <span className="text-sm font-black font-mono text-emerald-400 shrink-0">
                  {authorizedConsumption.toFixed(1)} MLD
                </span>
              </div>
              <p className="text-[10px] text-blue-300/75 mt-1.5">
                Billed domestic/commercial consumers, 20 KL free-water slab accounts, municipal tankers &amp; firefighting.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-500/40">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <div className="text-[10px] font-bold text-rose-400 uppercase tracking-wider">Level 2: Losses</div>
                  <div className="text-sm font-bold text-white mt-0.5">Total Water Losses</div>
                </div>
                <span className="text-sm font-black font-mono text-rose-400 shrink-0">
                  {Math.max(0, siv - authorizedConsumption).toFixed(1)} MLD
                </span>
              </div>
              <p className="text-[10px] text-rose-200/75 mt-1.5">
                Core target of AquaSentry — separating heritage conduit leaks from CAG-flagged metering &amp; billing gaps.
              </p>
            </div>
          </div>

          {/* Level 3: Breakdown (5 cols) */}
          <div className="col-span-12 md:col-span-5 space-y-3">
            <div className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-500/30 flex justify-between items-center gap-2">
              <div>
                <div className="text-xs font-bold text-white">Billed Authorised (Revenue Water)</div>
                <div className="text-[10px] text-emerald-400/85">
                  Metered ({billedMetered} MLD) + Unmetered ({billedUnmetered} MLD)
                </div>
              </div>
              <span className="text-sm font-black font-mono text-emerald-400 shrink-0">
                {revenueWater.toFixed(1)} MLD
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-sky-950/20 border border-sky-500/30 flex justify-between items-center gap-2">
              <div>
                <div className="text-xs font-bold text-white">Unbilled Authorised Consumption</div>
                <div className="text-[10px] text-sky-400/85">
                  Operational flushing ({unbilledMetered} MLD) + Public standposts / tankers ({unbilledUnmetered} MLD)
                </div>
              </div>
              <span className="text-sm font-black font-mono text-sky-300 shrink-0">
                {(unbilledMetered + unbilledUnmetered).toFixed(1)} MLD
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-950/20 border border-amber-500/30 flex justify-between items-center gap-2">
              <div>
                <div className="text-xs font-bold text-white">Apparent Losses (Commercial / Billing)</div>
                <div className="text-[10px] text-amber-400/85">
                  Meter inaccuracies ({meterErrors} MLD) + Unauthorised taps ({unauthorizedConsumption} MLD)
                </div>
              </div>
              <span className="text-sm font-black font-mono text-amber-400 shrink-0">
                {apparentLosses.toFixed(1)} MLD
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-500/50 flex justify-between items-center gap-2">
              <div>
                <div className="text-xs font-bold text-white">Real Losses (Physical Infrastructure)</div>
                <div className="text-[10px] text-rose-300">
                  Mains leakage ({mainsLeakage.toFixed(1)} MLD) + MBR overflow ({storageOverflow} MLD)
                </div>
              </div>
              <span className="text-sm font-black font-mono text-rose-400 shrink-0">
                {realLosses.toFixed(1)} MLD
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Audit Simulation Sliders */}
      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-12 lg:col-span-7 glass-card p-5 space-y-4">
          <div className="text-sm font-bold text-white mb-1">
            Adjust HMWSSB Municipal Baseline Inputs (MLD)
          </div>
          <p className="text-xs text-blue-400 mb-4">
            Simulate bulk supply expansion, smart meter rollout (closing CAG&apos;s 82% metering gap), and tariff adjustments to recalculate NRW &amp; ILI.
          </p>

          <div className="space-y-4 text-xs">
            <div>
              <div className="flex justify-between font-medium mb-1">
                <span className="text-blue-200">System Input Volume (SIV)</span>
                <span className="text-cyan-400 font-mono font-bold">{siv} MLD</span>
              </div>
              <input
                type="range"
                min="1500"
                max="3500"
                step="10"
                value={siv}
                onChange={(e) => setSiv(parseFloat(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-blue-400/60 mt-0.5 font-mono">
                <span>1,500 MLD</span>
                <span>2,600 MLD (Current)</span>
                <span>3,500 MLD</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1">
                <span className="text-blue-200">Billed Metered Consumption</span>
                <span className="text-emerald-400 font-mono font-bold">{billedMetered} MLD</span>
              </div>
              <input
                type="range"
                min="800"
                max="2500"
                step="5"
                value={billedMetered}
                onChange={(e) => setBilledMetered(parseFloat(e.target.value))}
                className="w-full accent-emerald-400 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-blue-400/60 mt-0.5 font-mono">
                <span>800 MLD</span>
                <span>1,638 MLD (Current)</span>
                <span>2,500 MLD</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1">
                <span className="text-blue-200">Customer Meter Inaccuracies (Under-registration)</span>
                <span className="text-amber-400 font-mono font-bold">{meterErrors} MLD</span>
              </div>
              <input
                type="range"
                min="20"
                max="400"
                step="2"
                value={meterErrors}
                onChange={(e) => setMeterErrors(parseFloat(e.target.value))}
                className="w-full accent-amber-400 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-blue-400/60 mt-0.5 font-mono">
                <span>20 MLD</span>
                <span>182 MLD (Current)</span>
                <span>400 MLD</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between font-medium mb-1">
                <span className="text-blue-200">Blended Water Tariff Rate (INR per Kilolitre)</span>
                <span className="text-cyan-400 font-mono font-bold">₹{tariffPerKl.toFixed(2)}/KL</span>
              </div>
              <input
                type="range"
                min="8.0"
                max="40.0"
                step="0.5"
                value={tariffPerKl}
                onChange={(e) => setTariffPerKl(parseFloat(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-blue-400/60 mt-0.5 font-mono">
                <span>₹8/KL</span>
                <span>₹15/KL (Blended)</span>
                <span>₹40/KL (Bulk)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Breakdown Visualizer Chart */}
        <div className="col-span-12 lg:col-span-5 glass-card p-5 flex flex-col justify-between">
          <div>
            <div className="text-sm font-bold text-white mb-1">HMWSSB Water Balance Stream Share</div>
            <p className="text-xs text-blue-400 mb-4">Volume distribution across revenue and loss components (MLD)</p>

            <div className="h-56">
              {mounted && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={waterBalanceData} layout="vertical" margin={{ left: 10, right: 16, top: 0, bottom: 0 }}>
                    <XAxis type="number" tick={{ fill: '#8bb8d4', fontSize: 10 }} unit=" MLD" />
                    <YAxis type="category" dataKey="name" tick={{ fill: '#8bb8d4', fontSize: 10 }} width={108} />
                    <Tooltip content={<WaterBalanceTooltip />} />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                      {waterBalanceData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-cyan-950/30 border border-cyan-500/20 text-xs mt-3">
            <span className="text-cyan-300 font-bold">HMWSSB / CAG Audit Insight: </span>
            <span className="text-blue-200">
              Of the {nonRevenueWater.toFixed(1)} MLD lost across Hyderabad&apos;s 12,304 km grid,{' '}
              {mainsLeakage.toFixed(1)} MLD ({physicalSharePct}%) is physical underground leakage recoverable via acoustic AMI &amp; pressure management (ILI {ili.toFixed(2)}).
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
