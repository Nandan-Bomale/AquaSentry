'use client';

import { useEffect, useState } from 'react';
import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Download,
  MapPin,
  Search,
  ShieldAlert,
  Users,
  Wrench,
  ArrowLeft,
} from 'lucide-react';

interface PriorityScores {
  vol_loss: number;
  infra_risk: number;
  vulnerability: number;
  anomaly: number;
  urgency: number;
}

interface PriorityItem {
  rank: number;
  investigation_id: string;
  zone: string;
  zone_id: string;
  segment_id: string;
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  total_score: number;
  scores: PriorityScores;
  loss_type: string;
  loss_confidence: number;
  avg_loss_pct: number;
  daily_loss_L: number;
  daily_revenue_loss: number;
  annual_revenue_loss: number;
  repair_cost: number;
  payback_days: number;
  recommended_action: string;
  households: number;
  vulnerability_level: 'High' | 'Medium' | 'Low';
  vulnerability_index: number;
  pipe_age: number;
  pipe_material: string;
  assigned_team: string;
  created_at: string;
  lat: number;
  lng: number;
}

const TARIFF_PER_KL = 15.0; // Blended HMWSSB tariff (₹15.0 / KL)

const PRIORITY_DATA: PriorityItem[] = [
  {
    rank: 1,
    investigation_id: 'INV-HMW-101',
    zone: 'Charminar (Old City)',
    zone_id: 'Z-001',
    segment_id: 'P-101',
    priority: 'CRITICAL',
    total_score: 91.4,
    scores: { vol_loss: 23.8, infra_risk: 24.2, vulnerability: 16.0, anomaly: 13.6, urgency: 13.8 },
    loss_type: 'Physical Leak',
    loss_confidence: 0.92,
    avg_loss_pct: 44.2,
    daily_loss_L: 4850000,
    daily_revenue_loss: 72750,
    annual_revenue_loss: 26553750,
    repair_cost: 680000,
    payback_days: 9.3,
    recommended_action: 'Emergency collar clamp & night PRV relief on 62-yr Cast Iron Trunk P-101 (Moghalpura Ring)',
    households: 168000,
    vulnerability_level: 'High',
    vulnerability_index: 0.8,
    pipe_age: 62,
    pipe_material: 'Cast Iron',
    assigned_team: 'Circle-1 Old City Squad',
    created_at: '14 min ago',
    lat: 17.3616,
    lng: 78.4747,
  },
  {
    rank: 2,
    investigation_id: 'INV-HMW-102',
    zone: 'Asifnagar & Tolichowki',
    zone_id: 'Z-002',
    segment_id: 'P-103',
    priority: 'CRITICAL',
    total_score: 84.6,
    scores: { vol_loss: 22.1, infra_risk: 22.5, vulnerability: 13.0, anomaly: 13.2, urgency: 13.8 },
    loss_type: 'Physical Leak',
    loss_confidence: 0.88,
    avg_loss_pct: 41.5,
    daily_loss_L: 3680000,
    daily_revenue_loss: 55200,
    annual_revenue_loss: 20148000,
    repair_cost: 590000,
    payback_days: 10.7,
    recommended_action: 'Replace fractured 54-yr Asbestos/CI feeder on Manjeera Corridor P-103 near Mehdipatnam',
    households: 154000,
    vulnerability_level: 'High',
    vulnerability_index: 0.65,
    pipe_age: 54,
    pipe_material: 'Asbestos/CI',
    assigned_team: 'Circle-3 Western Rapid Squad',
    created_at: '28 min ago',
    lat: 17.394,
    lng: 78.435,
  },
  {
    rank: 3,
    investigation_id: 'INV-HMW-103',
    zone: 'Kukatpally & Moosapet',
    zone_id: 'Z-004',
    segment_id: 'P-102',
    priority: 'CRITICAL',
    total_score: 76.8,
    scores: { vol_loss: 20.6, infra_risk: 20.4, vulnerability: 10.0, anomaly: 12.8, urgency: 13.0 },
    loss_type: 'Mixed (Leak + Meter)',
    loss_confidence: 0.85,
    avg_loss_pct: 36.4,
    daily_loss_L: 3120000,
    daily_revenue_loss: 46800,
    annual_revenue_loss: 17082000,
    repair_cost: 520000,
    payback_days: 11.1,
    recommended_action: 'Isolate burst saddle & install pressure valve on 48-yr Pit Cast Iron Main P-102',
    households: 215000,
    vulnerability_level: 'Medium',
    vulnerability_index: 0.5,
    pipe_age: 48,
    pipe_material: 'Pit Cast Iron',
    assigned_team: 'Circle-9 Kukatpally Unit',
    created_at: '1 hr ago',
    lat: 17.4849,
    lng: 78.4138,
  },
  {
    rank: 4,
    investigation_id: 'INV-HMW-104',
    zone: 'Secunderabad & Marredpally',
    zone_id: 'Z-003',
    segment_id: 'P-107',
    priority: 'HIGH',
    total_score: 67.5,
    scores: { vol_loss: 18.2, infra_risk: 17.8, vulnerability: 9.0, anomaly: 12.0, urgency: 10.5 },
    loss_type: 'Meter Fault / CAN Gap',
    loss_confidence: 0.81,
    avg_loss_pct: 33.8,
    daily_loss_L: 2450000,
    daily_revenue_loss: 36750,
    annual_revenue_loss: 13413750,
    repair_cost: 290000,
    payback_days: 7.9,
    recommended_action: 'Audit zero-read CAN cluster & recalibrate bulk flowmeter on 38-yr Cast Iron Trunk P-107',
    households: 182000,
    vulnerability_level: 'Medium',
    vulnerability_index: 0.45,
    pipe_age: 38,
    pipe_material: 'Cast Iron',
    assigned_team: 'Secunderabad AMI Audit Crew',
    created_at: '2 hr ago',
    lat: 17.4399,
    lng: 78.4983,
  },
  {
    rank: 5,
    investigation_id: 'INV-HMW-105',
    zone: 'L.B. Nagar & Sahebnagar',
    zone_id: 'Z-007',
    segment_id: 'P-105',
    priority: 'HIGH',
    total_score: 59.4,
    scores: { vol_loss: 16.5, infra_risk: 13.2, vulnerability: 11.0, anomaly: 10.2, urgency: 8.5 },
    loss_type: 'Commercial + Surge',
    loss_confidence: 0.77,
    avg_loss_pct: 31.4,
    daily_loss_L: 2180000,
    daily_revenue_loss: 32700,
    annual_revenue_loss: 11935500,
    repair_cost: 240000,
    payback_days: 7.3,
    recommended_action: 'Krishna Phase-III off-take P-105 surge damping & unauthorized tap reconciliation',
    households: 196000,
    vulnerability_level: 'Medium',
    vulnerability_index: 0.55,
    pipe_age: 16,
    pipe_material: 'Ductile Iron',
    assigned_team: 'Circle-5 L.B. Nagar Squad',
    created_at: '4 hr ago',
    lat: 17.3457,
    lng: 78.5522,
  },
  {
    rank: 6,
    investigation_id: 'INV-HMW-106',
    zone: 'Khairatabad & Banjara Hills',
    zone_id: 'Z-005',
    segment_id: 'P-106',
    priority: 'MEDIUM',
    total_score: 46.2,
    scores: { vol_loss: 12.4, infra_risk: 15.0, vulnerability: 5.0, anomaly: 7.8, urgency: 6.0 },
    loss_type: 'Contour Valve Leak',
    loss_confidence: 0.74,
    avg_loss_pct: 26.2,
    daily_loss_L: 1360000,
    daily_revenue_loss: 20400,
    annual_revenue_loss: 7446000,
    repair_cost: 165000,
    payback_days: 8.1,
    recommended_action: 'Reconcile 580m ridge contour valve gland leak on 38-yr Cast Iron feeder P-106',
    households: 145000,
    vulnerability_level: 'Low',
    vulnerability_index: 0.25,
    pipe_age: 38,
    pipe_material: 'Cast Iron',
    assigned_team: 'Circle-6 Central Ops',
    created_at: '7 hr ago',
    lat: 17.4126,
    lng: 78.4482,
  },
];

