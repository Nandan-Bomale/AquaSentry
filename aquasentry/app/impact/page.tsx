'use client';

import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, Award, Clock, Droplets, IndianRupee, Scale, ShieldCheck, Users } from 'lucide-react';

interface MonthlyMetric {
  month: string;
  nrw_pct: number;
  water_recovered_ML: number;
  revenue_saved_lakh: number;
  interventions: number;
  mean_response_hours: number;
}

const MONTHLY: MonthlyMetric[] = [
  { month: 'Jun 25', nrw_pct: 39.0, water_recovered_ML: 12.4, revenue_saved_lakh: 18.6, interventions: 6, mean_response_hours: 44.0 },
  { month: 'Jul 25', nrw_pct: 38.2, water_recovered_ML: 17.8, revenue_saved_lakh: 26.7, interventions: 8, mean_response_hours: 37.8 },
  { month: 'Aug 25', nrw_pct: 37.4, water_recovered_ML: 22.6, revenue_saved_lakh: 33.9, interventions: 10, mean_response_hours: 31.4 },
  { month: 'Sep 25', nrw_pct: 36.5, water_recovered_ML: 27.4, revenue_saved_lakh: 41.1, interventions: 12, mean_response_hours: 25.2 },
  { month: 'Oct 25', nrw_pct: 35.7, water_recovered_ML: 32.1, revenue_saved_lakh: 48.2, interventions: 13, mean_response_hours: 20.1 },
  { month: 'Nov 25', nrw_pct: 35.0, water_recovered_ML: 36.2, revenue_saved_lakh: 54.3, interventions: 15, mean_response_hours: 16.2 },
];

const ZONE_RECOVERY = [
  { zone: 'Charminar (Old City)', zone_id: 'Z-001', recovered: 38.4, potential: 54.0, color: '#ff3366' },
  { zone: 'Asifnagar & Tolichowki', zone_id: 'Z-002', recovered: 31.2, potential: 46.5, color: '#ff6b35' },
  { zone: 'Kukatpally & Moosapet', zone_id: 'Z-004', recovered: 27.5, potential: 41.0, color: '#ffd700' },
  { zone: 'Secunderabad & Marredpally', zone_id: 'Z-003', recovered: 21.8, potential: 34.0, color: '#00d4ff' },
  { zone: 'L.B. Nagar & Sahebnagar', zone_id: 'Z-007', recovered: 18.2, potential: 29.0, color: '#00ff88' },
  { zone: 'Khairatabad & Banjara Hills', zone_id: 'Z-005', recovered: 11.4, potential: 19.5, color: '#8bb8d4' },
];

const INTERVENTION_TYPES = [
  { type: 'Trunk Main Rehab (CI/AC)', count: 16, water_recovered_ML: 68.2, avg_days: 3.8, color: '#ff3366' },
  { type: 'Smart AMI / CAN Audit', count: 24, water_recovered_ML: 39.4, avg_days: 1.4, color: '#ffd700' },
  { type: 'PRV & Ring Main Tuning', count: 14, water_recovered_ML: 25.6, avg_days: 0.6, color: '#00d4ff' },
  { type: 'Unauthorized Tap Sealing', count: 10, water_recovered_ML: 15.3, avg_days: 2.5, color: '#ff6b35' },
];

