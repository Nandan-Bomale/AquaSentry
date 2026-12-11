'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  Droplets,
  Gauge,
  IndianRupee,
  Radio,
  ShieldAlert,
  TrendingUp,
  Wrench,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

interface ZoneMetric {
  id: string;
  name: string;
  shortName: string;
  households: number;
  avg_loss_pct: number;
  status: 'CRITICAL' | 'WARNING' | 'NORMAL';
  daily_supply_mld: number;
  daily_loss_mld: number;
}

const ZONES: ZoneMetric[] = [
  { id: 'Z-001', name: 'Charminar (Old City)', shortName: 'Charminar', households: 168000, avg_loss_pct: 44.2, status: 'CRITICAL', daily_supply_mld: 312, daily_loss_mld: 137.9 },
  { id: 'Z-002', name: 'Asifnagar & Tolichowki', shortName: 'Asifnagar', households: 154000, avg_loss_pct: 41.5, status: 'CRITICAL', daily_supply_mld: 286, daily_loss_mld: 118.7 },
  { id: 'Z-003', name: 'Secunderabad & Marredpally', shortName: 'Secunderabad', households: 182000, avg_loss_pct: 33.8, status: 'WARNING', daily_supply_mld: 338, daily_loss_mld: 114.2 },
  { id: 'Z-004', name: 'Kukatpally & Moosapet', shortName: 'Kukatpally', households: 215000, avg_loss_pct: 36.4, status: 'CRITICAL', daily_supply_mld: 382, daily_loss_mld: 139.0 },
  { id: 'Z-005', name: 'Khairatabad & Banjara Hills', shortName: 'Khairatabad', households: 145000, avg_loss_pct: 26.2, status: 'WARNING', daily_supply_mld: 264, daily_loss_mld: 69.2 },
  { id: 'Z-006', name: 'Serilingampally (HITEC City)', shortName: 'HITEC City', households: 205000, avg_loss_pct: 18.6, status: 'NORMAL', daily_supply_mld: 368, daily_loss_mld: 68.4 },
  { id: 'Z-007', name: 'L.B. Nagar & Sahebnagar', shortName: 'L.B. Nagar', households: 196000, avg_loss_pct: 31.4, status: 'WARNING', daily_supply_mld: 344, daily_loss_mld: 108.0 },
  { id: 'Z-008', name: 'Malkajgiri & Uppal', shortName: 'Malkajgiri', households: 175000, avg_loss_pct: 22.9, status: 'NORMAL', daily_supply_mld: 306, daily_loss_mld: 70.1 },
];

const SOURCE_MIX = [
  { name: 'Krishna (Phase I–III)', share: 47, mld: 1222, color: '#00d4ff' },
  { name: 'Godavari (Phase I)', share: 30, mld: 780, color: '#00ff88' },
  { name: 'Manjeera / Singur', share: 15, mld: 390, color: '#38bdf8' },
  { name: 'Osmansagar & Himayatsagar', share: 8, mld: 208, color: '#ffd700' },
];

const ALERTS = [
  {
    id: 'ALT-001',
    zone: 'Asifnagar & Tolichowki',
    type: 'LEAK_SIGNAL',
    severity: 'CRITICAL',
    message: 'Night flow 3.4x above baseline — longitudinal crack detected on Conduit P-101',
    time: '9 min ago',
    loss: '680 L/min',
  },
  {
    id: 'ALT-002',
    zone: 'Kukatpally & Moosapet',
    type: 'PRESSURE_DROP',
    severity: 'CRITICAL',
    message: 'Pressure dropped 0.9 bar in 90 min — pinhole surge on Manjeera Feeder P-102',
    time: '24 min ago',
    loss: '520 L/min',
  },
  {
    id: 'ALT-003',
    zone: 'Charminar (Old City)',
    type: 'JOINT_RUPTURE',
    severity: 'HIGH',
    message: 'Bell-joint acoustic resonance flagged on Himayatsagar South Trunk P-103',
    time: '52 min ago',
    loss: '390 L/min',
  },
  {
    id: 'ALT-004',
    zone: 'Secunderabad & Marredpally',
    type: 'METER_FAULT',
    severity: 'HIGH',
    message: 'Zero-read CAN cluster: 42 bulk AMI meters silent across Marredpally feeder',
    time: '2 hr ago',
    loss: '—',
  },
];

function genSeries() {
  return Array.from({ length: 30 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 29 + i);
    const supply = 2600 + Math.sin(i * 0.32) * 48 + Math.cos(i * 0.15) * 18;
    const billed = 1690 + Math.cos(i * 0.28) * 34 + Math.sin(i * 0.2) * 12;
    const nrw = ((supply - billed) / supply) * 100;
    return {
      date: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      supply: parseFloat(supply.toFixed(1)),
      billed: parseFloat(billed.toFixed(1)),
      nrw: parseFloat(nrw.toFixed(1)),
    };
  });
}