const SCORE_LABELS: Record<keyof PriorityScores, string> = {
  vol_loss: 'Volume Loss',
  infra_risk: 'Infrastructure Risk',
  vulnerability: 'Community Vuln.',
  anomaly: 'Anomaly Confidence',
  urgency: 'Urgency',
};

const HMWSSB_CREWS = [
  'Circle-1 Old City Squad',
  'Circle-3 Western Rapid Squad',
  'Circle-9 Kukatpally Unit',
  'Secunderabad AMI Audit Crew',
  'Circle-5 L.B. Nagar Squad',
  'Circle-6 Central Ops',
];

function ScoreRadar({ scores }: { scores: PriorityScores }) {
  const data = (Object.entries(scores) as [keyof PriorityScores, number][]).map(([key, val]) => ({
    subject: SCORE_LABELS[key],
    value: val,
    max: key === 'vol_loss' || key === 'infra_risk' ? 25 : key === 'vulnerability' ? 20 : 15,
  }));

  return (
    <ResponsiveContainer width="100%" height={210}>
      <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
        <PolarGrid stroke="rgba(0,212,255,0.18)" />
        <PolarAngleAxis dataKey="subject" tick={{ fill: '#8bb8d4', fontSize: 10 }} />
        <Radar dataKey="value" stroke="#00d4ff" fill="#00d4ff" fillOpacity={0.22} strokeWidth={2} />
        <Tooltip
          contentStyle={{
            background: '#031629',
            border: '1px solid rgba(0,212,255,0.35)',
            borderRadius: 8,
            color: '#e8f4fd',
            fontSize: 12,
          }}
        />
      </RadarChart>
    </ResponsiveContainer>
  );
}

