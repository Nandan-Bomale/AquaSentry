'use client';

import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, CheckCircle2, Clock, Database, Gauge, Radio, ShieldAlert } from 'lucide-react';

interface ZoneMeterRow {
  zone: string;
  shortName: string;
  zone_id: string;
  total: number;
  active: number;
  faulty: number;
  delayed: number;
  no_read: number;
  completeness: number;
  avg_lag: number;
}

const METER_DATA: ZoneMeterRow[] = [
  {
    zone: 'Charminar (Old City)',
    shortName: 'Charminar',
    zone_id: 'Z-001',
    total: 168000,
    active: 81480,
    faulty: 34200,
    delayed: 26820,
    no_read: 25500,
    completeness: 48.5,
    avg_lag: 46.8,
  },
  {
    zone: 'Asifnagar & Tolichowki',
    shortName: 'Asifnagar',
    zone_id: 'Z-002',
    total: 154000,
    active: 80080,
    faulty: 29400,
    delayed: 23520,
    no_read: 21000,
    completeness: 52.0,
    avg_lag: 39.4,
  },
  {
    zone: 'Kukatpally & Moosapet',
    shortName: 'Kukatpally',
    zone_id: 'Z-004',
    total: 215000,
    active: 141900,
    faulty: 28600,
    delayed: 26500,
    no_read: 18000,
    completeness: 66.0,
    avg_lag: 22.6,
  },
  {
    zone: 'Secunderabad & Marredpally',
    shortName: 'Secunderabad',
    zone_id: 'Z-003',
    total: 182000,
    active: 128310,
    faulty: 21290,
    delayed: 19400,
    no_read: 13000,
    completeness: 70.5,
    avg_lag: 16.5,
  },
  {
    zone: 'L.B. Nagar & Sahebnagar',
    shortName: 'L.B. Nagar',
    zone_id: 'Z-007',
    total: 196000,
    active: 126420,
    faulty: 26800,
    delayed: 24780,
    no_read: 18000,
    completeness: 64.5,
    avg_lag: 26.2,
  },
  {
    zone: 'Khairatabad & Banjara Hills',
    shortName: 'Khairatabad',
    zone_id: 'Z-005',
    total: 145000,
    active: 113100,
    faulty: 12400,
    delayed: 12500,
    no_read: 7000,
    completeness: 78.0,
    avg_lag: 11.4,
  },
  {
    zone: 'Malkajgiri & Uppal',
    shortName: 'Malkajgiri',
    zone_id: 'Z-008',
    total: 175000,
    active: 130900,
    faulty: 16500,
    delayed: 17600,
    no_read: 10000,
    completeness: 74.8,
    avg_lag: 14.8,
  },
  {
    zone: 'Serilingampally (HITEC City)',
    shortName: 'HITEC City',
    zone_id: 'Z-006',
    total: 205000,
    active: 182860,
    faulty: 7840,
    delayed: 9800,
    no_read: 4500,
    completeness: 89.2,
    avg_lag: 4.2,
  },
];

const TOTAL_METERS = METER_DATA.reduce((s, z) => s + z.total, 0); // 1,440,000 (14.4 Lakh)
const TOTAL_ACTIVE = METER_DATA.reduce((s, z) => s + z.active, 0); // 985,050 (68.4%)
const TOTAL_FAULTY = METER_DATA.reduce((s, z) => s + z.faulty, 0); // 177,030
const TOTAL_DELAYED = METER_DATA.reduce((s, z) => s + z.delayed, 0); // 160,920
const TOTAL_NO_READ = METER_DATA.reduce((s, z) => s + z.no_read, 0); // 117,000

const DATA_ISSUES = [
  {
    issue: 'Unmetered / Stopped CAN > 30d',
    count: 117000,
    zones_affected: 8,
    severity: 'HIGH',
    action: 'Priority AMI smart meter retrofit (Charminar & Asifnagar)',
  },
  {
    issue: 'Faulty / Tampered Mechanical Registers',
    count: 177030,
    zones_affected: 8,
    severity: 'HIGH',
    action: 'Transition from legacy 82% CAG unmetered baseline',
  },
  {
    issue: 'Delayed AMR Sync > 48hr',
    count: 160920,
    zones_affected: 8,
    severity: 'MEDIUM',
    action: 'Audit LoRaWAN / NB-IoT gateway backhaul',
  },
  {
    issue: 'Zero-Read Cluster (Active CANs)',
    count: 24850,
    zones_affected: 5,
    severity: 'HIGH',
    action: 'Dispatch Secunderabad & Old City CAN audit crews',
  },
  {
    issue: 'Implausible Night Flow Spike (>5×)',
    count: 6420,
    zones_affected: 4,
    severity: 'MEDIUM',
    action: 'Cross-correlate with bulk DMA flowmeter',
  },
  {
    issue: 'Billing vs SCADA Mismatch > 10%',
    count: 18940,
    zones_affected: 6,
    severity: 'LOW',
    action: 'HMWSSB billing ledger reconciliation',
  },
];

