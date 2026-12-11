'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  type BasemapStyle,
  REALISTIC_PIPES,
  type PipeSegment,
  type Zone,
} from '@/components/PipelineMap';

const PipelineMap = dynamic(() => import('@/components/PipelineMap'), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full bg-[#020b18]">
      <div className="text-center">
        <div className="text-4xl mb-3 animate-spin">⚙️</div>
        <div className="text-cyan-400 font-bold text-sm tracking-widest uppercase">
          Initializing Hyderabad Water GIS Map...
        </div>
        <div className="text-xs text-blue-400/60 mt-1">
          Loading 12,304 km pipeline topology &amp; satellite imagery
        </div>
      </div>
    </div>
  ),
});

const ZONES_DATA: Zone[] = [
  { id: 'Z-001', name: 'Charminar (Old City)', lat: 17.3616, lng: 78.4747, households: 168000, nrw: 44.2, status: 'CRITICAL', supply: 312000000, pipes_km: 1420 },
  { id: 'Z-002', name: 'Asifnagar & Tolichowki', lat: 17.3940, lng: 78.4350, households: 154000, nrw: 41.5, status: 'CRITICAL', supply: 286000000, pipes_km: 1310 },
  { id: 'Z-003', name: 'Secunderabad & Marredpally', lat: 17.4399, lng: 78.4983, households: 182000, nrw: 33.8, status: 'WARNING', supply: 338000000, pipes_km: 1580 },
  { id: 'Z-004', name: 'Kukatpally & Moosapet', lat: 17.4849, lng: 78.4138, households: 215000, nrw: 36.4, status: 'CRITICAL', supply: 382000000, pipes_km: 1790 },
  { id: 'Z-005', name: 'Khairatabad & Banjara Hills', lat: 17.4150, lng: 78.4480, households: 145000, nrw: 26.2, status: 'WARNING', supply: 264000000, pipes_km: 1240 },
  { id: 'Z-006', name: 'Serilingampally (HITEC City)', lat: 17.4416, lng: 78.3826, households: 205000, nrw: 18.6, status: 'NORMAL', supply: 368000000, pipes_km: 1860 },
  { id: 'Z-007', name: 'L.B. Nagar & Sahebnagar', lat: 17.3412, lng: 78.5506, households: 196000, nrw: 31.4, status: 'WARNING', supply: 344000000, pipes_km: 1620 },
  { id: 'Z-008', name: 'Malkajgiri & Uppal', lat: 17.4478, lng: 78.5263, households: 175000, nrw: 22.9, status: 'NORMAL', supply: 306000000, pipes_km: 1484 },
];

type StatusFilter = 'ALL' | 'CRITICAL' | 'WARNING' | 'NORMAL';

const BASEMAP_OPTIONS: { id: BasemapStyle; label: string; icon: string }[] = [
  { id: 'satellite', label: 'Satellite', icon: '🛰️' },
  { id: 'hybrid', label: 'Hybrid', icon: '🛰️+' },
  { id: 'dark', label: 'Dark', icon: '🌑' },
  { id: 'street', label: 'Street', icon: '🗺️' },
];

function getNrwColor(nrw: number): string {
  if (nrw >= 35) return '#ff3366';
  if (nrw >= 25) return '#ff6b35';
  return '#00ff88';
}

function getZoneRecommendation(zone: Zone): string {
  if (zone.status === 'CRITICAL') {
    return `Priority DMA (${zone.nrw}% NRW). Deploy acoustic leak correlators during 01:00–04:00 MNF window and inspect aging trunk valves.`;
  }
  if (zone.status === 'WARNING') {
    return `Moderate loss corridor (${zone.nrw}% NRW). Schedule PRV pressure-step testing and audit bulk commercial meters.`;
  }
  return `Healthy hydraulic balance (${zone.nrw}% NRW). Maintain routine smart-meter telemetry polling and pressure monitoring.`;
}

function getPipeRecommendation(pipe: PipeSegment): string {
  if (pipe.hasLeak) {
    return `Active burst losing ~${pipe.leakRateLpm ?? 0} L/min. Isolate upstream sluice valve, dispatch emergency clamp crew, and verify drop in Digital Twin.`;
  }
  if (pipe.risk === 'HIGH') {
    return `Elevated stress corridor (${pipe.age} yrs, ${pipe.material}). Schedule ultrasonic wall thickness scan and night pressure check.`;
  }
  return `Operating within nominal hydraulic envelope at ${pipe.pressureBar} bar and ${pipe.flowLps} L/s.`;
}

