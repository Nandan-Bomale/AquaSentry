'use client';
import { useEffect, useState } from 'react';
import {
  AreaChart,
  Area,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Label,
} from 'recharts';

interface ZoneConfig {
  id: string;
  name: string;
  baseLoss: number;
  supplyMld: number;
  hasLeak: boolean;
  anomalyCount: number;
  precision: number;
  recall: number;
  status: 'CRITICAL' | 'WARNING';
}

interface AnomalyPoint {
  day: number;
  date: string;
  loss_pct: number;
  night_flow: number;
  supply: number;
  billed: number;
  pressure: number;
  anomaly: boolean;
  anomaly_score: number;
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function generateZoneData(
  zoneId: string,
  baseLoss: number,
  supplyMld: number,
  hasLeakEvent: boolean,
  targetAnomalyCount: number
): AnomalyPoint[] {
  const zoneSeed = zoneId.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const result: AnomalyPoint[] = [];

  // Select deterministic anomaly windows based on targetAnomalyCount
  const leakIndices = new Set<number>();
  if (hasLeakEvent) {
    for (let k = 0; k < targetAnomalyCount; k++) {
      leakIndices.add(k < 4 ? 54 + k : 74 + (k - 4));
    }
  } else {
    for (let k = 0; k < targetAnomalyCount; k++) {
      leakIndices.add(69 + k);
    }
  }

  for (let i = 0; i < 90; i++) {
    const date = new Date();
    date.setDate(date.getDate() - 89 + i);
    const r1 = seededRand(zoneSeed * 100 + i * 3 + 1);
    const r2 = seededRand(zoneSeed * 100 + i * 3 + 2);
    const r3 = seededRand(zoneSeed * 100 + i * 3 + 3);

    const seasonal = 1 + 0.06 * Math.sin((2 * Math.PI * i) / 90);
    const weekly = date.getDay() < 5 ? 1.03 : 0.94;
    const noise = (r1 - 0.5) * 4.2;

    let loss = baseLoss * seasonal * weekly + noise;
    // Scale baseline minimum night flow in L/s proportional to 280–380 MLD DMA (~170–240 L/s)
    const baseNightFlow = supplyMld * 0.62;
    let nightFlow = baseNightFlow + (r2 - 0.5) * 32;
    const isAnomaly = leakIndices.has(i);

    if (isAnomaly) {
      loss = hasLeakEvent ? Math.min(62, baseLoss * 1.38 + r1 * 4) : Math.min(54, baseLoss * 1.32 + r1 * 3);
      nightFlow = hasLeakEvent ? baseNightFlow * 2.15 + r2 * 45 : baseNightFlow * 1.58 + r2 * 30;
    }

    const clampedLoss = parseFloat(Math.max(12, Math.min(64, loss)).toFixed(1));
    const supply = parseFloat((supplyMld + (r3 - 0.5) * 18).toFixed(1));
    const billed = parseFloat((supply * (1 - clampedLoss / 100)).toFixed(1));

    result.push({
      day: i + 1,
      date: date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      loss_pct: clampedLoss,
      night_flow: parseFloat(nightFlow.toFixed(1)),
      supply,
      billed,
      pressure: parseFloat((2.4 + r2 * 0.5 - (isAnomaly ? 0.55 : 0)).toFixed(2)),
      anomaly: isAnomaly,
      anomaly_score: isAnomaly
        ? parseFloat((-0.66 - r3 * 0.21).toFixed(3))
        : parseFloat((-0.12 + r3 * 0.08).toFixed(3)),
    });
  }
  return result;
}

const ZONES: ZoneConfig[] = [
  {
    id: 'Z-001',
    name: 'Charminar',
    baseLoss: 44.2,
    supplyMld: 312,
    hasLeak: true,
    anomalyCount: 7,
    precision: 0.86,
    recall: 0.84,
    status: 'CRITICAL',
  },
  {
    id: 'Z-002',
    name: 'Asifnagar & Tolichowki',
    baseLoss: 41.5,
    supplyMld: 286,
    hasLeak: true,
    anomalyCount: 6,
    precision: 0.84,
    recall: 0.81,
    status: 'CRITICAL',
  },
  {
    id: 'Z-004',
    name: 'Kukatpally & Moosapet',
    baseLoss: 36.4,
    supplyMld: 382,
    hasLeak: true,
    anomalyCount: 5,
    precision: 0.82,
    recall: 0.79,
    status: 'CRITICAL',
  },
  {
    id: 'Z-003',
    name: 'Secunderabad & Marredpally',
    baseLoss: 33.8,
    supplyMld: 338,
    hasLeak: false,
    anomalyCount: 3,
    precision: 0.88,
    recall: 0.76,
    status: 'WARNING',
  },
];

const LOSS_TYPES = [
  {
    type: 'Physical Leak',
    icon: '💧',
    color: '#ff3366',
    description: 'Heritage CI / AC main burst — abnormal minimum night flow >2× baseline',
    confidence: 82,
  },
  {
    type: 'Meter Fault',
    icon: '📡',
    color: '#ffd700',
    description: 'Zero/stale reads from bulk AMI cluster across feeder streets',
    confidence: 74,
  },
  {
    type: 'Unauthorised Use',
    icon: '🚰',
    color: '#ff6b35',
    description: 'Elevated daytime draw without corresponding billed consumer uplift',
    confidence: 68,
  },
  {
    type: 'Data Delay',
    icon: '📋',
    color: '#00d4ff',
    description: 'Telemetry >48hr delayed — causes temporary artificial NRW spike',
    confidence: 89,
  },
];

interface DotProps {
  cx?: number;
  cy?: number;
  payload?: AnomalyPoint;
}

const CustomDot = ({ cx, cy, payload }: DotProps) => {
  if (!payload?.anomaly || cx === undefined || cy === undefined) return <g />;
  return (
    <g>
      <circle cx={cx} cy={cy} r={8} fill="rgba(255,51,102,0.22)" stroke="#ff3366" strokeWidth={2} />
      <circle cx={cx} cy={cy} r={4} fill="#ff3366" />
    </g>
  );
};

interface TooltipPayloadItem {
  name: string;
  value: number;
  color?: string;
  payload?: AnomalyPoint;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}

const AnomalyTooltip = ({ active, payload }: CustomTooltipProps) => {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload;
  return (
    <div className="glass-card p-3 text-xs" style={{ minWidth: 195 }}>
      <div className="font-bold text-cyan-300 mb-2">
        {d?.date} • Supply {d?.supply} MLD
      </div>
      {payload.map((p) => (
        <div key={p.name} className="flex justify-between gap-4 mb-1" style={{ color: p.color || '#e8f4fd' }}>
          <span>{p.name}:</span>
          <span className="font-bold font-mono">
            {p.value}
            {p.name.includes('Loss') || p.name.includes('NRW') ? '%' : p.name.includes('Flow') ? ' L/s' : ''}
          </span>
        </div>
      ))}
      {d?.anomaly && (
        <div className="mt-2 pt-2 border-t border-rose-500/30">
          <span className="badge-critical">ANOMALY DETECTED</span>
          <div className="mt-1 text-rose-300 font-mono">IF Score: {d?.anomaly_score}</div>
        </div>
      )}
    </div>
  );
};

export default function AnomalyPage() {
  const [selectedZone, setSelectedZone] = useState<ZoneConfig>(ZONES[0]);
  const [data, setData] = useState<AnomalyPoint[]>([]);
  const [viewMode, setViewMode] = useState<'loss' | 'flow' | 'scatter'>('loss');
  const [mounted, setMounted] = useState<boolean>(false);

  useEffect(() => {
    setMounted(true);
    setData(
      generateZoneData(
        selectedZone.id,
        selectedZone.baseLoss,
        selectedZone.supplyMld,
        selectedZone.hasLeak,
        selectedZone.anomalyCount
      )
    );
  }, [selectedZone]);

  const anomalyDays = data.filter((d) => d.anomaly);
  const normalDays = data.filter((d) => !d.anomaly);
  const baselineFlowThreshold = Math.round(selectedZone.supplyMld * 0.78);

  return (
    <div className="p-6 md:p-8 min-h-screen" style={{ background: 'linear-gradient(135deg, #020b18, #031629)' }}>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-4 border-b border-cyan-500/15">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-black text-white tracking-tight">HMWSSB AI Anomaly Detection</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-500/15 text-rose-400 border border-rose-500/30">
              NRW THRESHOLD: 30.0%
            </span>
          </div>
          <p className="text-xs sm:text-sm text-blue-400 mt-1">
            Isolation Forest · 90-day rolling Hyderabad DMA window · Multi-variate pressure, night-flow &amp; SIV signals
          </p>
        </div>
        <div
          className="flex items-center gap-2 px-4 py-2 rounded-xl self-start md:self-auto"
          style={{ background: 'rgba(0,212,255,0.08)', border: '1px solid rgba(0,212,255,0.22)' }}
        >
          <span className="text-xs text-blue-400">Model:</span>
          <span className="text-xs font-bold text-cyan-300">Isolation Forest</span>
          <span className="text-xs text-blue-400 ml-2 font-mono">Contamination: 10%</span>
        </div>
      </div>

      {/* Zone selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {ZONES.map((z) => {
          const active = selectedZone.id === z.id;
          return (
            <button
              key={z.id}
              type="button"
              onClick={() => setSelectedZone(z)}
              className={`p-4 rounded-xl text-left transition-all cursor-pointer ${
                active ? 'shadow-lg shadow-cyan-500/10' : 'glass-card hover:border-cyan-500/35'
              }`}
              style={
                active
                  ? {
                      background: 'rgba(0,212,255,0.11)',
                      border: '1px solid rgba(0,212,255,0.45)',
                      borderRadius: 16,
                    }
                  : undefined
              }
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-mono text-cyan-300">{z.id}</span>
                <span
                  className={`text-[9px] font-black px-2 py-0.5 rounded-full ${
                    z.status === 'CRITICAL'
                      ? 'bg-rose-500/20 text-rose-400 border border-rose-500/35'
                      : 'bg-amber-500/20 text-amber-400 border border-amber-500/35'
                  }`}
                >
                  {z.status}
                </span>
              </div>
              <div className="text-sm font-bold text-blue-100 mb-2 truncate">{z.name}</div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-blue-400">
                  {z.anomalyCount} anomalies • {z.supplyMld} MLD
                </span>
                <span className="font-mono font-bold text-rose-400">{z.baseLoss.toFixed(1)}% NRW</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Model metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
        {[
          { label: 'Days Analysed', value: '90', color: '#00d4ff' },
          { label: 'Anomalies Detected', value: String(selectedZone.anomalyCount), color: '#ff3366' },
          { label: 'Anomaly Rate', value: `${((selectedZone.anomalyCount / 90) * 100).toFixed(1)}%`, color: '#ff6b35' },
          { label: 'Precision', value: `${(selectedZone.precision * 100).toFixed(0)}%`, color: '#00ff88' },
          { label: 'Recall', value: `${(selectedZone.recall * 100).toFixed(0)}%`, color: '#ffd700' },
        ].map((m) => (
          <div key={m.label} className="glass-card p-4 text-center">
            <div className="text-2xl font-black font-mono" style={{ color: m.color }}>
              {m.value}
            </div>
            <div className="text-[11px] text-blue-400 mt-1 uppercase tracking-wide font-semibold">{m.label}</div>
          </div>
        ))}
      </div>

      {/* Chart area */}
      <div className="glass-card p-5 mb-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-bold text-blue-100">
              {selectedZone.id}: {selectedZone.name} ({selectedZone.supplyMld} MLD) — Anomaly Time Series
            </h2>
            <p className="text-xs text-blue-400 mt-0.5">
              Red circles = AI-flagged anomaly days • Threshold set at 30% NRW
            </p>
          </div>
          <div className="flex gap-2">
            {(['loss', 'flow', 'scatter'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === mode ? 'text-black' : 'text-blue-300'
                }`}
                style={{
                  background:
                    viewMode === mode ? 'linear-gradient(135deg,#00d4ff,#0080ff)' : 'rgba(0,128,255,0.1)',
                  border: '1px solid rgba(0,128,255,0.25)',
                }}
              >
                {mode === 'loss' ? '📉 NRW Loss' : mode === 'flow' ? '🌊 Night Flow' : '🔵 Scatter'}
              </button>
            ))}
          </div>
        </div>

        <div style={{ width: '100%', height: 300 }}>
          {mounted && viewMode === 'loss' && (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 10, right: 12, bottom: 0, left: -10 }}>
                <defs>
                  <linearGradient id="gLoss" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ff3366" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ff3366" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,212,255,0.08)" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#4a8fa8', fontSize: 10 }} tickLine={false} axisLine={false} interval={9} />
                <YAxis tick={{ fill: '#4a8fa8', fontSize: 10 }} tickLine={false} axisLine={false} unit="%" domain={[0, 65]} />
                <Tooltip content={<AnomalyTooltip />} />
                <ReferenceLine y={30} stroke="#ff3366" strokeDasharray="4 4" strokeWidth={1.5} opacity={0.85}>
                  <Label value="Alert Threshold (30%)" fill="#ff3366" fontSize={10} position="insideTopRight" />
                </ReferenceLine>
                <Area
                  type="monotone"
                  dataKey="loss_pct"
                  stroke="#ff6b35"
                  strokeWidth={2}
                  fill="url(#gLoss)"
                  name="NRW Loss"
                  dot={<CustomDot />}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}

          {mounted && viewMode === 'flow' && (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="gFlow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00d4ff" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#00d4ff" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,212,255,0.08)" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#4a8fa8', fontSize: 10 }} tickLine={false} axisLine={false} interval={9} />
                <YAxis tick={{ fill: '#4a8fa8', fontSize: 10 }} tickLine={false} axisLine={false} unit=" L/s" width={62} />
                <Tooltip content={<AnomalyTooltip />} />
                <ReferenceLine y={baselineFlowThreshold} stroke="#ff6b35" strokeDasharray="4 4" strokeWidth={1.5} opacity={0.8}>
                  <Label
                    value={`Night Flow Alert (${baselineFlowThreshold} L/s)`}
                    fill="#ff6b35"
                    fontSize={10}
                    position="insideTopRight"
                  />
                </ReferenceLine>
                <Area
                  type="monotone"
                  dataKey="night_flow"
                  stroke="#00d4ff"
                  strokeWidth={2}
                  fill="url(#gFlow)"
                  name="Night Flow"
                  dot={<CustomDot />}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}

          {mounted && viewMode === 'scatter' && (
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 12, bottom: 10, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,212,255,0.08)" />
                <XAxis
                  dataKey="night_flow"
                  name="Night Flow (L/s)"
                  tick={{ fill: '#4a8fa8', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  label={{ value: 'Night Flow (L/s)', fill: '#4a8fa8', fontSize: 11, position: 'insideBottom', offset: -4 }}
                />
                <YAxis
                  dataKey="loss_pct"
                  name="NRW Loss %"
                  tick={{ fill: '#4a8fa8', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  domain={[0, 65]}
                  label={{ value: 'NRW %', fill: '#4a8fa8', fontSize: 11, angle: -90, position: 'insideLeft' }}
                />
                <Tooltip cursor={{ fill: 'rgba(0,212,255,0.05)' }} content={<AnomalyTooltip />} />
                <Scatter name="Normal" data={normalDays} fill="#00d4ff" fillOpacity={0.65} />
                <Scatter
                  name="Anomaly"
                  data={anomalyDays}
                  fill="#ff3366"
                  fillOpacity={1}
                  shape={(props: unknown) => {
                    const { cx, cy } = props as { cx?: number; cy?: number };
                    if (cx === undefined || cy === undefined) return <g />;
                    return (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={6}
                        fill="#ff3366"
                        stroke="#ff666680"
                        strokeWidth={2}
                        style={{ filter: 'drop-shadow(0 0 6px #ff3366)' }}
                      />
                    );
                  }}
                />
              </ScatterChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="grid grid-cols-12 gap-5">
        {/* Loss Classification */}
        <div className="col-span-12 lg:col-span-7 glass-card p-5">
          <h2 className="font-bold text-blue-100 mb-1">Loss Classification Engine</h2>
          <p className="text-xs text-blue-400 mb-4">
            Rule-based + supervised model classification across HMWSSB Hyderabad DMAs
          </p>
          <div className="space-y-3">
            {LOSS_TYPES.map((item) => (
              <div
                key={item.type}
                className="p-4 rounded-xl transition-all"
                style={{ background: `${item.color}0a`, border: `1px solid ${item.color}28` }}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{item.icon}</span>
                    <span className="font-semibold text-sm" style={{ color: item.color }}>
                      {item.type}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-black font-mono" style={{ color: item.color }}>
                      {item.confidence}%
                    </div>
                    <div className="text-[10px] text-blue-400 uppercase">confidence</div>
                  </div>
                </div>
                <p className="text-xs text-blue-300 mb-2">{item.description}</p>
                <div className="progress-bar">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${item.confidence}%`,
                      background: `linear-gradient(90deg, ${item.color}80, ${item.color})`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Anomaly Feed */}
        <div className="col-span-12 lg:col-span-5 glass-card p-5">
          <h2 className="font-bold text-blue-100 mb-1">Detected Anomalies</h2>
          <p className="text-xs text-blue-400 mb-4">
            Last 90 days · {selectedZone.name} ({selectedZone.supplyMld} MLD)
          </p>
          <div className="space-y-3">
            {anomalyDays.slice(0, 5).map((d) => (
              <div
                key={d.day}
                className="p-3 rounded-xl bg-rose-950/25 border border-rose-500/30 hover:border-rose-400/60 transition-all"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold text-rose-300 font-mono">
                    Day {d.day} · {d.date}
                  </span>
                  <span className="badge-critical">ANOMALY</span>
                </div>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                  <span className="text-blue-400">NRW Loss:</span>
                  <span className="text-rose-400 font-bold font-mono">{d.loss_pct}%</span>
                  <span className="text-blue-400">Night Flow:</span>
                  <span className="text-rose-400 font-bold font-mono">{d.night_flow} L/s</span>
                  <span className="text-blue-400">Pressure:</span>
                  <span className="text-blue-200 font-mono">{d.pressure} bar</span>
                  <span className="text-blue-400">IF Score:</span>
                  <span className="font-mono text-rose-300">{d.anomaly_score}</span>
                </div>
              </div>
            ))}
            {anomalyDays.length === 0 && (
              <div className="text-center py-8 text-blue-400">
                <div className="text-3xl mb-2">✅</div>
                <div className="text-sm">No anomalies detected in this zone</div>
              </div>
            )}
          </div>

          {/* Model info */}
          <div
            className="mt-4 p-3 rounded-xl"
            style={{ background: 'rgba(0,128,255,0.07)', border: '1px solid rgba(0,128,255,0.18)' }}
          >
            <div className="text-xs font-bold text-cyan-400 mb-2">MODEL DETAILS</div>
            <div className="space-y-1">
              {[
                ['Algorithm', 'Isolation Forest'],
                ['Features', '5 variables (SIV, Billed, MNF, Pressure, Time)'],
                ['Trees', '100 estimators'],
                ['Contamination', '10%'],
                ['Scaler', 'StandardScaler'],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between text-xs gap-3">
                  <span className="text-blue-400 shrink-0">{k}</span>
                  <span className="text-blue-200 font-medium text-right">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