const SYSTEM_SERIES = genSeries();

const WATER_BALANCE = [
  { name: 'Billed Auth.', value: 65.0, mld: 1690, color: '#00ff88' },
  { name: 'Unbilled Auth.', value: 4.0, mld: 104, color: '#00d4ff' },
  { name: 'Physical Mains & MBR Loss', value: 20.0, mld: 520, color: '#ff3366' },
  { name: 'Apparent/Meter & Theft Loss', value: 11.0, mld: 286, color: '#ff6b35' },
];

const ZONE_BAR = ZONES.map((z) => ({
  id: z.id,
  name: z.shortName,
  fullName: z.name,
  nrw: z.avg_loss_pct,
  supply: z.daily_supply_mld,
  households: z.households,
  color: z.status === 'CRITICAL' ? '#ff3366' : z.status === 'WARNING' ? '#ff6b35' : '#00ff88',
}));

interface DonutTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number;
    payload?: { name: string; value: number; mld: number; color: string };
  }>;
}

const DonutTooltip = ({ active, payload }: DonutTooltipProps) => {
  if (!active || !payload?.length || !payload[0]?.payload) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl bg-[#031629] border border-cyan-500/30 px-3 py-2 text-[11px] shadow-xl">
      <div className="font-bold text-white mb-0.5">{item.name}</div>
      <div className="font-mono font-bold" style={{ color: item.color }}>
        {item.value.toFixed(1)}% ({item.mld} MLD)
      </div>
    </div>
  );
};

interface ZoneBarTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload?: (typeof ZONE_BAR)[number];
  }>;
}

const ZoneBarTooltip = ({ active, payload }: ZoneBarTooltipProps) => {
  if (!active || !payload?.length || !payload[0]?.payload) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-xl bg-[#031629] border border-cyan-500/30 px-3 py-2 text-[11px] shadow-xl">
      <div className="font-bold text-cyan-300">
        {row.id}: {row.fullName}
      </div>
      <div className="text-blue-200 mt-1 font-mono">
        NRW Loss: <span style={{ color: row.color }} className="font-bold">{row.nrw}%</span>
      </div>
      <div className="text-blue-300/80 font-mono">
        Supply: {row.supply} MLD • {(row.households / 1000).toFixed(0)}k conn.
      </div>
    </div>
  );
};