export default function ImpactPage() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const totalRecoveredML = MONTHLY.reduce((sum, m) => sum + m.water_recovered_ML, 0);
  const totalSavedLakh = MONTHLY.reduce((sum, m) => sum + m.revenue_saved_lakh, 0);
  const totalInterventions = MONTHLY.reduce((sum, m) => sum + m.interventions, 0);

  return (
    <div className="p-6 min-h-screen" style={{ background: 'linear-gradient(135deg, #020b18, #031629)' }}>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 pb-4 border-b border-cyan-500/15 gap-3">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-black text-white tracking-tight">HMWSSB Pilot Impact Analytics</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              6-MONTH VERIFIED OUTCOME · JUN–NOV 2025
            </span>
          </div>
          <p className="text-sm text-blue-400 mt-1">
            Tracking verified water recovery, ₹15/KL tariff + lift OPEX savings, and community equity across Hyderabad priority circles
          </p>
        </div>
      </div>

      {/* Top KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4 mb-6">
        {[
          { label: 'Water Recovered', value: totalRecoveredML.toFixed(1), unit: 'ML', color: '#00ff88', sub: 'Verified metered gain' },
          { label: 'Total OPEX & Tariff Saved', value: `₹${(totalSavedLakh / 100).toFixed(2)}`, unit: 'Cr', color: '#00d4ff', sub: `₹${totalSavedLakh.toFixed(1)}L realized` },
          { label: 'Field Interventions', value: `${totalInterventions}`, unit: '', color: '#ffd700', sub: 'Closed work orders' },
          { label: 'NRW Reduction', value: '4.0', unit: 'pts', color: '#ff3366', sub: '39.0% → 35.0%' },
          { label: 'Avg Response Time', value: '16.2', unit: 'hrs', color: '#ff6b35', sub: 'Down from 44.0 hrs' },
          { label: 'Vulnerable Circles', value: '3', unit: '', color: '#00d4ff', sub: 'Charminar · Asifnagar · Kukatpally' },
        ].map((m) => (
          <div key={m.label} className="glass-card p-4 text-center">
            <div className="text-xl font-black font-mono" style={{ color: m.color }}>
              {m.value}
              {m.unit && (
                <span className="text-xs font-semibold ml-1" style={{ color: `${m.color}aa` }}>
                  {m.unit}
                </span>
              )}
            </div>
            <div className="text-xs font-semibold text-blue-100 mt-1">{m.label}</div>
            <div className="text-[11px] text-blue-400 mt-0.5 truncate" title={m.sub}>
              {m.sub}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-12 gap-5">
        {/* NRW Trend */}
        <div className="col-span-12 lg:col-span-8 glass-card p-5">
          <div className="flex items-center justify-between mb-1">
            <h2 className="font-bold text-blue-100 flex items-center gap-2">
              <Droplets className="w-4 h-4 text-cyan-400" />
              <span>HMWSSB Priority Circles NRW Reduction Trajectory</span>
            </h2>
            <span className="text-xs font-mono text-emerald-400 font-bold">39.0% → 35.0% (-4.0 pts)</span>
          </div>
          <p className="text-xs text-blue-400 mb-4">
            Monthly circle NRW % vs verified water recovered (ML) · 6-month SCADA pilot
          </p>
          {mounted && (
            <ResponsiveContainer width="100%" height={260}>
              <ComposedChart data={MONTHLY} margin={{ top: 5, right: 15, bottom: 0, left: -10 }}>
                <defs>
                  <linearGradient id="gNRW" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ff3366" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#ff3366" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,212,255,0.08)" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#8bb8d4', fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis
                  yAxisId="left"
                  tick={{ fill: '#8bb8d4', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  unit="%"
                  domain={[32, 41]}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fill: '#8bb8d4', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  unit=" ML"
                />
                <Tooltip
                  contentStyle={{
                    background: '#031629',
                    border: '1px solid rgba(0,212,255,0.35)',
                    borderRadius: 8,
                    color: '#e8f4fd',
                    fontSize: 12,
                  }}
                />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="nrw_pct"
                  stroke="#ff3366"
                  fill="url(#gNRW)"
                  strokeWidth={2.5}
                  name="Priority Circle NRW %"
                />
                <Bar
                  yAxisId="right"
                  dataKey="water_recovered_ML"
                  fill="#00ff88"
                  fillOpacity={0.78}
                  name="Verified Water Recovered (ML)"
                  radius={[4, 4, 0, 0]}
                />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Response Time */}
        <div className="col-span-12 lg:col-span-4 glass-card p-5">
          <h2 className="font-bold text-blue-100 mb-1 flex items-center gap-2">
            <Clock className="w-4 h-4 text-cyan-400" />
            <span>Dispatch Response Time</span>
          </h2>
          <p className="text-xs text-blue-400 mb-4">Mean hours from SCADA alert to ground squad inspection</p>
          {mounted && (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={MONTHLY} margin={{ top: 5, right: 5, bottom: 0, left: -15 }}>
                <defs>
                  <linearGradient id="gResp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00d4ff" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#00d4ff" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,212,255,0.08)" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#8bb8d4', fontSize: 10 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: '#8bb8d4', fontSize: 10 }} tickLine={false} axisLine={false} unit=" hr" domain={[0, 50]} />
                <Tooltip
                  contentStyle={{
                    background: '#031629',
                    border: '1px solid rgba(0,212,255,0.35)',
                    borderRadius: 8,
                    color: '#e8f4fd',
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="mean_response_hours"
                  stroke="#00d4ff"
                  fill="url(#gResp)"
                  strokeWidth={2.5}
                  name="Mean Response (hrs)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
          <div
            className="mt-3 p-3 rounded-xl text-center"
            style={{ background: 'rgba(0,255,136,0.08)', border: '1px solid rgba(0,255,136,0.22)' }}
          >
            <div className="text-xl font-black font-mono text-emerald-400">44.0 hrs → 16.2 hrs</div>
            <div className="text-xs text-blue-300 mt-1">63.2% faster dispatch across Hyderabad circles</div>
          </div>
        </div>

        {/* Zone Recovery */}
        <div className="col-span-12 lg:col-span-6 glass-card p-5">
          <h2 className="font-bold text-blue-100 mb-1 flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            <span>Verified Water Recovery by Hyderabad Zone</span>
          </h2>
          <p className="text-xs text-blue-400 mb-4">
            148.5 ML recovered vs Phase-1 pilot target across top 6 DMAs
          </p>
          <div className="space-y-3.5">
            {ZONE_RECOVERY.map((item) => {
              const pct = (item.recovered / item.potential) * 100;
              return (
                <div key={item.zone}>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="font-semibold text-blue-100">
                      <span className="font-mono text-cyan-400 mr-1.5">{item.zone_id}</span>
                      {item.zone}
                    </span>
                    <span className="font-mono">
                      <span className="font-bold" style={{ color: item.color }}>
                        {item.recovered.toFixed(1)} ML
                      </span>
                      <span className="text-blue-400"> / {item.potential.toFixed(1)} ML target</span>
                    </span>
                  </div>
                  <div
                    className="relative h-4 rounded-full overflow-hidden"
                    style={{ background: 'rgba(0,128,255,0.08)', border: '1px solid rgba(0,128,255,0.18)' }}
                  >
                    <div className="absolute inset-0 rounded-full" style={{ background: `${item.color}18` }} />
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        background: `linear-gradient(90deg, ${item.color}80, ${item.color})`,
                        boxShadow: `0 0 8px ${item.color}60`,
                      }}
                    />
                    <div
                      className="absolute right-2.5 top-0 bottom-0 flex items-center text-[11px] font-bold font-mono"
                      style={{ color: item.color }}
                    >
                      {pct.toFixed(0)}%
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Intervention Types */}
        <div className="col-span-12 lg:col-span-6 glass-card p-5">
          <h2 className="font-bold text-blue-100 mb-1 flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-cyan-400" />
            <span>Intervention Breakdown & Savings</span>
          </h2>
          <p className="text-xs text-blue-400 mb-4">64 verified interventions · 148.5 ML · ₹222.8L (₹2.23 Cr) saved</p>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Intervention Type</th>
                  <th>Count</th>
                  <th>Recovered</th>
                  <th>Avg Cycle</th>
                </tr>
              </thead>
              <tbody>
                {INTERVENTION_TYPES.map((item) => (
                  <tr key={item.type}>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: item.color }} />
                        <span className="font-semibold text-blue-100">{item.type}</span>
                      </div>
                    </td>
                    <td>
                      <span className="font-bold font-mono" style={{ color: item.color }}>
                        {item.count}
                      </span>
                    </td>
                    <td>
                      <span className="font-bold font-mono text-emerald-400">{item.water_recovered_ML} ML</span>
                    </td>
                    <td>
                      <span className="text-blue-200 font-mono">{item.avg_days} days</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Revenue savings chart */}
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs text-blue-400 mb-2">
              <span>Monthly Savings Realized (₹ Lakhs)</span>
              <span className="font-mono text-cyan-300 font-bold">Total: ₹222.8L (₹2.23 Cr)</span>
            </div>
            {mounted && (
              <ResponsiveContainer width="100%" height={125}>
                <BarChart data={MONTHLY} barSize={24}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,212,255,0.08)" vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: '#8bb8d4', fontSize: 10 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fill: '#8bb8d4', fontSize: 10 }} tickLine={false} axisLine={false} unit="L" />
                  <Tooltip
                    contentStyle={{
                      background: '#031629',
                      border: '1px solid rgba(0,212,255,0.35)',
                      borderRadius: 8,
                      color: '#e8f4fd',
                      fontSize: 11,
                    }}
                    formatter={(val) => `₹${val ?? 0}L`}
                  />
                  <Bar
                    dataKey="revenue_saved_lakh"
                    name="Savings (₹L)"
                    fill="#00d4ff"
                    fillOpacity={0.85}
                    radius={[4, 4, 0, 0]}
                    style={{ filter: 'drop-shadow(0 0 6px rgba(0,212,255,0.35))' }}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Social / Equity impact */}
        <div className="col-span-12 glass-card p-5">
          <h2 className="font-bold text-blue-100 mb-4 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Hyderabad Community & Water Equity Impact</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                title: 'Vulnerable Zones Prioritised',
                value: '3 of 3',
                desc: 'Charminar, Asifnagar & Kukatpally — highest equity-vulnerability DMAs placed in top 3 dispatch queue',
                color: '#ff6b35',
                icon: Award,
              },
              {
                title: 'Silent Night-Leak Wards Covered',
                value: '5 circles',
                desc: 'SCADA acoustic & MNF telemetry exposed hidden trunk breaks in wards with low citizen complaint volume',
                color: '#ffd700',
                icon: Activity,
              },
              {
                title: 'Connections Served Fairer',
                value: '537,000',
                desc: 'Households across Charminar (168k), Asifnagar (154k) & Kukatpally (215k) now receive equal pressure equity',
                color: '#00d4ff',
                icon: Users,
              },
              {
                title: 'Response Time Equity',
                value: '+63%',
                desc: 'Old City & Western corridor dispatch latency dropped from 44.0 hrs to 16.2 hrs vs complaint-led routing',
                color: '#00ff88',
                icon: Scale,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-4 rounded-xl"
                  style={{ background: `${item.color}0a`, border: `1px solid ${item.color}25` }}
                >
                  <Icon className="w-6 h-6 mb-2.5" style={{ color: item.color }} />
                  <div className="text-lg font-black font-mono" style={{ color: item.color }}>
                    {item.value}
                  </div>
                  <div className="text-xs font-semibold text-blue-100 mt-1 mb-2">{item.title}</div>
                  <div className="text-xs text-blue-300/80 leading-relaxed">{item.desc}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
