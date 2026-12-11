'use client';

import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, Cpu, Droplets, Gauge, Radio, Sliders, Wrench, Zap } from 'lucide-react';

type ScenarioId = 'prv' | 'pipe_replacement' | 'acoustic_ami' | 'combined';

const BASE_LEAK_LPS_AT_2_6_BAR = 6018; // ~520 MLD physical mains leakage at 2.6 bar
const BASE_PRESSURE_BAR = 2.6;
const NIGHT_BASELINE_BAR = 3.6;
const FAVAD_N1_EXPONENT = 1.15;
const HMWSSB_TARIFF_INR_PER_KL = 15.0;
const KRISHNA_GODAVARI_KWH_PER_ML = 1250; // 110-186 km lift from 120-220m contour to 500m plateau
const INDIA_GRID_CO2_KG_PER_KWH = 0.82;

export default function SimulationPage() {
  const [mounted, setMounted] = useState(false);
  const [activeScenario, setActiveScenario] = useState<ScenarioId>('combined');
  const [prvTargetBar, setPrvTargetBar] = useState<number>(2.2);
  const [replacedKm, setReplacedKm] = useState<number>(42.0);
  const [amiCoveragePct, setAmiCoveragePct] = useState<number>(68);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Generate 24-hour Hyderabad Water Ring Main diurnal hydraulic curve
  const hours = Array.from({ length: 24 }, (_, i) => i);

  const simulationData = hours.map((hour) => {
    const isNight = hour >= 1 && hour <= 5;
    const isPeak = (hour >= 6 && hour <= 9) || (hour >= 18 && hour <= 21);

    // Baseline pressure (bar): rises to 3.6 bar at night due to intermittent pumping & 620m elevation ridges
    const baselinePressure = isNight ? NIGHT_BASELINE_BAR : isPeak ? 2.1 : BASE_PRESSURE_BAR;

    // FAVAD baseline leakage flow rate (L/s): ~6,018 L/s (520 MLD) at 2.6 bar
    const baselineLeakLps =
      BASE_LEAK_LPS_AT_2_6_BAR * Math.pow(baselinePressure / BASE_PRESSURE_BAR, FAVAD_N1_EXPONENT);

    let simulatedPressure = baselinePressure;
    let simulatedLeakLps = baselineLeakLps;

    if (activeScenario === 'prv' || activeScenario === 'combined') {
      if (isNight) {
        simulatedPressure = prvTargetBar;
        simulatedLeakLps =
          baselineLeakLps * Math.pow(prvTargetBar / baselinePressure, FAVAD_N1_EXPONENT);
      }
    }

    if (activeScenario === 'pipe_replacement' || activeScenario === 'combined') {
      // Replacing aged Manjeera/Gandipet Cast Iron & Asbestos segments (P-101, P-102, P-103) across 240 km priority ring
      const reductionFactor = 1 - (replacedKm / 180) * 0.42;
      simulatedLeakLps *= Math.max(0.5, reductionFactor);
    }

    if (activeScenario === 'acoustic_ami' || activeScenario === 'combined') {
      // Acoustic AMI rollout cuts burst run-time & MTTD across Water Ring Main DMAs
      simulatedLeakLps *= 1 - (amiCoveragePct / 100) * 0.22;
    }

    return {
      hour: `${hour.toString().padStart(2, '0')}:00`,
      baselinePressure: parseFloat(baselinePressure.toFixed(2)),
      simulatedPressure: parseFloat(simulatedPressure.toFixed(2)),
      baselineLeakLps: Math.round(baselineLeakLps),
      simulatedLeakLps: Math.round(simulatedLeakLps),
      waterSavedLps: Math.round(Math.max(0, baselineLeakLps - simulatedLeakLps)),
    };
  });

  // Aggregate 24-hr metrics
  const totalBaselineLeakL = simulationData.reduce((acc, curr) => acc + curr.baselineLeakLps * 3600, 0);
  const totalSimulatedLeakL = simulationData.reduce((acc, curr) => acc + curr.simulatedLeakLps * 3600, 0);
  const baselineDailyMLD = totalBaselineLeakL / 1_000_000;
  const simulatedDailyMLD = totalSimulatedLeakL / 1_000_000;
  const dailyWaterSavedML = (totalBaselineLeakL - totalSimulatedLeakL) / 1_000_000;
  const annualWaterSavedML = dailyWaterSavedML * 365;

  // Financial & Environmental benefits (HMWSSB ₹15.0/KL tariff & 1,250 kWh/ML high-lift pumping)
  const annualFinancialSavingsInr = annualWaterSavedML * 1000 * HMWSSB_TARIFF_INR_PER_KL;
  const annualFinancialSavingsCr = annualFinancialSavingsInr / 10_000_000;
  const annualEnergySavedMWh = (annualWaterSavedML * KRISHNA_GODAVARI_KWH_PER_ML) / 1000;
  const co2OffsetTonnes = (annualEnergySavedMWh * 1000 * INDIA_GRID_CO2_KG_PER_KWH) / 1000;

  return (
    <div className="p-6 min-h-screen" style={{ background: 'linear-gradient(135deg, #020b18, #031629)' }}>
      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between mb-6 pb-4 border-b border-cyan-500/15 gap-4">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-black text-white tracking-tight">
              HMWSSB Hydraulic Sandbox & What-If Simulator
            </h1>
            <span
              className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5"
              style={{
                background: 'rgba(0,212,255,0.15)',
                color: '#00d4ff',
                border: '1px solid rgba(0,212,255,0.3)',
              }}
            >
              <Cpu className="w-3 h-3" />
              FAVAD WATER RING MAIN ENGINE
            </span>
          </div>
          <p className="text-xs text-blue-300/85 mt-1">
            2,600 MLD SIV · {baselineDailyMLD.toFixed(0)} MLD baseline physical mains leakage ({BASE_LEAK_LPS_AT_2_6_BAR.toLocaleString()} L/s @ 2.6 bar) · Krishna/Godavari lift model
          </p>
        </div>

        {/* Scenario Selector Pills */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'prv', label: '1. Night PRV Modulation', icon: Gauge },
            { id: 'pipe_replacement', label: '2. Manjeera/Gandipet Rehab', icon: Wrench },
            { id: 'acoustic_ami', label: '3. Acoustic AMI Rollout', icon: Radio },
            { id: 'combined', label: '4. Combined Ring Main Plan', icon: Zap },
          ].map((s) => {
            const Icon = s.icon;
            const isActive = activeScenario === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setActiveScenario(s.id as ScenarioId)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  isActive
                    ? 'bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-500/25'
                    : 'bg-blue-950/45 text-blue-300 border border-blue-900/50 hover:bg-blue-900/35'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="glass-card p-4">
          <div className="text-[10px] font-semibold text-blue-400 uppercase tracking-wider">
            Simulated Water Saved
          </div>
          <div className="text-2xl font-black text-emerald-400 font-mono mt-1">
            {dailyWaterSavedML.toFixed(1)} <span className="text-xs font-normal">MLD</span>
          </div>
          <div className="text-[11px] text-emerald-400/80 mt-0.5 font-mono">
            {(annualWaterSavedML / 1000).toFixed(2)} TMC-eq ({annualWaterSavedML.toLocaleString(undefined, { maximumFractionDigits: 0 })} ML/yr)
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="text-[10px] font-semibold text-blue-400 uppercase tracking-wider">
            Annual Tariff Recovery
          </div>
          <div className="text-2xl font-black text-cyan-400 font-mono mt-1">
            ₹{annualFinancialSavingsCr.toFixed(1)} <span className="text-xs font-normal">Cr/yr</span>
          </div>
          <div className="text-[11px] text-cyan-300/80 mt-0.5 font-mono">
            At ₹{HMWSSB_TARIFF_INR_PER_KL.toFixed(1)}/KL blended HMWSSB tariff
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="text-[10px] font-semibold text-blue-400 uppercase tracking-wider">
            High-Lift Pumping Saved
          </div>
          <div className="text-2xl font-black text-amber-400 font-mono mt-1">
            {(annualEnergySavedMWh / 1000).toFixed(1)} <span className="text-xs font-normal">GWh/yr</span>
          </div>
          <div className="text-[11px] text-amber-300/80 mt-0.5 font-mono">
            {KRISHNA_GODAVARI_KWH_PER_ML.toLocaleString()} kWh/ML (110–186 km lift)
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="text-[10px] font-semibold text-blue-400 uppercase tracking-wider">
            Carbon Emission Avoided
          </div>
          <div className="text-2xl font-black text-emerald-300 font-mono mt-1">
            {co2OffsetTonnes.toLocaleString(undefined, { maximumFractionDigits: 0 })}{' '}
            <span className="text-xs font-normal">tCO₂/yr</span>
          </div>
          <div className="text-[11px] text-emerald-400/80 mt-0.5 font-mono">
            Water Ring Main ESG Index
          </div>
        </div>
      </div>

      {/* Main Charts & Controls Grid */}
      <div className="grid grid-cols-12 gap-6">
        {/* Controls Panel (4 cols) */}
        <div className="col-span-12 lg:col-span-4 space-y-5">
          <div className="glass-card p-5 space-y-5">
            <div className="text-xs font-bold text-cyan-400 tracking-wider uppercase flex items-center gap-2">
              <Sliders className="w-3.5 h-3.5" />
              <span>Hyderabad Ring Main Controls</span>
            </div>

            {/* PRV Target Slider */}
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span className="text-blue-200">Night PRV Target (01:00–05:00)</span>
                <span className="text-cyan-400 font-mono font-bold">{prvTargetBar.toFixed(2)} bar</span>
              </div>
              <input
                type="range"
                min="1.6"
                max="3.4"
                step="0.1"
                value={prvTargetBar}
                onChange={(e) => setPrvTargetBar(parseFloat(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
              <p className="text-[10px] text-blue-400/80 mt-1 leading-relaxed">
                Damps night surges from {NIGHT_BASELINE_BAR.toFixed(1)} bar to {prvTargetBar.toFixed(1)} bar across intermittent cycles & 620 m plateau ridges.
              </p>
            </div>

            {/* Pipe Replacement Slider */}
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span className="text-blue-200">Manjeera / Gandipet Rehab</span>
                <span className="text-emerald-400 font-mono font-bold">{replacedKm.toFixed(1)} km</span>
              </div>
              <input
                type="range"
                min="5"
                max="150"
                step="2.5"
                value={replacedKm}
                onChange={(e) => setReplacedKm(parseFloat(e.target.value))}
                className="w-full accent-emerald-400 cursor-pointer"
              />
              <p className="text-[10px] text-blue-400/80 mt-1 leading-relaxed">
                Replaces aged Cast Iron & Asbestos segments (<span className="text-cyan-300 font-mono">P-101, P-102, P-103</span>) in Charminar, Kukatpally & Asifnagar with Ductile Iron.
              </p>
            </div>

            {/* AMI Acoustic Sensor Coverage Slider */}
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1.5">
                <span className="text-blue-200">Acoustic Smart AMI Coverage</span>
                <span className="text-amber-400 font-mono font-bold">{amiCoveragePct}%</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                step="5"
                value={amiCoveragePct}
                onChange={(e) => setAmiCoveragePct(parseInt(e.target.value, 10))}
                className="w-full accent-amber-400 cursor-pointer"
              />
              <p className="text-[10px] text-blue-400/80 mt-1 leading-relaxed">
                Accelerates HMWSSB Mean Time To Detect (MTTD) across Water Ring Main off-takes from 18 days to 4.2 hours.
              </p>
            </div>
          </div>

          {/* Theoretical Model Reference */}
          <div className="glass-card p-4 text-xs space-y-2.5">
            <div className="font-bold text-cyan-300 flex items-center gap-1.5">
              <Droplets className="w-3.5 h-3.5" />
              <span>HMWSSB Hydraulic & Energy Calibration</span>
            </div>
            <div className="font-mono text-[11px] p-2.5 rounded-lg bg-blue-950/65 border border-blue-900/50 text-blue-200 space-y-1">
              <div>Q_leak(P) = 6,018 × (P / 2.6)^1.15 L/s</div>
              <div className="text-cyan-300">Lift Energy = 1,250 kWh/ML (120m→500m)</div>
            </div>
            <p className="text-[10px] text-blue-300/85 leading-relaxed">
              Calibrated to Hyderabad&apos;s <span className="text-white font-semibold">520 MLD</span> physical mains leakage baseline (within 910 MLD total NRW across 2,600 MLD SIV), factoring Krishna & Godavari multi-stage high-lift pumping.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="p-2 rounded-lg bg-blue-950/40 border border-blue-900/40">
                <div className="text-[10px] text-blue-400">Baseline Mains Loss</div>
                <div className="text-sm font-black font-mono text-rose-400">{baselineDailyMLD.toFixed(1)} MLD</div>
              </div>
              <div className="p-2 rounded-lg bg-blue-950/40 border border-blue-900/40">
                <div className="text-[10px] text-blue-400">Optimized Loss</div>
                <div className="text-sm font-black font-mono text-emerald-400">{simulatedDailyMLD.toFixed(1)} MLD</div>
              </div>
            </div>
          </div>
        </div>

        {/* 24-Hour Diurnal Curves (8 cols) */}
        <div className="col-span-12 lg:col-span-8 space-y-5">
          {/* Leakage Rate Comparison */}
          <div className="glass-card p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-3 gap-2">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-cyan-400" />
                  <span>24-Hour Water Ring Main Leakage Flow Rate (L/s)</span>
                </h3>
                <p className="text-xs text-blue-400">
                  Unmanaged physical mains baseline (~6,018 L/s @ 2.6 bar) vs optimized HMWSSB intervention
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="flex items-center gap-1.5 text-rose-400 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Baseline Loss
                </span>
                <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Simulated Loss
                </span>
              </div>
            </div>

            <div className="h-64">
              {mounted && (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={simulationData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="baseLeakGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ff3366" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#ff3366" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="simLeakGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#00ff88" stopOpacity={0.42} />
                        <stop offset="95%" stopColor="#00ff88" stopOpacity={0.05} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 212, 255, 0.08)" vertical={false} />
                    <XAxis dataKey="hour" tick={{ fill: '#8bb8d4', fontSize: 10 }} />
                    <YAxis tick={{ fill: '#8bb8d4', fontSize: 10 }} unit=" L/s" width={72} />
                    <Tooltip
                      contentStyle={{
                        background: '#031629',
                        borderColor: 'rgba(0,212,255,0.3)',
                        borderRadius: 8,
                        fontSize: 11,
                        color: '#e8f4fd',
                      }}
                      formatter={(val) => `${Number(val ?? 0).toLocaleString()} L/s`}
                    />
                    <Area
                      type="monotone"
                      dataKey="baselineLeakLps"
                      stroke="#ff3366"
                      strokeWidth={2}
                      fill="url(#baseLeakGrad)"
                      name="Baseline Leakage"
                    />
                    <Area
                      type="monotone"
                      dataKey="simulatedLeakLps"
                      stroke="#00ff88"
                      strokeWidth={2.5}
                      fill="url(#simLeakGrad)"
                      name="Optimized Leakage"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Pressure Profile Curve */}
          <div className="glass-card p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2 gap-1">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                System Pressure Profile (Bar) Across Diurnal Supply & Ridge Elevation
              </h4>
              <span className="text-xs text-cyan-400 font-mono">
                Nighttime Peak Damping: {NIGHT_BASELINE_BAR.toFixed(1)} → {prvTargetBar.toFixed(1)} bar
              </span>
            </div>

            <div className="h-48">
              {mounted && (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={simulationData} margin={{ top: 5, right: 12, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 212, 255, 0.08)" vertical={false} />
                    <XAxis dataKey="hour" tick={{ fill: '#8bb8d4', fontSize: 10 }} />
                    <YAxis tick={{ fill: '#8bb8d4', fontSize: 10 }} unit=" bar" domain={[1.2, 4.0]} />
                    <Tooltip
                      contentStyle={{
                        background: '#031629',
                        borderColor: 'rgba(0,212,255,0.3)',
                        borderRadius: 8,
                        fontSize: 11,
                        color: '#e8f4fd',
                      }}
                      formatter={(val) => `${val ?? 0} bar`}
                    />
                    <Line
                      type="monotone"
                      dataKey="baselinePressure"
                      stroke="#ff6b35"
                      strokeDasharray="4 4"
                      strokeWidth={1.8}
                      dot={false}
                      name="Baseline Pressure"
                    />
                    <Line
                      type="monotone"
                      dataKey="simulatedPressure"
                      stroke="#00d4ff"
                      strokeWidth={2.5}
                      dot={false}
                      name="PRV Modulated Pressure"
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