export default function Dashboard() {
  const [mounted, setMounted] = useState<boolean>(false);
  const [liveNrw, setLiveNrw] = useState<number>(35.0);

  useEffect(() => {
    setMounted(true);
    const timer = setInterval(() => {
      setLiveNrw((prev) => {
        const next = prev + (Math.random() - 0.5) * 0.16;
        return parseFloat(Math.max(34.4, Math.min(35.6, next)).toFixed(1));
      });
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  const kpiCards = [
    {
      label: 'System Input Volume',
      val: '2,600.0',
      unit: 'MLD',
      sub: 'Krishna / Godavari / Manjeera / Twin Lakes',
      color: '#00d4ff',
      icon: Droplets,
    },
    {
      label: 'Billed Revenue Water',
      val: '1,690.0',
      unit: 'MLD',
      sub: '65.0% Revenue Generating',
      color: '#00ff88',
      icon: TrendingUp,
    },
    {
      label: 'Unaccounted NRW Gap',
      val: '910.0',
      unit: 'MLD',
      sub: '35.0% Physical + Commercial',
      color: '#ff3366',
      icon: AlertTriangle,
    },
    {
      label: 'Revenue Exposure',
      val: '₹136.5',
      unit: 'Lakh/day',
      sub: 'Blended ₹15/KL • CAG Est: ₹4.71Cr/d',
      color: '#ff6b35',
      icon: IndianRupee,
    },
    {
      label: 'Active Trunk Bursts',
      val: '3 Mains',
      unit: '',
      sub: 'P-101, P-102 & P-103 Flagged',
      color: '#ff3366',
      icon: ShieldAlert,
    },
    {
      label: 'Recovered This Month',
      val: '148.5',
      unit: 'ML',
      sub: '+21% via Acoustic AMI',
      color: '#00ff88',
      icon: Activity,
    },
    {
      label: 'Mean Response Time',
      val: '16.2',
      unit: 'hrs',
      sub: 'Down from 44.0 hrs',
      color: '#ffd700',
      icon: Wrench,
    },
    {
      label: 'Smart Meter Coverage',
      val: '68.4%',
      unit: '',
      sub: 'Closing CAG 82% Metering Gap',
      color: '#38bdf8',
      icon: Radio,
    },
  ];

  return (
    <div className="p-6 md:p-8 min-h-screen bg-[#020b18] text-slate-100 space-y-6">
      {/* Top SCADA Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-5 border-b border-cyan-500/15">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl md:text-[26px] font-black text-white tracking-tight">
              HMWSSB Municipal SCADA Operations Overview
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              GRID SYNCHRONIZED
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-cyan-500/10 text-cyan-300 border border-cyan-500/25">
              CAG / IWA AUDIT LIVE
            </span>
          </div>
          <p className="text-xs text-blue-300/80 mt-1.5 font-medium">
            Hyderabad Metro Water Grid • 14.4 Lakh Connections • 8 Key DMA Clusters • 12,304 km Network
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-[#031629] border border-cyan-500/30 flex items-center gap-2.5 shadow-lg shadow-cyan-950/40">
            <Gauge className="w-4 h-4 text-cyan-400" />
            <span className="text-xs text-blue-300 font-medium">Live NRW Rate:</span>
            <span className="text-base font-black font-mono text-rose-400">{liveNrw.toFixed(1)}%</span>
          </div>

          <Link
            href="/field-dispatch"
            className="px-4 py-2.5 rounded-xl font-bold text-xs bg-gradient-to-r from-cyan-400 to-blue-500 text-black hover:scale-[1.03] transition-all shadow-lg shadow-cyan-500/20"
          >
            + Dispatch Ground Team
          </Link>
        </div>
      </div>

      {/* Bulk Raw Water Source Mix Strip */}
      <div className="glass-card p-4 border border-cyan-500/20 bg-[#031629]/90">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
              Hyderabad Bulk Water Source Telemetry Mix (2,600 MLD SIV)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {SOURCE_MIX.map((src) => (
              <div
                key={src.name}
                className="px-2.5 py-1 rounded-full bg-[#020b18]/80 border border-cyan-500/20 flex items-center gap-2 text-[11px]"
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: src.color }} />
                <span className="text-blue-200 font-medium">{src.name}</span>
                <span className="font-mono font-bold" style={{ color: src.color }}>
                  ~{src.share}%
                </span>
                <span className="text-[10px] text-blue-400/70 font-mono">({src.mld} MLD)</span>
              </div>
            ))}
          </div>
        </div>
        <div className="h-2 w-full rounded-full overflow-hidden flex bg-[#020b18] border border-cyan-500/15">
          {SOURCE_MIX.map((src) => (
            <div
              key={src.name}
              style={{ width: `${src.share}%`, backgroundColor: src.color }}
              title={`${src.name}: ${src.share}% (${src.mld} MLD)`}
              className="h-full transition-all"
            />
          ))}
        </div>
      </div>

      {/* 8 Metric KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((k) => {
          const Icon = k.icon;
          return (
            <div
              key={k.label}
              className="glass-card p-4 rounded-2xl border border-cyan-500/15 bg-[#031629]/85 backdrop-blur-md shadow-xl relative overflow-hidden"
            >
              <div className="flex items-center justify-between">
                <div className="text-[11px] font-bold text-blue-400 uppercase tracking-wider">{k.label}</div>
                <Icon className="w-4 h-4 opacity-80" style={{ color: k.color }} />
              </div>
              <div className="text-2xl md:text-3xl font-black mt-1.5 font-mono tracking-tight" style={{ color: k.color }}>
                {k.val} <span className="text-xs font-sans font-semibold text-blue-300">{k.unit}</span>
              </div>
              <div className="text-[11px] text-blue-300/75 mt-1.5 truncate" title={k.sub}>
                {k.sub}
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-12 gap-6">
        {/* 30-Day Trend (8 cols) */}
        <div className="col-span-12 lg:col-span-8 glass-card p-5 rounded-2xl border border-cyan-500/15 bg-[#031629]/80 backdrop-blur-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">HMWSSB System Water Balance — 30 Day Diurnal History</h3>
              <p className="text-xs text-blue-400">Total SIV (~2,600 MLD) vs Billed Authorised Consumption (~1,690 MLD)</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-cyan-400 font-semibold">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" /> Supply (MLD)
              </span>
              <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Billed (MLD)
              </span>
            </div>
          </div>

          <div style={{ width: '100%', height: 265 }}>
            {mounted && (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={SYSTEM_SERIES} margin={{ top: 10, right: 12, left: -5, bottom: 0 }}>
                  <defs>
                    <linearGradient id="supGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00d4ff" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#00d4ff" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="billGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00ff88" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#00ff88" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 212, 255, 0.08)" vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: '#8bb8d4', fontSize: 10 }} interval={4} />
                  <YAxis tick={{ fill: '#8bb8d4', fontSize: 10 }} unit=" MLD" domain={[1400, 2800]} width={68} />
                  <Tooltip
                    contentStyle={{ background: '#031629', borderColor: 'rgba(0,212,255,0.3)', borderRadius: 10, fontSize: 11 }}
                  />
                  <Area type="monotone" dataKey="supply" name="Supply" stroke="#00d4ff" strokeWidth={2} fill="url(#supGrad)" />
                  <Area type="monotone" dataKey="billed" name="Billed" stroke="#00ff88" strokeWidth={2.5} fill="url(#billGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Water Balance Donut (4 cols) */}
        <div className="col-span-12 lg:col-span-4 glass-card p-5 rounded-2xl border border-cyan-500/15 bg-[#031629]/80 backdrop-blur-md flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white mb-1">Water Loss Breakdown</h3>
            <p className="text-xs text-blue-400 mb-2">Share of 2,600 MLD System Input Volume</p>

            <div style={{ width: '100%', height: 185 }}>
              {mounted && (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={WATER_BALANCE} cx="50%" cy="50%" innerRadius={48} outerRadius={76} dataKey="value" paddingAngle={3}>
                      {WATER_BALANCE.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<DonutTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="space-y-1.5 pt-2 text-xs">
            {WATER_BALANCE.map((item) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: item.color }} />
                  <span className="text-blue-200">{item.name}</span>
                </div>
                <span className="font-bold font-mono" style={{ color: item.color }}>
                  {item.value.toFixed(1)}% <span className="text-[10px] text-blue-400/75">({item.mld} MLD)</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Zone Comparison Bar (7 cols) */}
        <div className="col-span-12 lg:col-span-7 glass-card p-5 rounded-2xl border border-cyan-500/15 bg-[#031629]/80 backdrop-blur-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-white">NRW Loss Percentage by HMWSSB DMA</h3>
              <p className="text-xs text-blue-400">Comparing all 8 Hyderabad distribution zones (14.4L connections)</p>
            </div>
            <div className="flex items-center gap-2 text-[11px]">
              <span className="text-rose-400 font-bold">&gt;35% Critical</span>
              <span className="text-blue-500">•</span>
              <span className="text-orange-400 font-bold">25–35% Warning</span>
              <span className="text-blue-500">•</span>
              <span className="text-emerald-400 font-bold">&lt;25% Normal</span>
            </div>
          </div>

          <div style={{ width: '100%', height: 235 }}>
            {mounted && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ZONE_BAR} margin={{ top: 5, right: 10, left: -16, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 212, 255, 0.08)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#8bb8d4', fontSize: 10 }} interval={0} />
                  <YAxis tick={{ fill: '#8bb8d4', fontSize: 10 }} unit="%" domain={[0, 50]} />
                  <Tooltip content={<ZoneBarTooltip />} />
                  <Bar dataKey="nrw" radius={[6, 6, 0, 0]}>
                    {ZONE_BAR.map((entry, index) => (
                      <Cell key={`bar-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Active Alerts Feed (5 cols) */}
        <div className="col-span-12 lg:col-span-5 glass-card p-5 rounded-2xl border border-cyan-500/15 bg-[#031629]/80 backdrop-blur-md">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold text-white">Live AI Alarm Stream</h3>
              <p className="text-xs text-blue-400">Anomalies flagged by Isolation Forest + Acoustic AMI</p>
            </div>
            <Link href="/anomalies" className="text-xs text-cyan-400 font-bold hover:underline">
              View All →
            </Link>
          </div>

          <div className="space-y-2.5">
            {ALERTS.map((alert) => (
              <div
                key={alert.id}
                className="p-3 rounded-xl bg-blue-950/40 border border-blue-900/50 hover:border-cyan-500/35 transition-all text-xs"
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                        alert.severity === 'CRITICAL'
                          ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                          : 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                      }`}
                    >
                      {alert.severity}
                    </span>
                    <span className="text-[10px] font-mono text-cyan-300/80">{alert.type}</span>
                  </div>
                  <span className="text-[10px] text-blue-400 font-mono">{alert.time}</span>
                </div>
                <div className="font-semibold text-white mt-1 leading-snug">{alert.message}</div>
                <div className="flex items-center justify-between text-[10px] text-blue-300 mt-2 pt-1 border-t border-blue-900/40">
                  <span>
                    DMA: <b className="text-cyan-200">{alert.zone}</b>
                  </span>
                  {alert.loss !== '—' && <span className="text-rose-400 font-bold font-mono">💧 {alert.loss}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