export default function PriorityPage() {
  const [mounted, setMounted] = useState(false);
  const [items, setItems] = useState<PriorityItem[]>(PRIORITY_DATA);
  const [selectedId, setSelectedId] = useState<string>(PRIORITY_DATA[0].investigation_id);
  const [view, setView] = useState<'list' | 'detail'>('list');
  const [approvedIds, setApprovedIds] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<{ title: string; detail: string; tone: 'cyan' | 'emerald' | 'amber' } | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const selected = items.find((item) => item.investigation_id === selectedId) || items[0];

  const triggerToast = (title: string, detail: string, tone: 'cyan' | 'emerald' | 'amber') => {
    setToast({ title, detail, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.title === title ? null : prev));
    }, 4500);
  };

  const selectItem = (item: PriorityItem) => {
    setSelectedId(item.investigation_id);
    setView('detail');
  };

  const handleApprove = (item: PriorityItem) => {
    setApprovedIds((prev) => ({ ...prev, [item.investigation_id]: true }));
    triggerToast(
      `Field Investigation Approved · ${item.investigation_id}`,
      `Authorized ${item.assigned_team} for ${item.zone} (Segment ${item.segment_id}). Target recovery: ${(item.daily_loss_L / 1000).toLocaleString()} KL/day.`,
      'emerald'
    );
  };

  const handleAssignTeam = (item: PriorityItem, nextTeam?: string) => {
    const currentIndex = HMWSSB_CREWS.indexOf(item.assigned_team);
    const rotatedTeam = nextTeam ?? HMWSSB_CREWS[(currentIndex + 1) % HMWSSB_CREWS.length];
    setItems((prev) =>
      prev.map((row) =>
        row.investigation_id === item.investigation_id ? { ...row, assigned_team: rotatedTeam } : row
      )
    );
    triggerToast(
      `Squad Dispatched · ${item.investigation_id}`,
      `Assigned ${rotatedTeam} to ${item.zone} (${item.segment_id}). Telemetry packet pushed to HMWSSB mobile terminal.`,
      'amber'
    );
  };

  const handleExport = (item: PriorityItem) => {
    const payload = {
      utility: 'HMWSSB Hyderabad',
      tariff_inr_per_kl: TARIFF_PER_KL,
      approved: Boolean(approvedIds[item.investigation_id]),
      ...item,
    };
    if (typeof window !== 'undefined') {
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${item.investigation_id}_${item.zone_id}.json`;
      link.click();
      URL.revokeObjectURL(url);
    }
    triggerToast(
      `Work Order Packet Exported`,
      `Downloaded ${item.investigation_id}_${item.zone_id}.json with FAVAD & equity scoring metadata.`,
      'cyan'
    );
  };

  const totalTargetLossMLD = items.reduce((sum, item) => sum + item.daily_loss_L / 1_000_000, 0);
  const totalDailyRevRisk = items.reduce((sum, item) => sum + item.daily_revenue_loss, 0);

  return (
    <div className="p-6 min-h-screen" style={{ background: 'linear-gradient(135deg, #020b18, #031629)' }}>
      {/* Live Toast Feedback */}
      {toast && (
        <div
          className="fixed bottom-6 right-6 z-50 max-w-md glass-card p-4 shadow-2xl transition-all"
          style={{
            borderColor:
              toast.tone === 'emerald'
                ? 'rgba(0,255,136,0.5)'
                : toast.tone === 'amber'
                ? 'rgba(255,107,53,0.5)'
                : 'rgba(0,212,255,0.5)',
            boxShadow: '0 12px 36px rgba(0, 0, 0, 0.7)',
          }}
        >
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="w-5 h-5 flex-shrink-0 mt-0.5"
              style={{
                color: toast.tone === 'emerald' ? '#00ff88' : toast.tone === 'amber' ? '#ff6b35' : '#00d4ff',
              }}
            />
            <div className="flex-1">
              <div className="text-xs font-black text-white uppercase tracking-wider">{toast.title}</div>
              <div className="text-xs text-blue-200/90 mt-1 leading-relaxed">{toast.detail}</div>
            </div>
            <button
              onClick={() => setToast(null)}
              className="text-xs text-blue-400 hover:text-white font-bold px-1"
              aria-label="Dismiss notification"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between mb-6 pb-4 border-b border-cyan-500/15 gap-4">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-black text-white tracking-tight">HMWSSB Repair Prioritisation</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              EQUITY-WEIGHTED SCORING · ₹{TARIFF_PER_KL.toFixed(0)}/KL
            </span>
          </div>
          <p className="text-sm text-blue-400 mt-1">
            Top 6 Hyderabad DMAs ranked by 100-point SCADA equity engine · {totalTargetLossMLD.toFixed(2)} MLD prioritized loss (₹{totalDailyRevRisk.toLocaleString()}/day at risk)
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setView('list')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
              view === 'list' ? 'text-black' : 'text-blue-300 hover:text-white'
            }`}
            style={{
              background: view === 'list' ? 'linear-gradient(135deg,#00d4ff,#0080ff)' : 'rgba(0,128,255,0.1)',
              border: '1px solid rgba(0,128,255,0.25)',
            }}
          >
            <ClipboardList className="w-4 h-4" />
            <span>Work Order Queue</span>
          </button>
          <button
            onClick={() => setView('detail')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 ${
              view === 'detail' ? 'text-black' : 'text-blue-300 hover:text-white'
            }`}
            style={{
              background: view === 'detail' ? 'linear-gradient(135deg,#00d4ff,#0080ff)' : 'rgba(0,128,255,0.1)',
              border: '1px solid rgba(0,128,255,0.25)',
            }}
          >
            <Search className="w-4 h-4" />
            <span>DMA Investigation ({selected.zone_id})</span>
          </button>
        </div>
      </div>

      {/* Scoring Formula Banner */}
      <div className="glass-card p-4 mb-6">
        <div className="flex items-center gap-3.5 flex-wrap">
          <span className="text-xs font-black text-cyan-400 tracking-widest uppercase">PRIORITY SCORE =</span>
          {[
            { label: 'Volume Loss', weight: '25 pts', color: '#ff3366' },
            { label: '+ Infrastructure Risk', weight: '25 pts', color: '#ff6b35' },
            { label: '+ Community Vulnerability', weight: '20 pts', color: '#ffd700' },
            { label: '+ Anomaly Confidence', weight: '15 pts', color: '#00d4ff' },
            { label: '+ Urgency', weight: '15 pts', color: '#00ff88' },
          ].map((f) => (
            <div key={f.label} className="flex items-center gap-1.5">
              <span className="text-xs text-blue-300">{f.label}</span>
              <span
                className="text-[11px] font-bold font-mono px-2 py-0.5 rounded-full"
                style={{ background: `${f.color}20`, color: f.color, border: `1px solid ${f.color}35` }}
              >
                max {f.weight}
              </span>
            </div>
          ))}
          <span className="text-xs font-black text-cyan-400 ml-auto font-mono">= 100 PTS MAX</span>
        </div>
      </div>

      {view === 'list' && (
        <div className="space-y-3.5">
          {items.map((item) => {
            const pColor =
              item.priority === 'CRITICAL' ? '#ff3366' : item.priority === 'HIGH' ? '#ff6b35' : '#ffd700';
            const isApproved = Boolean(approvedIds[item.investigation_id]);

            return (
              <div
                key={item.investigation_id}
                className="glass-card p-5 cursor-pointer transition-all hover:border-cyan-400/50"
                style={{ borderColor: isApproved ? 'rgba(0,255,136,0.4)' : `${pColor}30` }}
                onClick={() => selectItem(item)}
              >
                <div className="flex flex-col md:flex-row md:items-start gap-5">
                  {/* Rank */}
                  <div
                    className="flex-shrink-0 w-14 h-14 rounded-full flex items-center justify-center font-black text-xl font-mono"
                    style={{
                      background: `${pColor}15`,
                      border: `2px solid ${pColor}60`,
                      color: pColor,
                      boxShadow: `0 0 15px ${pColor}30`,
                    }}
                  >
                    #{item.rank}
                  </div>

                  {/* Main info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap mb-2">
                      <span className="font-black text-blue-100 text-base">{item.zone}</span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-blue-950/70 text-cyan-300 border border-cyan-500/20">
                        {item.zone_id} · {item.segment_id}
                      </span>
                      <span
                        className={
                          item.priority === 'CRITICAL'
                            ? 'badge-critical'
                            : item.priority === 'HIGH'
                            ? 'badge-high'
                            : 'badge-medium'
                        }
                      >
                        {item.priority}
                      </span>
                      {isApproved && (
                        <span className="badge-low flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> APPROVED
                        </span>
                      )}
                      <span className="text-xs text-blue-400 font-mono">{item.investigation_id}</span>
                      <span className="md:ml-auto text-xs text-blue-400 font-mono">{item.created_at}</span>
                    </div>

                    <p className="text-sm text-blue-200 mb-3 flex items-center gap-2">
                      <Wrench className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                      <span>{item.recommended_action}</span>
                    </p>

                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                      {[
                        { label: 'DMA NRW', value: `${item.avg_loss_pct}%`, color: pColor },
                        {
                          label: 'Targeted Loss',
                          value: `${(item.daily_loss_L / 1000).toLocaleString()} KL`,
                          color: '#ff6b35',
                        },
                        {
                          label: 'Revenue Risk',
                          value: `₹${item.daily_revenue_loss.toLocaleString()}/d`,
                          color: '#ff6b35',
                        },
                        {
                          label: 'Repair CapEx',
                          value: `₹${(item.repair_cost / 1000).toFixed(0)}K`,
                          color: '#ffd700',
                        },
                        {
                          label: 'Payback',
                          value: `${item.payback_days.toFixed(1)} days`,
                          color: '#00ff88',
                        },
                        { label: 'Loss Type', value: item.loss_type, color: '#00d4ff' },
                        { label: 'Assigned Crew', value: item.assigned_team, color: '#8bb8d4' },
                      ].map((stat) => (
                        <div
                          key={stat.label}
                          className="px-2.5 py-2 rounded-lg bg-blue-950/35 border border-blue-900/40"
                        >
                          <div className="text-xs font-bold font-mono truncate" style={{ color: stat.color }}>
                            {stat.value}
                          </div>
                          <div className="text-[10px] text-blue-400 mt-0.5">{stat.label}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Score ring */}
                  <div className="flex-shrink-0 relative w-20 h-20 self-center md:self-start">
                    <svg width="80" height="80">
                      <circle cx="40" cy="40" r="34" fill="none" stroke={`${pColor}20`} strokeWidth="6" />
                      <circle
                        cx="40"
                        cy="40"
                        r="34"
                        fill="none"
                        stroke={pColor}
                        strokeWidth="6"
                        strokeDasharray={`${(2 * Math.PI * 34 * item.total_score) / 100} ${2 * Math.PI * 34}`}
                        strokeDashoffset={0}
                        transform="rotate(-90 40 40)"
                        style={{ filter: `drop-shadow(0 0 6px ${pColor})` }}
                      />
                      <text x="40" y="38" textAnchor="middle" fill={pColor} fontSize="14" fontWeight="800">
                        {item.total_score.toFixed(1)}
                      </text>
                      <text x="40" y="52" textAnchor="middle" fill="#8bb8d4" fontSize="8">
                        / 100
                      </text>
                    </svg>
                  </div>
                </div>

                {/* Score breakdown bar */}
                <div className="flex h-2 rounded-full overflow-hidden mt-4 gap-0.5 bg-blue-950/60">
                  {(Object.entries(item.scores) as [keyof PriorityScores, number][]).map(([key, val], i) => {
                    const colors = ['#ff3366', '#ff6b35', '#ffd700', '#00d4ff', '#00ff88'];
                    return (
                      <div
                        key={key}
                        className="rounded-full"
                        style={{ flex: val, background: colors[i], opacity: 0.85 }}
                        title={`${SCORE_LABELS[key]}: ${val}`}
                      />
                    );
                  })}
                </div>
                <div className="flex justify-between text-[10px] text-blue-400/90 mt-1.5 font-mono">
                  {(Object.keys(item.scores) as (keyof PriorityScores)[]).map((k) => (
                    <span key={k}>
                      {SCORE_LABELS[k].split(' ')[0]}: {item.scores[k]}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {view === 'detail' && selected && (
        <div className="grid grid-cols-12 gap-5">
          {/* Back button + header */}
          <div className="col-span-12 flex items-center gap-4 flex-wrap">
            <button
              onClick={() => setView('list')}
              className="text-sm text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Work Orders</span>
            </button>
            <h2 className="text-xl font-black text-white">
              {selected.zone} · <span className="font-mono text-cyan-300">{selected.investigation_id}</span>
            </h2>
            <span
              className={
                selected.priority === 'CRITICAL'
                  ? 'badge-critical'
                  : selected.priority === 'HIGH'
                  ? 'badge-high'
                  : 'badge-medium'
              }
            >
              {selected.priority}
            </span>
            <span className="text-xs font-mono text-blue-300 flex items-center gap-1 ml-auto">
              <MapPin className="w-3.5 h-3.5 text-cyan-400" />
              {selected.lat.toFixed(4)}° N, {selected.lng.toFixed(4)}° E · Segment {selected.segment_id}
            </span>
          </div>

          {/* Score breakdown radar */}
          <div className="col-span-12 lg:col-span-5 glass-card p-5">
            <h3 className="font-bold text-blue-100 mb-1">Equity-Weighted Score Radar</h3>
            <p className="text-xs text-blue-400 mb-3">
              HMWSSB 100-point SCADA priority decomposition (Vuln Index: {selected.vulnerability_index.toFixed(2)})
            </p>
            {mounted ? <ScoreRadar scores={selected.scores} /> : <div className="h-[210px]" />}
            <div className="mt-3 space-y-2.5">
              {(Object.entries(selected.scores) as [keyof PriorityScores, number][]).map(([key, val], i) => {
                const colors = ['#ff3366', '#ff6b35', '#ffd700', '#00d4ff', '#00ff88'];
                const maxes = [25, 25, 20, 15, 15];
                return (
                  <div key={key} className="flex items-center gap-3">
                    <span className="text-xs text-blue-300 w-36">{SCORE_LABELS[key]}</span>
                    <div className="flex-1 progress-bar h-2">
                      <div
                        className="progress-fill h-2"
                        style={{ width: `${(val / maxes[i]) * 100}%`, background: colors[i] }}
                      />
                    </div>
                    <span className="text-xs font-bold font-mono w-12 text-right" style={{ color: colors[i] }}>
                      {val}/{maxes[i]}
                    </span>
                  </div>
                );
              })}
              <div className="border-t pt-2.5" style={{ borderColor: 'rgba(0,212,255,0.12)' }}>
                <div className="flex justify-between font-black items-center">
                  <span className="text-cyan-400 text-sm tracking-wider">TOTAL COMPOSITE SCORE</span>
                  <span className="text-white text-lg font-mono">{selected.total_score.toFixed(1)} / 100</span>
                </div>
              </div>
            </div>
          </div>

          {/* Zone details */}
          <div className="col-span-12 lg:col-span-7 space-y-4">
            {/* Recommended Action */}
            <div
              className="glass-card p-5"
              style={{
                border: `1px solid ${
                  selected.priority === 'CRITICAL' ? 'rgba(255,51,102,0.4)' : 'rgba(255,107,53,0.4)'
                }`,
              }}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-cyan-400 tracking-widest flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5" /> RECOMMENDED HMWSSB ACTION
                </span>
                {approvedIds[selected.investigation_id] && (
                  <span className="badge-low">DISPATCH AUTHORIZED</span>
                )}
              </div>
              <p className="text-blue-100 font-semibold text-sm">{selected.recommended_action}</p>
              <div className="flex flex-wrap items-center gap-4 mt-3 text-xs">
                <span className="text-blue-400 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-cyan-400" />
                  Assigned: <span className="text-white font-semibold">{selected.assigned_team}</span>
                </span>
                <span className="text-blue-400">
                  Loss Mode: <span className="text-cyan-300 font-semibold">{selected.loss_type}</span>
                </span>
                <span className="text-blue-400">
                  AI Confidence:{' '}
                  <span className="text-emerald-400 font-mono font-bold">
                    {(selected.loss_confidence * 100).toFixed(0)}%
                  </span>
                </span>
              </div>
            </div>

            {/* Financial impact */}
            <div className="glass-card p-5">
              <h3 className="font-bold text-blue-100 mb-3">Financial Recovery & Payback Valuation</h3>
              <div className="grid grid-cols-2 gap-4">
                {[
                  {
                    label: 'Daily Revenue Loss',
                    value: `₹${selected.daily_revenue_loss.toLocaleString()}`,
                    color: '#ff3366',
                    sub: `at ₹${TARIFF_PER_KL.toFixed(1)}/KL HMWSSB tariff`,
                  },
                  {
                    label: 'Annual Revenue Loss',
                    value: `₹${(selected.annual_revenue_loss / 100000).toFixed(1)}L`,
                    color: '#ff6b35',
                    sub: `₹${(selected.annual_revenue_loss / 10000000).toFixed(2)} Cr/yr unrecovered`,
                  },
                  {
                    label: 'Est. Repair CapEx',
                    value: `₹${(selected.repair_cost / 1000).toFixed(0)}K`,
                    color: '#ffd700',
                    sub: 'Excavation, clamp & SCADA seal',
                  },
                  {
                    label: 'CapEx Payback Period',
                    value: `${selected.payback_days.toFixed(1)} days`,
                    color: '#00ff88',
                    sub: 'Fastest municipal ROI',
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="p-3.5 rounded-xl"
                    style={{ background: `${item.color}0a`, border: `1px solid ${item.color}25` }}
                  >
                    <div className="text-xl font-black font-mono" style={{ color: item.color }}>
                      {item.value}
                    </div>
                    <div className="text-xs font-semibold text-blue-100 mt-0.5">{item.label}</div>
                    <div className="text-[11px] text-blue-400 mt-0.5">{item.sub}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Infrastructure details */}
            <div className="glass-card p-5">
              <h3 className="font-bold text-blue-100 mb-3">DMA Asset & Vulnerability Telemetry</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  {
                    label: 'Connections Served',
                    value: selected.households.toLocaleString(),
                    color: '#00d4ff',
                  },
                  {
                    label: 'DMA Avg NRW',
                    value: `${selected.avg_loss_pct}%`,
                    color: selected.avg_loss_pct > 35 ? '#ff3366' : '#ff6b35',
                  },
                  {
                    label: 'Targeted Leak Flow',
                    value: `${(selected.daily_loss_L / 1000).toLocaleString()} KL/d`,
                    color: '#ff6b35',
                  },
                  {
                    label: 'Trunk Pipe Age',
                    value: `${selected.pipe_age} yrs`,
                    color: selected.pipe_age > 45 ? '#ff3366' : selected.pipe_age > 25 ? '#ff6b35' : '#00ff88',
                  },
                  {
                    label: 'Pipe Material',
                    value: selected.pipe_material,
                    color: selected.pipe_material.includes('Asbestos') ? '#ff3366' : '#8bb8d4',
                  },
                  {
                    label: 'Equity Vulnerability',
                    value: `${selected.vulnerability_level} (${selected.vulnerability_index.toFixed(2)})`,
                    color:
                      selected.vulnerability_level === 'High'
                        ? '#ff3366'
                        : selected.vulnerability_level === 'Medium'
                        ? '#ffd700'
                        : '#00ff88',
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="p-3 rounded-xl text-center"
                    style={{ background: 'rgba(0,128,255,0.07)', border: '1px solid rgba(0,128,255,0.18)' }}
                  >
                    <div className="text-sm font-black font-mono" style={{ color: item.color }}>
                      {item.value}
                    </div>
                    <div className="text-[11px] text-blue-400 mt-0.5">{item.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive Action buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => handleApprove(selected)}
                className="flex-1 py-3 px-4 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                style={
                  approvedIds[selected.investigation_id]
                    ? {
                        background: 'rgba(0,255,136,0.18)',
                        color: '#00ff88',
                        border: '1px solid rgba(0,255,136,0.45)',
                      }
                    : {
                        background: 'linear-gradient(135deg,#00d4ff,#0080ff)',
                        color: '#020b18',
                        boxShadow: '0 0 20px rgba(0,212,255,0.3)',
                      }
                }
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {approvedIds[selected.investigation_id]
                    ? 'Investigation Approved & Queued'
                    : 'Approve Field Investigation'}
                </span>
              </button>

              <button
                onClick={() => handleAssignTeam(selected)}
                className="flex-1 py-3 px-4 rounded-xl font-bold text-sm text-orange-300 hover:bg-orange-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                style={{ background: 'rgba(255,107,53,0.12)', border: '1px solid rgba(255,107,53,0.4)' }}
              >
                <AlertTriangle className="w-4 h-4" />
                <span>Rotate / Reassign Squad</span>
              </button>

              <button
                onClick={() => handleExport(selected)}
                className="px-5 py-3 rounded-xl font-bold text-sm text-blue-200 hover:bg-blue-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                style={{ background: 'rgba(0,128,255,0.12)', border: '1px solid rgba(0,128,255,0.35)' }}
              >
                <Download className="w-4 h-4" />
                <span>Export JSON</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