export default function MapPage() {
  const [selectedZone, setSelectedZone] = useState<Zone | null>(null);
  const [selectedPipe, setSelectedPipe] = useState<PipeSegment | null>(null);
  const [filterStatus, setFilterStatus] = useState<StatusFilter>('ALL');
  const [basemap, setBasemap] = useState<BasemapStyle>('satellite');

  // Clean default layer visibility: PRVs/Pumps off initially to keep the map uncluttered
  const [showDmaBoundaries, setShowDmaBoundaries] = useState<boolean>(true);
  const [showReservoirs, setShowReservoirs] = useState<boolean>(true);
  const [showFlowAnimation, setShowFlowAnimation] = useState<boolean>(true);
  const [showValves, setShowValves] = useState<boolean>(false);
  const [showRingMain, setShowRingMain] = useState<boolean>(true);

  const [layersOpen, setLayersOpen] = useState<boolean>(false);
  const [legendOpen, setLegendOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [resetViewSignal, setResetViewSignal] = useState<number>(0);
  const [burstCycleIdx, setBurstCycleIdx] = useState<number>(0);
  const [cursorCoords, setCursorCoords] = useState<{ lat: number; lng: number }>({
    lat: 17.405,
    lng: 78.465,
  });

  const layersRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (layersRef.current && !layersRef.current.contains(event.target as Node)) {
        setLayersOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const activeLeaks = useMemo(() => REALISTIC_PIPES.filter((p) => p.hasLeak), []);

  const statusCounts = useMemo(
    () => ({
      ALL: ZONES_DATA.length,
      CRITICAL: ZONES_DATA.filter((z) => z.status === 'CRITICAL').length,
      WARNING: ZONES_DATA.filter((z) => z.status === 'WARNING').length,
      NORMAL: ZONES_DATA.filter((z) => z.status === 'NORMAL').length,
    }),
    []
  );

  const visibleZones = useMemo(() => {
    const byStatus =
      filterStatus === 'ALL' ? ZONES_DATA : ZONES_DATA.filter((z) => z.status === filterStatus);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return byStatus;
    return byStatus.filter(
      (z) => z.name.toLowerCase().includes(q) || z.id.toLowerCase().includes(q)
    );
  }, [filterStatus, searchQuery]);

  const matchingPipes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return REALISTIC_PIPES.filter(
      (p) =>
        p.id.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.from.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const networkSummary = useMemo(() => {
    const totalConnections = ZONES_DATA.reduce((acc, z) => acc + z.households, 0);
    const totalBurstLpm = activeLeaks.reduce((acc, p) => acc + (p.leakRateLpm ?? 0), 0);
    return {
      totalConnections,
      totalBurstLpm,
    };
  }, [activeLeaks]);

  const activeLayerCount = [
    showDmaBoundaries,
    showReservoirs,
    showFlowAnimation,
    showValves,
    showRingMain,
  ].filter(Boolean).length;

  const handleFocusBurst = () => {
    if (activeLeaks.length === 0) return;
    const nextPipe = activeLeaks[burstCycleIdx % activeLeaks.length];
    setSelectedPipe(nextPipe);
    setSelectedZone(null);
    setBurstCycleIdx((prev) => (prev + 1) % activeLeaks.length);
  };

  const handleFitCity = () => {
    setResetViewSignal((n) => n + 1);
  };

  const handleCursorMove = (coords: { lat: number; lng: number } | null) => {
    if (coords) setCursorCoords(coords);
  };

  const layerItems = [
    {
      label: 'DMA Zones',
      checked: showDmaBoundaries,
      toggle: () => setShowDmaBoundaries((v) => !v),
      dot: 'bg-cyan-400',
    },
    {
      label: 'Reservoirs & MBRs',
      checked: showReservoirs,
      toggle: () => setShowReservoirs((v) => !v),
      dot: 'bg-sky-400',
    },
    {
      label: 'Flow Pulses',
      checked: showFlowAnimation,
      toggle: () => setShowFlowAnimation((v) => !v),
      dot: 'bg-emerald-400',
    },
    {
      label: 'PRVs & Pumps',
      checked: showValves,
      toggle: () => setShowValves((v) => !v),
      dot: 'bg-amber-400',
    },
    {
      label: '158 km Ring Main',
      checked: showRingMain,
      toggle: () => setShowRingMain((v) => !v),
      dot: 'bg-purple-400',
    },
  ];

  return (
    <div className="flex flex-col h-screen bg-[#020b18] overflow-hidden text-slate-100">
      {/* Clean Top SCADA Bar */}
      <header className="flex flex-wrap items-center justify-between px-4 md:px-6 py-3 border-b border-cyan-500/15 bg-[#031629]/95 backdrop-blur-md z-40 gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="px-2.5 py-1.5 rounded-lg bg-blue-950/70 border border-cyan-500/25 text-xs font-bold text-cyan-300 hover:bg-blue-900/50 hover:text-white transition-colors"
          >
            ← SCADA
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-base md:text-lg font-black text-white tracking-tight">
              Hyderabad Water GIS Map
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-mono flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              2,600 MLD • 35% NRW
            </span>
          </div>
        </div>

        {/* Status Filter + Layers Popover + Fit City */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Segmented Status Filter */}
          <div className="flex rounded-xl p-1 bg-blue-950/70 border border-blue-900/60">
            {(
              [
                { key: 'ALL', label: `All (${statusCounts.ALL})` },
                { key: 'CRITICAL', label: `Critical (${statusCounts.CRITICAL})` },
                { key: 'WARNING', label: `Warning (${statusCounts.WARNING})` },
                { key: 'NORMAL', label: `Normal (${statusCounts.NORMAL})` },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setFilterStatus(item.key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  filterStatus === item.key
                    ? item.key === 'CRITICAL'
                      ? 'bg-rose-500 text-white shadow-sm'
                      : item.key === 'WARNING'
                      ? 'bg-amber-500 text-black shadow-sm'
                      : item.key === 'NORMAL'
                      ? 'bg-emerald-500 text-black shadow-sm'
                      : 'bg-gradient-to-r from-cyan-400 to-blue-500 text-black shadow-sm'
                    : 'text-blue-300 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Clean Layers Popover */}
          <div className="relative" ref={layersRef}>
            <button
              type="button"
              onClick={() => setLayersOpen((o) => !o)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
                layersOpen
                  ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/60'
                  : 'bg-blue-950/70 text-blue-200 border-cyan-500/25 hover:border-cyan-400/50 hover:text-white'
              }`}
            >
              <span>Layers</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-cyan-500/20 text-cyan-300">
                {activeLayerCount}/5
              </span>
              <span className="text-[10px] opacity-80">{layersOpen ? '▴' : '▾'}</span>
            </button>

            {layersOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-[#031629]/98 border border-cyan-500/35 shadow-2xl p-2.5 z-50 backdrop-blur-xl">
                <div className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider px-2 pb-2 mb-1.5 border-b border-cyan-500/15">
                  Map Telemetry Layers
                </div>
                <div className="space-y-1">
                  {layerItems.map((layer) => (
                    <button
                      key={layer.label}
                      type="button"
                      onClick={layer.toggle}
                      className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl hover:bg-blue-900/40 transition-colors text-xs cursor-pointer"
                    >
                      <span className="flex items-center gap-2 text-blue-100 font-medium">
                        <span className={`w-2 h-2 rounded-full ${layer.dot}`} />
                        {layer.label}
                      </span>
                      <span
                        className={`w-8 h-4 rounded-full p-0.5 transition-colors flex items-center ${
                          layer.checked ? 'bg-cyan-500 justify-end' : 'bg-slate-700 justify-start'
                        }`}
                      >
                        <span className="w-3 h-3 rounded-full bg-white shadow" />
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Fit City Button */}
          <button
            type="button"
            onClick={handleFitCity}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-950/70 text-cyan-300 border border-cyan-500/25 hover:bg-cyan-500/15 hover:border-cyan-400/50 transition-all cursor-pointer"
            title="Reset map zoom to full Hyderabad grid"
          >
            ⟲ Fit City
          </button>
        </div>
      </header>

      {/* Main Map Canvas + Right Inspection Drawer */}
      <div className="flex flex-col md:flex-row flex-1 relative overflow-hidden">
        {/* Leaflet Map Canvas */}
        <div className="flex-1 min-h-[50vh] md:min-h-0 relative">
          <PipelineMap
            zones={ZONES_DATA}
            filterStatus={filterStatus}
            basemap={basemap}
            showDmaBoundaries={showDmaBoundaries}
            showFlowAnimation={showFlowAnimation}
            showValves={showValves}
            showRingMain={showRingMain}
            showReservoirs={showReservoirs}
            selectedZoneId={selectedZone?.id ?? null}
            selectedPipeId={selectedPipe?.id ?? null}
            resetViewSignal={resetViewSignal}
            onSelectZone={(z) => {
              setSelectedZone(z);
              setSelectedPipe(null);
            }}
            onSelectPipe={(p) => {
              setSelectedPipe(p);
              setSelectedZone(null);
            }}
            onCursorMove={handleCursorMove}
          />

          {/* Top-Left Floating Basemap Switcher + Focus Bursts Chip */}
          <div className="absolute top-4 left-4 z-[1000] flex flex-wrap items-center gap-2 pointer-events-auto">
            <div className="flex items-center p-1 rounded-xl bg-[#031629]/90 border border-cyan-500/30 backdrop-blur-xl shadow-xl">
              {BASEMAP_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBasemap(opt.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer ${
                    basemap === opt.id
                      ? 'bg-gradient-to-r from-cyan-400 to-blue-500 text-black shadow-sm'
                      : 'text-blue-200 hover:text-white hover:bg-blue-900/40'
                  }`}
                >
                  <span>{opt.icon}</span>
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleFocusBurst}
              className="px-3 py-2 rounded-xl bg-rose-950/90 border border-rose-500/50 text-rose-200 hover:bg-rose-900/90 hover:text-white text-[11px] font-bold shadow-xl backdrop-blur-xl flex items-center gap-1.5 transition-all cursor-pointer"
              title="Cycle through the 3 active pipe bursts"
            >
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              <span>🚨 Focus Bursts ({activeLeaks.length})</span>
            </button>
          </div>

          {/* Bottom-Left Compact Collapsible Legend */}
          <div className="absolute bottom-4 left-4 z-[1000] pointer-events-auto">
            {!legendOpen ? (
              <button
                type="button"
                onClick={() => setLegendOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-[#031629]/90 border border-cyan-500/30 backdrop-blur-xl shadow-xl flex items-center gap-2.5 text-xs font-bold text-cyan-200 hover:border-cyan-400/60 transition-all cursor-pointer"
              >
                <span>Legend ▴</span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" title="Critical / Burst" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" title="Warning / PRV" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" title="Normal DMA" />
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" title="Main Feeder" />
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-400" title="158 km Ring Main" />
                </span>
              </button>
            ) : (
              <div className="rounded-2xl bg-[#031629]/95 border border-cyan-500/35 backdrop-blur-xl shadow-2xl p-3.5 text-xs min-w-[235px]">
                <button
                  type="button"
                  onClick={() => setLegendOpen(false)}
                  className="w-full text-[10px] font-bold text-cyan-400 uppercase tracking-wider mb-2.5 flex items-center justify-between cursor-pointer hover:text-cyan-200"
                >
                  <span>HMWSSB Map Legend ▾</span>
                  <span className="flex items-center gap-1 text-[9px] text-emerald-400 font-mono">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    LIVE
                  </span>
                </button>
                <div className="space-y-1.5 text-[11px]">
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-1.5 rounded-full bg-rose-500" />
                    <span className="text-blue-100">Active Burst Trunk</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-1.5 rounded-full bg-cyan-400" />
                    <span className="text-blue-200">Main Water Feeder</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-0.5 border-t-2 border-dashed border-purple-400" />
                    <span className="text-purple-200">158 km Ring Main</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
                    <span className="text-blue-200">Reservoir / MBR</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono text-[9px] border border-amber-500/35">
                      PRV
                    </span>
                    <span className="text-blue-200">PRV / Booster Station</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded border border-emerald-400 bg-emerald-400/20" />
                    <span className="text-blue-200">DMA Cluster Boundary</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom-Right Live Cursor GPS Telemetry Pill */}
          <div className="absolute bottom-4 right-4 z-[1000] pointer-events-none px-3 py-1.5 rounded-xl bg-[#031629]/88 border border-cyan-500/25 backdrop-blur-xl shadow-lg text-[11px] font-mono text-cyan-300">
            {cursorCoords.lat.toFixed(4)}° N, {cursorCoords.lng.toFixed(4)}° E
          </div>
        </div>

        {/* User-Friendly Right Inspection Drawer */}
        <aside className="w-full md:w-80 lg:w-96 max-h-[45vh] md:max-h-none border-t md:border-t-0 md:border-l border-cyan-500/15 bg-[#031629]/95 backdrop-blur-xl flex flex-col z-20 shadow-2xl">
          <div className="p-4 border-b border-cyan-500/15 flex items-center justify-between gap-2">
            {(selectedPipe || selectedZone) ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedPipe(null);
                  setSelectedZone(null);
                }}
                className="px-3 py-1.5 rounded-xl bg-blue-950/80 border border-cyan-500/35 text-xs font-bold text-cyan-300 hover:bg-cyan-500/15 hover:text-white transition-all cursor-pointer"
              >
                ← All Zones
              </button>
            ) : (
              <div className="text-xs font-bold text-cyan-400 uppercase tracking-wider">
                HMWSSB Network Explorer
              </div>
            )}
            <span className="text-[10px] font-mono text-blue-300/80">
              {selectedPipe ? selectedPipe.id : selectedZone ? selectedZone.id : `${visibleZones.length} DMAs`}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
            {/* 1. Selected Pipe Corridor */}
            {selectedPipe ? (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-blue-950/45 border border-cyan-500/30">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-cyan-300 font-bold">{selectedPipe.id}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        selectedPipe.risk === 'CRITICAL'
                          ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                          : selectedPipe.risk === 'HIGH'
                          ? 'bg-orange-500/20 text-orange-300 border border-orange-500/40'
                          : selectedPipe.risk === 'MEDIUM'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      }`}
                    >
                      {selectedPipe.risk} RISK
                    </span>
                  </div>
                  <div className="font-bold text-white text-sm mt-1 leading-snug">{selectedPipe.name}</div>
                  <div className="text-[10px] text-blue-300/75 mt-1 font-mono">
                    {selectedPipe.from} → {selectedPipe.to}
                  </div>
                </div>

                {selectedPipe.hasLeak && (
                  <div className="p-3.5 rounded-xl bg-rose-950/45 border border-rose-500/50 space-y-1">
                    <div className="text-rose-400 font-bold flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                      <span>ACTIVE PIPE BURST</span>
                    </div>
                    <div className="text-lg font-black text-white font-mono">
                      {selectedPipe.leakRateLpm} <span className="text-xs font-normal text-rose-400">L/min loss</span>
                    </div>
                  </div>
                )}

                <div className="p-3 rounded-xl bg-cyan-950/30 border border-cyan-500/20 text-[11px] text-blue-200 leading-relaxed">
                  <span className="text-cyan-300 font-bold block mb-0.5">Recommended Action</span>
                  {getPipeRecommendation(selectedPipe)}
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2.5 rounded-lg bg-blue-950/35 border border-blue-900/50">
                    <span className="text-blue-400 block text-[10px]">Diameter</span>
                    <span className="text-white font-bold font-mono">Ø {selectedPipe.diameter} mm</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-blue-950/35 border border-blue-900/50">
                    <span className="text-blue-400 block text-[10px]">Material / Age</span>
                    <span className="text-white font-bold">
                      {selectedPipe.material} ({selectedPipe.age}y)
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-blue-950/35 border border-blue-900/50">
                    <span className="text-blue-400 block text-[10px]">Flow Rate</span>
                    <span className="text-cyan-400 font-bold font-mono">{selectedPipe.flowLps} L/s</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-blue-950/35 border border-blue-900/50">
                    <span className="text-blue-400 block text-[10px]">Line Pressure</span>
                    <span className="text-cyan-400 font-bold font-mono">{selectedPipe.pressureBar} bar</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Link
                    href="/digital-twin"
                    className="py-2.5 px-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 text-black font-bold text-center text-[11px] hover:scale-[1.02] transition-transform"
                  >
                    🔬 Digital Twin
                  </Link>
                  <Link
                    href="/field-dispatch"
                    className="py-2.5 px-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200 font-bold text-center text-[11px] hover:bg-rose-500/30 transition-colors"
                  >
                    👷 Dispatch Crew
                  </Link>
                  <Link
                    href="/priority"
                    className="py-2 px-2.5 rounded-xl bg-blue-950/60 border border-blue-800/70 text-cyan-300 font-semibold text-center text-[11px] hover:bg-blue-900/40 transition-colors"
                  >
                    🎯 Priority Rank
                  </Link>
                  <Link
                    href="/simulation"
                    className="py-2 px-2.5 rounded-xl bg-blue-950/60 border border-blue-800/70 text-cyan-300 font-semibold text-center text-[11px] hover:bg-blue-900/40 transition-colors"
                  >
                    🧪 PRV Simulator
                  </Link>
                </div>
              </div>
            ) : selectedZone ? (
              /* 2. Selected Hyderabad DMA Profile */
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-blue-950/45 border border-cyan-500/30">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-cyan-300 font-bold">{selectedZone.id}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        selectedZone.status === 'CRITICAL'
                          ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                          : selectedZone.status === 'WARNING'
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                          : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                      }`}
                    >
                      {selectedZone.status}
                    </span>
                  </div>
                  <div className="font-bold text-white text-base mt-1">{selectedZone.name}</div>
                  <div className="text-[10px] text-blue-300/75 mt-0.5 font-mono">
                    Network Length: {selectedZone.pipes_km.toLocaleString()} km
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-cyan-950/30 border border-cyan-500/20 text-[11px] text-blue-200 leading-relaxed">
                  <span className="text-cyan-300 font-bold block mb-0.5">Operational Recommendation</span>
                  {getZoneRecommendation(selectedZone)}
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2.5 rounded-lg bg-blue-950/35 border border-blue-900/50">
                    <span className="text-blue-400 block text-[10px]">NRW Loss</span>
                    <span
                      className="text-lg font-black font-mono"
                      style={{ color: getNrwColor(selectedZone.nrw) }}
                    >
                      {selectedZone.nrw}%
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-blue-950/35 border border-blue-900/50">
                    <span className="text-blue-400 block text-[10px]">Connections</span>
                    <span className="text-lg font-black text-white font-mono">
                      {selectedZone.households.toLocaleString()}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-blue-950/35 border border-blue-900/50">
                    <span className="text-blue-400 block text-[10px]">Daily Input</span>
                    <span className="text-sm font-bold text-cyan-400 font-mono">
                      {(selectedZone.supply / 1_000_000).toFixed(0)} MLD
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-blue-950/35 border border-blue-900/50">
                    <span className="text-blue-400 block text-[10px]">Est. Daily Loss</span>
                    <span className="text-sm font-bold text-rose-400 font-mono">
                      {((selectedZone.supply / 1_000_000) * (selectedZone.nrw / 100)).toFixed(1)} MLD
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <Link
                    href="/priority"
                    className="py-2.5 px-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 text-black font-bold text-center text-[11px] hover:scale-[1.02] transition-transform"
                  >
                    🎯 Priority Rank
                  </Link>
                  <Link
                    href="/simulation"
                    className="py-2.5 px-2.5 rounded-xl bg-blue-950/60 border border-blue-800 text-cyan-300 font-bold text-center text-[11px] hover:bg-blue-900/40 transition-colors"
                  >
                    🧪 PRV Simulator
                  </Link>
                  <Link
                    href="/digital-twin"
                    className="py-2 px-2.5 rounded-xl bg-blue-950/60 border border-blue-800/70 text-cyan-300 font-semibold text-center text-[11px] hover:bg-blue-900/40 transition-colors"
                  >
                    🔬 Digital Twin
                  </Link>
                  <Link
                    href="/field-dispatch"
                    className="py-2 px-2.5 rounded-xl bg-blue-950/60 border border-blue-800/70 text-cyan-300 font-semibold text-center text-[11px] hover:bg-blue-900/40 transition-colors"
                  >
                    👷 Dispatch Crew
                  </Link>
                </div>
              </div>
            ) : (
              /* 3. Default Clean Explorer View */
              <div className="space-y-3.5">
                {/* Search Input */}
                <div className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search DMA or pipe..."
                    className="w-full px-3.5 py-2 pr-8 rounded-xl bg-[#020b18] border border-cyan-500/25 text-xs text-white placeholder:text-blue-400/60 focus:outline-none focus:border-cyan-400"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-blue-400 hover:text-white text-xs cursor-pointer"
                      aria-label="Clear search"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {/* 2 Concise Summary Tiles */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2.5 rounded-xl bg-blue-950/40 border border-cyan-500/20">
                    <div className="text-[10px] text-blue-400">Grid Coverage</div>
                    <div className="text-sm font-black text-white font-mono">
                      {(networkSummary.totalConnections / 100000).toFixed(1)}L Connections
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-rose-950/35 border border-rose-500/30">
                    <div className="text-[10px] text-rose-300">Active Burst Loss</div>
                    <div className="text-sm font-black text-rose-400 font-mono">
                      {activeLeaks.length} Bursts · {networkSummary.totalBurstLpm.toLocaleString()} L/m
                    </div>
                  </div>
                </div>

                {/* Quick Clickable Burst Pills */}
                <div className="flex flex-wrap gap-1.5">
                  {activeLeaks.map((pipe) => (
                    <button
                      key={pipe.id}
                      type="button"
                      onClick={() => {
                        setSelectedPipe(pipe);
                        setSelectedZone(null);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/40 text-[10px] font-mono font-bold text-rose-300 hover:bg-rose-500/30 transition-colors cursor-pointer"
                    >
                      🚨 {pipe.id} • {pipe.leakRateLpm} L/m
                    </button>
                  ))}
                </div>

                {/* Matching Pipe Corridors (shown when searching) */}
                {matchingPipes.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider">
                      Matching Pipes ({matchingPipes.length})
                    </div>
                    {matchingPipes.map((pipe) => (
                      <button
                        key={pipe.id}
                        type="button"
                        onClick={() => {
                          setSelectedPipe(pipe);
                          setSelectedZone(null);
                        }}
                        className="w-full text-left p-2.5 rounded-xl bg-blue-950/45 border border-cyan-500/25 hover:border-cyan-400/60 transition-all cursor-pointer"
                      >
                        <div className="flex items-center justify-between text-[11px] font-bold text-white">
                          <span className="font-mono text-cyan-300">{pipe.id}</span>
                          {pipe.hasLeak && (
                            <span className="text-[10px] font-mono text-rose-400">
                              {pipe.leakRateLpm} L/m leak
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-blue-200 truncate mt-0.5">{pipe.name}</div>
                      </button>
                    ))}
                  </div>
                )}

                {/* Matching Hyderabad DMAs */}
                <div className="space-y-2">
                  <div className="text-[10px] font-bold text-blue-400 uppercase tracking-wider">
                    Hyderabad DMAs ({visibleZones.length})
                  </div>
                  {visibleZones.map((z) => (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => {
                        setSelectedZone(z);
                        setSelectedPipe(null);
                      }}
                      className="w-full text-left p-3 rounded-xl bg-blue-950/35 border border-blue-900/45 hover:border-cyan-500/45 hover:bg-blue-950/55 cursor-pointer transition-all flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-white text-xs truncate">{z.name}</div>
                        <div className="text-[10px] text-blue-400 font-mono">
                          {z.id} • {(z.households / 1000).toFixed(0)}k conn • {(z.supply / 1_000_000).toFixed(0)} MLD
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div
                          className="font-black text-xs font-mono"
                          style={{ color: getNrwColor(z.nrw) }}
                        >
                          {z.nrw}% NRW
                        </div>
                        <div className="text-[9px] text-blue-400/80 uppercase font-bold">{z.status}</div>
                      </div>
                    </button>
                  ))}
                  {visibleZones.length === 0 && (
                    <div className="text-center py-6 text-blue-400/70 text-xs">
                      No Hyderabad DMAs match &ldquo;{searchQuery}&rdquo;
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