export default function DataQualityPage() {
  const [mounted, setMounted] = useState(false);
  const [selectedZone, setSelectedZone] = useState<ZoneMeterRow>(METER_DATA[0]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const pieData = [
    { name: 'Active Smart / Working', value: TOTAL_ACTIVE, color: '#00ff88' },
    { name: 'Faulty / Stopped', value: TOTAL_FAULTY, color: '#ff3366' },
    { name: 'Delayed Sync (>48h)', value: TOTAL_DELAYED, color: '#ffd700' },
    { name: 'Unmetered / No Read 30d', value: TOTAL_NO_READ, color: '#ff6b35' },
  ];

  const getCompletenessColor = (pct: number) =>
    pct >= 75 ? '#00ff88' : pct >= 60 ? '#ffd700' : '#ff3366';

  return (
    <div className="p-6 min-h-screen" style={{ background: 'linear-gradient(135deg, #020b18, #031629)' }}>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 pb-4 border-b border-cyan-500/15 gap-3">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-black text-white tracking-tight">
              HMWSSB Data Quality & CAN Meter Health
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 flex items-center gap-1.5">
              <Radio className="w-3 h-3" />
              14.4 LAKH CONNECTIONS · AMI TRANSITION
            </span>
          </div>
          <p className="text-sm text-blue-400 mt-1">
            Tracking 1,440,000 Hyderabad CAN connections transitioning from the CAG-documented 82% unmetered/faulty baseline to 68.4% active telemetry
          </p>
        </div>
      </div>

      {/* Top metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          {
            label: 'Total CAN Connections',
            value: TOTAL_METERS.toLocaleString(),
            color: '#00d4ff',
            sub: '14.40 Lakh across 8 HMWSSB zones',
            icon: Database,
          },
          {
            label: 'Active & Reporting',
            value: TOTAL_ACTIVE.toLocaleString(),
            color: '#00ff88',
            sub: `${((TOTAL_ACTIVE / TOTAL_METERS) * 100).toFixed(1)}% active (up from 18% CAG baseline)`,
            icon: CheckCircle2,
          },
          {
            label: 'Faulty / Stopped Meters',
            value: TOTAL_FAULTY.toLocaleString(),
            color: '#ff3366',
            sub: `${((TOTAL_FAULTY / TOTAL_METERS) * 100).toFixed(1)}% mechanical/CAN backlog`,
            icon: ShieldAlert,
          },
          {
            label: 'Delayed + No-Read Backlog',
            value: (TOTAL_DELAYED + TOTAL_NO_READ).toLocaleString(),
            color: '#ffd700',
            sub: `${TOTAL_DELAYED.toLocaleString()} delayed · ${TOTAL_NO_READ.toLocaleString()} 30d no-read`,
            icon: Clock,
          },
        ].map((m) => {
          const Icon = m.icon;
          return (
            <div key={m.label} className="glass-card p-4">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-semibold text-blue-300 uppercase tracking-wider">
                  {m.label}
                </span>
                <Icon className="w-4 h-4" style={{ color: m.color }} />
              </div>
              <div className="text-2xl font-black font-mono" style={{ color: m.color }}>
                {m.value}
              </div>
              <div className="text-[11px] text-blue-400 mt-1">{m.sub}</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-12 gap-5">
        {/* Meter status donut */}
        <div className="col-span-12 lg:col-span-4 glass-card p-5">
          <h2 className="font-bold text-blue-100 mb-1 flex items-center gap-2">
            <Gauge className="w-4 h-4 text-cyan-400" />
            <span>Citywide CAN Metering Split</span>
          </h2>
          <p className="text-xs text-blue-400 mb-3">All 8 HMWSSB circles (1,440,000 connections)</p>
          {mounted ? (
            <ResponsiveContainer width="100%" height={205}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={86}
                  dataKey="value"
                  paddingAngle={3}
                >
                  {pieData.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={entry.color}
                      stroke="transparent"
                      style={{ filter: `drop-shadow(0 0 5px ${entry.color}50)` }}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v) => Number(v ?? 0).toLocaleString()}
                  contentStyle={{
                    background: '#031629',
                    border: '1px solid rgba(0,212,255,0.35)',
                    borderRadius: 8,
                    color: '#e8f4fd',
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[205px]" />
          )}
          <div className="space-y-2 mt-2">
            {pieData.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: item.color }} />
                  <span className="text-blue-200">{item.name}</span>
                </div>
                <div className="text-right font-mono">
                  <span className="font-bold" style={{ color: item.color }}>
                    {item.value.toLocaleString()}
                  </span>
                  <span className="text-blue-400 ml-1.5">
                    ({((item.value / TOTAL_METERS) * 100).toFixed(1)}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Zone completeness bar chart */}
        <div className="col-span-12 lg:col-span-8 glass-card p-5">
          <div className="flex items-center justify-between mb-1">
            <h2 className="font-bold text-blue-100">Active Metering Coverage by Hyderabad Zone</h2>
            <span className="text-xs font-mono text-cyan-300">City Avg: 68.4% · Target: 95.0%</span>
          </div>
          <p className="text-xs text-blue-400 mb-4">
            % of CAN connections actively reporting valid reads (HITEC City 89.2% vs Charminar 48.5%)
          </p>
          {mounted ? (
            <ResponsiveContainer width="100%" height={275}>
              <BarChart data={METER_DATA} margin={{ top: 5, right: 10, bottom: 0, left: -10 }} barSize={34}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,212,255,0.08)" vertical={false} />
                <XAxis
                  dataKey="shortName"
                  tick={{ fill: '#8bb8d4', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fill: '#8bb8d4', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  unit="%"
                  domain={[0, 100]}
                />
                <Tooltip
                  contentStyle={{
                    background: '#031629',
                    border: '1px solid rgba(0,212,255,0.35)',
                    borderRadius: 8,
                    color: '#e8f4fd',
                    fontSize: 12,
                  }}
                  formatter={(v) => `${v ?? 0}% active`}
                />
                <Bar dataKey="completeness" name="Active Coverage %" radius={[6, 6, 0, 0]}>
                  {METER_DATA.map((entry, i) => {
                    const color = getCompletenessColor(entry.completeness);
                    return (
                      <Cell
                        key={i}
                        fill={color}
                        style={{ filter: `drop-shadow(0 0 5px ${color}60)` }}
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[275px]" />
          )}
        </div>

        {/* Zone meter table */}
        <div className="col-span-12 lg:col-span-8 glass-card p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
            <div>
              <h2 className="font-bold text-blue-100">Zone-level CAN & Smart Meter Breakdown</h2>
              <p className="text-xs text-blue-400">Select any Hyderabad zone row to inspect telemetry backlog</p>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-cyan-950/50 border border-cyan-500/30 text-xs font-mono text-cyan-300">
              Selected: {selectedZone.zone_id} · {selectedZone.shortName} ({selectedZone.completeness}%)
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Zone</th>
                  <th>CAN Total</th>
                  <th>Active</th>
                  <th>Faulty</th>
                  <th>Delayed / No-Read</th>
                  <th>Coverage</th>
                  <th>Avg Lag</th>
                </tr>
              </thead>
              <tbody>
                {METER_DATA.map((zone) => {
                  const color = getCompletenessColor(zone.completeness);
                  const isSelected = selectedZone.zone_id === zone.zone_id;
                  return (
                    <tr
                      key={zone.zone_id}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-cyan-950/45' : ''
                      }`}
                      onClick={() => setSelectedZone(zone)}
                    >
                      <td>
                        <div className="font-semibold text-blue-100">{zone.zone}</div>
                        <div className="text-[10px] font-mono text-cyan-400">{zone.zone_id}</div>
                      </td>
                      <td>
                        <span className="text-blue-200 font-mono">{zone.total.toLocaleString()}</span>
                      </td>
                      <td>
                        <span className="font-bold text-emerald-400 font-mono">
                          {zone.active.toLocaleString()}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`font-bold font-mono ${
                            zone.faulty > 25000 ? 'text-rose-400' : 'text-orange-400'
                          }`}
                        >
                          {zone.faulty.toLocaleString()}
                        </span>
                      </td>
                      <td>
                        <span className="text-amber-300 font-mono">
                          {(zone.delayed + zone.no_read).toLocaleString()}
                        </span>
                      </td>
                      <td className="min-w-[130px]">
                        <div className="flex items-center gap-2">
                          <div className="progress-bar flex-1 h-2">
                            <div
                              className="progress-fill h-2"
                              style={{ width: `${zone.completeness}%`, background: color }}
                            />
                          </div>
                          <span className="text-xs font-bold font-mono" style={{ color }}>
                            {zone.completeness.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                      <td>
                        <span
                          className={`font-mono text-xs ${
                            zone.avg_lag > 24
                              ? 'text-rose-400 font-bold'
                              : zone.avg_lag > 12
                              ? 'text-amber-300'
                              : 'text-emerald-300'
                          }`}
                        >
                          {zone.avg_lag}hr
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Data issues */}
        <div className="col-span-12 lg:col-span-4 glass-card p-5">
          <h2 className="font-bold text-blue-100 mb-4 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400" />
            <span>HMWSSB Data Quality Issues</span>
          </h2>
          <div className="space-y-3">
            {DATA_ISSUES.map((issue) => {
              const sc =
                issue.severity === 'HIGH'
                  ? '#ff3366'
                  : issue.severity === 'MEDIUM'
                  ? '#ffd700'
                  : '#00d4ff';
              return (
                <div
                  key={issue.issue}
                  className="p-3 rounded-xl transition-all"
                  style={{ background: `${sc}0a`, border: `1px solid ${sc}28` }}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-semibold" style={{ color: sc }}>
                      {issue.issue}
                    </span>
                    <span
                      className={
                        issue.severity === 'HIGH'
                          ? 'badge-critical'
                          : issue.severity === 'MEDIUM'
                          ? 'badge-medium'
                          : 'badge-low'
                      }
                    >
                      {issue.severity}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs mt-1">
                    <span className="text-blue-300">
                      Backlog:{' '}
                      <span className="font-bold font-mono text-blue-100">
                        {issue.count.toLocaleString()} CANs
                      </span>
                    </span>
                    <span className="text-blue-400 font-mono">{issue.zones_affected} zones</span>
                  </div>
                  <div className="text-[11px] text-blue-300/85 mt-1.5">→ {issue.action}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Avg Read Lag chart */}
        <div className="col-span-12 glass-card p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-1 gap-1">
            <h2 className="font-bold text-blue-100">Average Meter Telemetry Ingestion Lag by Zone</h2>
            <span className="text-xs font-mono text-cyan-400">AMI SLA Target: &lt; 6.0 hrs</span>
          </div>
          <p className="text-xs text-blue-400 mb-4">
            Hours from consumer read to HMWSSB SCADA & billing lake ingestion
          </p>
          {mounted ? (
            <ResponsiveContainer width="100%" height={210}>
              <BarChart data={METER_DATA} margin={{ top: 5, right: 16, bottom: 0, left: 10 }} barSize={16} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,212,255,0.08)" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: '#8bb8d4', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  unit=" hr"
                />
                <YAxis
                  type="category"
                  dataKey="shortName"
                  tick={{ fill: '#8bb8d4', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  width={95}
                />
                <Tooltip
                  contentStyle={{
                    background: '#031629',
                    border: '1px solid rgba(0,212,255,0.35)',
                    borderRadius: 8,
                    color: '#e8f4fd',
                    fontSize: 12,
                  }}
                  formatter={(v) => `${v ?? 0} hours`}
                />
                <Bar dataKey="avg_lag" name="Avg Read Lag" radius={[0, 4, 4, 0]}>
                  {METER_DATA.map((entry, i) => {
                    const color =
                      entry.avg_lag > 24 ? '#ff3366' : entry.avg_lag > 12 ? '#ffd700' : '#00ff88';
                    return (
                      <Cell
                        key={i}
                        fill={color}
                        style={{ filter: `drop-shadow(0 0 5px ${color}45)` }}
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[210px]" />
          )}
        </div>
      </div>
    </div>
  );
}
