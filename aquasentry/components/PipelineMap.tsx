'use client';
import { useEffect, useRef, useState } from 'react';
import type * as LeafletNS from 'leaflet';
import 'leaflet/dist/leaflet.css';

export type BasemapStyle = 'dark' | 'satellite' | 'hybrid' | 'street';

export type Zone = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  households: number;
  nrw: number;
  status: string;
  supply: number;
  pipes_km: number;
};

export type PipeSegment = {
  id: string;
  name: string;
  from: string;
  to: string;
  waypoints: [number, number][];
  diameter: number;
  material: string;
  age: number;
  risk: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  flowLps: number;
  pressureBar: number;
  hasLeak: boolean;
  leakRateLpm?: number;
};

interface Props {
  zones: Zone[];
  filterStatus: string;
  basemap: BasemapStyle;
  showDmaBoundaries: boolean;
  showFlowAnimation: boolean;
  showValves: boolean;
  showRingMain?: boolean;
  showReservoirs?: boolean;
  selectedZoneId?: string | null;
  selectedPipeId?: string | null;
  resetViewSignal?: number;
  onSelectZone: (z: Zone | null) => void;
  onSelectPipe: (p: PipeSegment | null) => void;
  onCursorMove?: (coords: { lat: number; lng: number } | null) => void;
}

interface ReservoirAsset {
  id: string;
  name: string;
  shortLabel: string;
  lat: number;
  lng: number;
  sourceInfo: string;
  headBar: number;
}

interface ControlAsset {
  id: string;
  name: string;
  lat: number;
  lng: number;
  type: 'PRV' | 'PUMP';
  pressureIn?: number;
  pressureOut?: number;
  flowLps?: number;
}

const ZONE_SHORT_NAMES: Record<string, string> = {
  'Z-001': 'Charminar',
  'Z-002': 'Asifnagar',
  'Z-003': 'Secunderabad',
  'Z-004': 'Kukatpally',
  'Z-005': 'Banjara Hills',
  'Z-006': 'HITEC City',
  'Z-007': 'L.B. Nagar',
  'Z-008': 'Uppal',
};

// 8 REALISTIC HYDERABAD PIPE CORRIDORS (HMWSSB Trunk & Distribution Network)
export const REALISTIC_PIPES: PipeSegment[] = [
  {
    id: 'P-101',
    name: 'Gandipet – Tolichowki – Asifnagar – Charminar Trunk (CRITICAL LEAK)',
    from: 'Osmansagar (Gandipet)',
    to: 'Z-001',
    waypoints: [
      [17.3833, 78.3000], // Osmansagar (Gandipet)
      [17.3920, 78.3480], // Narsingi / ORR
      [17.3984, 78.4175], // Tolichowki Ring Governor
      [17.3940, 78.4350], // Asifnagar
      [17.3894, 78.4527], // Asifnagar Filter Beds
      [17.3616, 78.4747], // Charminar (Old City)
    ],
    diameter: 900,
    material: 'PSC / Cast Iron',
    age: 48,
    risk: 'CRITICAL',
    flowLps: 68.5,
    pressureBar: 2.1,
    hasLeak: true,
    leakRateLpm: 680,
  },
  {
    id: 'P-102',
    name: 'HITEC City – Madhapur – Moosapet – Kukatpally Feeder (CRITICAL LEAK)',
    from: 'Z-006',
    to: 'Z-004',
    waypoints: [
      [17.4416, 78.3826], // Serilingampally (HITEC City)
      [17.4485, 78.3915], // Madhapur
      [17.4652, 78.4082], // Moosapet
      [17.4849, 78.4138], // Kukatpally
    ],
    diameter: 600,
    material: 'Mild Steel / Ductile Iron',
    age: 24,
    risk: 'CRITICAL',
    flowLps: 49.2,
    pressureBar: 2.3,
    hasLeak: true,
    leakRateLpm: 520,
  },
  {
    id: 'P-103',
    name: 'Himayatsagar – Rajendranagar – Charminar South Main (CRITICAL LEAK)',
    from: 'Himayatsagar',
    to: 'Z-001',
    waypoints: [
      [17.3000, 78.3500], // Himayatsagar
      [17.3260, 78.4020], // Rajendranagar
      [17.3440, 78.4420], // Bahadurpura Corridor
      [17.3616, 78.4747], // Charminar (Old City)
    ],
    diameter: 750,
    material: 'Cast Iron',
    age: 54,
    risk: 'CRITICAL',
    flowLps: 42.4,
    pressureBar: 1.9,
    hasLeak: true,
    leakRateLpm: 390,
  },
  {
    id: 'P-104',
    name: 'Shamirpet – Alwal – Secunderabad Godavari Trunk',
    from: 'Shamirpet / Ghanpur MBR',
    to: 'Z-003',
    waypoints: [
      [17.5951, 78.5744], // Shamirpet / Ghanpur MBR
      [17.5420, 78.5380], // Hakimpet
      [17.5010, 78.5060], // Alwal
      [17.4680, 78.5010], // Trimulgherry
      [17.4399, 78.4983], // Secunderabad & Marredpally
    ],
    diameter: 1200,
    material: 'Mild Steel (MS)',
    age: 11,
    risk: 'LOW',
    flowLps: 118.4,
    pressureBar: 3.9,
    hasLeak: false,
  },
  {
    id: 'P-105',
    name: 'Sahebnagar – L.B. Nagar – Uppal – Malkajgiri Krishna Main',
    from: 'Sahebnagar Terminal MBR',
    to: 'Z-008',
    waypoints: [
      [17.3170, 78.5577], // Sahebnagar Terminal MBR
      [17.3412, 78.5506], // L.B. Nagar
      [17.3720, 78.5560], // Nagole
      [17.4055, 78.5590], // Uppal Ring
      [17.4280, 78.5320], // Tarnaka / Uppal Lift Station
      [17.4478, 78.5263], // Malkajgiri & Uppal
    ],
    diameter: 1400,
    material: 'Mild Steel (MS)',
    age: 14,
    risk: 'MEDIUM',
    flowLps: 142.0,
    pressureBar: 3.6,
    hasLeak: false,
  },
  {
    id: 'P-106',
    name: 'Asifnagar – Mehdipatnam – Khairatabad – Banjara Hills Link',
    from: 'Z-002',
    to: 'Z-005',
    waypoints: [
      [17.3940, 78.4350], // Asifnagar & Tolichowki
      [17.3956, 78.4398], // Mehdipatnam
      [17.4060, 78.4470], // Masab Tank
      [17.4150, 78.4480], // Khairatabad & Banjara Hills
    ],
    diameter: 450,
    material: 'Ductile Iron',
    age: 19,
    risk: 'HIGH',
    flowLps: 36.8,
    pressureBar: 2.5,
    hasLeak: false,
  },
  {
    id: 'P-107',
    name: 'Kukatpally – Balanagar – Begumpet – Secunderabad Cross-Trunk',
    from: 'Z-004',
    to: 'Z-003',
    waypoints: [
      [17.4849, 78.4138], // Kukatpally & Moosapet
      [17.4710, 78.4460], // Balanagar
      [17.4450, 78.4680], // Begumpet
      [17.4399, 78.4983], // Secunderabad & Marredpally
    ],
    diameter: 600,
    material: 'Ductile Iron',
    age: 16,
    risk: 'MEDIUM',
    flowLps: 54.1,
    pressureBar: 3.1,
    hasLeak: false,
  },
  {
    id: 'P-108',
    name: 'Khairatabad – Jubilee Hills – HITEC City Western Feed',
    from: 'Z-005',
    to: 'Z-006',
    waypoints: [
      [17.4150, 78.4480], // Khairatabad & Banjara Hills
      [17.4150, 78.4400], // Mugdha / Banjara Hills PRV
      [17.4240, 78.4050], // Prashasan Nagar / Jubilee Booster
      [17.4416, 78.3826], // Serilingampally (HITEC City)
    ],
    diameter: 500,
    material: 'HDPE / Ductile Iron',
    age: 9,
    risk: 'LOW',
    flowLps: 61.5,
    pressureBar: 3.4,
    hasLeak: false,
  },
];

// MULTI-POINT HYDERABAD DISTRICT METERED AREA (DMA) POLYGONS
const DMA_BOUNDARIES: Record<string, [number, number][]> = {
  'Z-001': [
    // Charminar (Old City)
    [17.376, 78.456],
    [17.379, 78.488],
    [17.366, 78.497],
    [17.344, 78.490],
    [17.342, 78.462],
    [17.358, 78.452],
  ],
  'Z-002': [
    // Asifnagar & Tolichowki
    [17.408, 78.414],
    [17.409, 78.446],
    [17.396, 78.456],
    [17.378, 78.448],
    [17.377, 78.416],
    [17.391, 78.408],
  ],
  'Z-003': [
    // Secunderabad & Marredpally
    [17.462, 78.482],
    [17.466, 78.515],
    [17.446, 78.522],
    [17.423, 78.512],
    [17.422, 78.485],
    [17.441, 78.476],
  ],
  'Z-004': [
    // Kukatpally & Moosapet
    [17.506, 78.392],
    [17.508, 78.432],
    [17.488, 78.442],
    [17.464, 78.434],
    [17.463, 78.396],
    [17.482, 78.386],
  ],
  'Z-005': [
    // Khairatabad & Banjara Hills
    [17.432, 78.430],
    [17.434, 78.464],
    [17.418, 78.472],
    [17.401, 78.462],
    [17.402, 78.432],
    [17.418, 78.424],
  ],
  'Z-006': [
    // Serilingampally (HITEC City)
    [17.464, 78.356],
    [17.466, 78.398],
    [17.444, 78.408],
    [17.420, 78.396],
    [17.418, 78.358],
    [17.440, 78.348],
  ],
  'Z-007': [
    // L.B. Nagar & Sahebnagar
    [17.362, 78.532],
    [17.364, 78.568],
    [17.342, 78.578],
    [17.320, 78.566],
    [17.322, 78.534],
    [17.342, 78.524],
  ],
  'Z-008': [
    // Malkajgiri & Uppal
    [17.470, 78.516],
    [17.468, 78.556],
    [17.442, 78.564],
    [17.418, 78.552],
    [17.420, 78.522],
    [17.445, 78.514],
  ],
};

// 4 MAJOR HYDERABAD RESERVOIRS & MASTER BALANCING RESERVOIRS (MBRs)
const HYDERABAD_RESERVOIRS: ReservoirAsset[] = [
  {
    id: 'RES-OSM',
    name: 'Osmansagar (Gandipet)',
    shortLabel: 'Osmansagar',
    lat: 17.3833,
    lng: 78.3000,
    sourceInfo: 'Musi Heritage • 110 MLD',
    headBar: 4.1,
  },
  {
    id: 'RES-HIM',
    name: 'Himayatsagar',
    shortLabel: 'Himayatsagar',
    lat: 17.3000,
    lng: 78.3500,
    sourceInfo: 'Musa Heritage • 95 MLD',
    headBar: 3.8,
  },
  {
    id: 'MBR-SHA',
    name: 'Shamirpet / Ghanpur MBR',
    shortLabel: 'Shamirpet',
    lat: 17.5951,
    lng: 78.5744,
    sourceInfo: 'Godavari Feed • 780 MLD',
    headBar: 4.6,
  },
  {
    id: 'MBR-SAH',
    name: 'Sahebnagar Terminal MBR',
    shortLabel: 'Sahebnagar',
    lat: 17.3170,
    lng: 78.5577,
    sourceInfo: 'Krishna Feed • 1,220 MLD',
    headBar: 4.8,
  },
];

// 5 CONTROL ASSETS (PRVs & BOOSTER PUMPS)
const CONTROL_ASSETS: ControlAsset[] = [
  {
    id: 'PRV-1',
    name: 'Asifnagar Filter Beds Governor',
    lat: 17.3894,
    lng: 78.4527,
    type: 'PRV',
    pressureIn: 3.8,
    pressureOut: 2.2,
  },
  {
    id: 'PRV-2',
    name: 'Mugdha / Banjara Hills PRV',
    lat: 17.4150,
    lng: 78.4400,
    type: 'PRV',
    pressureIn: 3.5,
    pressureOut: 2.4,
  },
  {
    id: 'PRV-3',
    name: 'Tolichowki Ring Governor',
    lat: 17.3984,
    lng: 78.4175,
    type: 'PRV',
    pressureIn: 3.6,
    pressureOut: 2.1,
  },
  {
    id: 'PS-1',
    name: 'Prashasan Nagar / Jubilee Booster',
    lat: 17.4240,
    lng: 78.4050,
    type: 'PUMP',
    flowLps: 145.0,
  },
  {
    id: 'PS-2',
    name: 'Tarnaka / Uppal Lift Pump Station',
    lat: 17.4280,
    lng: 78.5320,
    type: 'PUMP',
    flowLps: 168.0,
  },
];

// HMWSSB PLANNED 158 KM WATER RING MAIN LOOP (Outer Peripheral Grid)
const RING_MAIN_LOOP: [number, number][] = [
  [17.5260, 78.3520], // Patancheru / Kukatpally Hub
  [17.5680, 78.4620], // Medchal / Kompally Corridor
  [17.5951, 78.5744], // Shamirpet / Ghanpur MBR
  [17.5150, 78.6020], // Ghatkesar / Outer East
  [17.4478, 78.5750], // Uppal / Malkajgiri Hub
  [17.3620, 78.5920], // Pedda Amberpet
  [17.3170, 78.5577], // Sahebnagar / L.B. Nagar MBR
  [17.2740, 78.4450], // Shamshabad / Srisailam Link
  [17.3000, 78.3500], // Himayatsagar
  [17.3833, 78.3000], // Gandipet / Osmansagar
  [17.4416, 78.3480], // HITEC / Serilingampally West
  [17.5260, 78.3520], // Close loop at Patancheru / Kukatpally
];

function applyBasemapTiles(
  L: typeof LeafletNS,
  tileGroup: LeafletNS.LayerGroup,
  basemap: BasemapStyle
): void {
  tileGroup.clearLayers();

  if (basemap === 'dark') {
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      subdomains: 'abcd',
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      maxZoom: 16,
      minZoom: 10,
    }).addTo(tileGroup);
    return;
  }

  if (basemap === 'street') {
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      subdomains: 'abcd',
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      maxZoom: 16,
      minZoom: 10,
    }).addTo(tileGroup);
    return;
  }

  // Satellite and Hybrid share Esri World Imagery base
  L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    {
      attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
      maxZoom: 16,
      minZoom: 10,
    }
  ).addTo(tileGroup);

  if (basemap === 'hybrid') {
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}{r}.png', {
      subdomains: 'abcd',
      attribution: '&copy; CARTO',
      maxZoom: 16,
      minZoom: 10,
      zIndex: 450,
    }).addTo(tileGroup);
  }
}

export default function PipelineMap({
  zones,
  filterStatus,
  basemap = 'dark',
  showDmaBoundaries,
  showFlowAnimation,
  showValves,
  showRingMain = true,
  showReservoirs = true,
  selectedZoneId = null,
  selectedPipeId = null,
  resetViewSignal = 0,
  onSelectZone,
  onSelectPipe,
  onCursorMove,
}: Props) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const leafletRef = useRef<typeof LeafletNS | null>(null);
  const mapInstanceRef = useRef<LeafletNS.Map | null>(null);
  const tileLayerGroupRef = useRef<LeafletNS.LayerGroup | null>(null);
  const layerGroupRef = useRef<LeafletNS.LayerGroup | null>(null);
  const lastResetSignalRef = useRef<number>(resetViewSignal);
  const [mapReady, setMapReady] = useState(false);

  // Keep latest callbacks in refs so map event listeners remain stable
  const onSelectZoneRef = useRef(onSelectZone);
  const onSelectPipeRef = useRef(onSelectPipe);
  const onCursorMoveRef = useRef(onCursorMove);

  useEffect(() => {
    onSelectZoneRef.current = onSelectZone;
    onSelectPipeRef.current = onSelectPipe;
    onCursorMoveRef.current = onCursorMove;
  }, [onSelectZone, onSelectPipe, onCursorMove]);

  // 1. Initialize Leaflet Map centered on Central Hyderabad (SSR-safe dynamic import)
  useEffect(() => {
    let cancelled = false;
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    (async () => {
      const leafletMod = await import('leaflet');
      if (cancelled || !mapContainerRef.current) return;
      const L = (leafletMod.default ?? leafletMod) as typeof LeafletNS;
      leafletRef.current = L;

      const map = L.map(mapContainerRef.current, {
        center: [17.405, 78.465],
        zoom: 11.5,
        zoomSnap: 0.5,
        minZoom: 10,
        maxZoom: 16,
        zoomControl: false,
        attributionControl: true,
      });

      L.control.zoom({ position: 'topright' }).addTo(map);

      const tileGroup = L.layerGroup().addTo(map);
      const overlayGroup = L.layerGroup().addTo(map);
      tileLayerGroupRef.current = tileGroup;
      layerGroupRef.current = overlayGroup;
      mapInstanceRef.current = map;

      // Fit full Hyderabad Water Ring Main & reservoirs cleanly in viewport
      map.fitBounds(RING_MAIN_LOOP, { padding: [36, 36], maxZoom: 11.5 });

      // Cursor tracking & empty-space click clearing
      map.on('mousemove', (e: LeafletNS.LeafletMouseEvent) => {
        onCursorMoveRef.current?.({ lat: e.latlng.lat, lng: e.latlng.lng });
      });
      map.on('mouseout', () => {
        onCursorMoveRef.current?.(null);
      });
      map.on('click', () => {
        onSelectZoneRef.current(null);
        onSelectPipeRef.current(null);
      });

      setMapReady(true);
    })();

    return () => {
      cancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
      tileLayerGroupRef.current = null;
      layerGroupRef.current = null;
      setMapReady(false);
    };
  }, []);

  // 2. Dynamic Basemap Switcher (updates tiles without recreating map instance)
  useEffect(() => {
    const L = leafletRef.current;
    const tileGroup = tileLayerGroupRef.current;
    if (!mapReady || !L || !tileGroup) return;

    applyBasemapTiles(L, tileGroup, basemap);
  }, [mapReady, basemap]);

  // 3. Smooth Fly-To when selectedZoneId or selectedPipeId changes
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapInstanceRef.current;
    if (!mapReady || !L || !map) return;

    if (selectedPipeId) {
      const pipe = REALISTIC_PIPES.find((p) => p.id === selectedPipeId);
      if (pipe) {
        const bounds = L.latLngBounds(pipe.waypoints);
        map.flyToBounds(bounds, { padding: [70, 70], maxZoom: 13.5, duration: 0.75 });
      }
      return;
    }

    if (selectedZoneId) {
      const boundary = DMA_BOUNDARIES[selectedZoneId];
      if (boundary) {
        const bounds = L.latLngBounds(boundary);
        map.flyToBounds(bounds, { padding: [80, 80], maxZoom: 13.5, duration: 0.75 });
        return;
      }
      const zone = zones.find((z) => z.id === selectedZoneId);
      if (zone) {
        map.flyTo([zone.lat, zone.lng], 13, { duration: 0.75 });
      }
    }
  }, [mapReady, selectedZoneId, selectedPipeId, zones]);

  // 4. Reset View when resetViewSignal increments
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!mapReady || !map) return;
    if (resetViewSignal !== lastResetSignalRef.current) {
      lastResetSignalRef.current = resetViewSignal;
      map.fitBounds(RING_MAIN_LOOP, { padding: [36, 36], maxZoom: 11.5 });
    }
  }, [mapReady, resetViewSignal]);

  // 5. Render Hyderabad Network Overlays with Focus Highlighting
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    if (!mapReady || !L || !map || !group) return;

    group.clearLayers();

    const hasSelection = Boolean(selectedZoneId || selectedPipeId);
    const isLightBasemap = basemap === 'street';

    // 1. PLANNED 158 KM HMWSSB WATER RING MAIN PERIMETER
    if (showRingMain) {
      const ringGlow = L.polyline(RING_MAIN_LOOP, {
        color: '#a855f7',
        weight: 6,
        opacity: hasSelection ? 0.08 : 0.2,
        dashArray: '10, 10',
        lineCap: 'round',
        lineJoin: 'round',
      });
      ringGlow.addTo(group);

      const ringCore = L.polyline(RING_MAIN_LOOP, {
        color: '#22d3ee',
        weight: 2,
        opacity: hasSelection ? 0.25 : 0.82,
        dashArray: '10, 12',
        className: 'ring-main-pulse',
        lineCap: 'round',
        lineJoin: 'round',
      });
      ringCore.bindTooltip(
        `<div style="font-family:Inter,sans-serif;padding:2px">
          <div style="font-weight:800;color:#c084fc;font-size:11px">HMWSSB 158 KM WATER RING MAIN</div>
          <div style="color:#c8e0f0;font-size:10px;margin-top:2px">
            Peripheral Bulk Balancing Loop • Patancheru → Shamirpet → Uppal → Sahebnagar → Himayatsagar → Gandipet → HITEC
          </div>
        </div>`,
        { className: 'scada-tooltip', sticky: true }
      );
      ringCore.addTo(group);
    }

    // 2. HYDERABAD DMA BOUNDARIES (Subtle polygons, clean highlight on hover/selection)
    if (showDmaBoundaries) {
      zones.forEach((z) => {
        if (filterStatus !== 'ALL' && z.status !== filterStatus) return;

        const coords = DMA_BOUNDARIES[z.id];
        if (!coords) return;

        const color = z.status === 'CRITICAL' ? '#ff3366' : z.status === 'WARNING' ? '#ff6b35' : '#00ff88';
        const isSelected = selectedZoneId === z.id;
        const isDimmed = hasSelection && !isSelected;

        const baseWeight = isSelected ? 2.2 : 1;
        const baseOpacity = isSelected ? 0.95 : isDimmed ? 0.25 : 0.6;
        const baseFillOpacity = isSelected ? 0.16 : isDimmed ? 0.02 : 0.06;

        const polygon = L.polygon(coords, {
          color,
          weight: baseWeight,
          opacity: baseOpacity,
          fillColor: color,
          fillOpacity: baseFillOpacity,
          dashArray: z.status === 'CRITICAL' || isSelected ? '4, 4' : undefined,
        });

        polygon.on('click', (e: LeafletNS.LeafletMouseEvent) => {
          L.DomEvent.stopPropagation(e);
          onSelectZoneRef.current(z);
        });
        polygon.on('mouseover', () => {
          polygon.setStyle({ weight: 2, opacity: 0.92, fillOpacity: 0.14 });
        });
        polygon.on('mouseout', () => {
          polygon.setStyle({ weight: baseWeight, opacity: baseOpacity, fillOpacity: baseFillOpacity });
        });

        polygon.bindTooltip(
          `<div style="font-family:Inter,sans-serif;padding:2px">
            <div style="font-weight:800;color:${color};font-size:11px">${z.name} (${z.id})</div>
            <div style="color:#c8e0f0;font-size:10px;margin-top:2px">
              NRW: <b>${z.nrw}%</b> • ${z.households.toLocaleString()} connections • ${(z.supply / 1_000_000).toFixed(0)} MLD
            </div>
          </div>`,
          { className: 'scada-tooltip', sticky: true }
        );

        polygon.addTo(group);
      });
    }

    // 3. TRANSMISSION & DISTRIBUTION PIPE CORRIDORS
    REALISTIC_PIPES.forEach((pipe) => {
      const isCritical = pipe.risk === 'CRITICAL';
      const isHigh = pipe.risk === 'HIGH';
      const pipeColor = isCritical ? '#ff3366' : isHigh ? '#ff6b35' : pipe.risk === 'MEDIUM' ? '#ffd700' : '#00d4ff';
      const isSelected = selectedPipeId === pipe.id;
      const isDimmed = hasSelection && !isSelected;

      const baseWeight = (pipe.diameter >= 900 ? 4.5 : pipe.diameter >= 600 ? 3.5 : 2.8) + (isSelected ? 2 : 0);
      const sleeveWeight = (pipe.diameter >= 900 ? 9 : pipe.diameter >= 600 ? 7 : 5.5) + (isSelected ? 3 : 0);
      const pipeOpacity = isDimmed ? 0.25 : 0.95;

      // Outer protective sleeve
      const outerSleeve = L.polyline(pipe.waypoints, {
        color: isSelected ? pipeColor : isLightBasemap ? '#0f172a' : '#06182a',
        weight: sleeveWeight,
        opacity: isSelected ? 0.35 : isDimmed ? 0.2 : 0.88,
        lineCap: 'round',
        lineJoin: 'round',
      });
      outerSleeve.addTo(group);

      // Inner fluid core
      const fluidCore = L.polyline(pipe.waypoints, {
        color: pipeColor,
        weight: baseWeight,
        opacity: pipeOpacity,
        lineCap: 'round',
        lineJoin: 'round',
      });
      fluidCore.addTo(group);

      // Animated fluid vectors
      if (showFlowAnimation && !isDimmed) {
        const flowPulse = L.polyline(pipe.waypoints, {
          color: '#ffffff',
          weight: isSelected ? 2 : 1.4,
          opacity: isSelected ? 0.85 : 0.6,
          dashArray: '6, 14',
          className: 'pipe-flow-pulse',
        });
        flowPulse.addTo(group);
      }

      fluidCore.on('click', (e: LeafletNS.LeafletMouseEvent) => {
        L.DomEvent.stopPropagation(e);
        onSelectPipeRef.current(pipe);
      });
      fluidCore.on('mouseover', () => {
        fluidCore.setStyle({ weight: baseWeight + 2, opacity: 1 });
      });
      fluidCore.on('mouseout', () => {
        fluidCore.setStyle({ weight: baseWeight, opacity: pipeOpacity });
      });

      fluidCore.bindTooltip(
        `<div style="font-family:Inter,sans-serif;padding:2px">
          <div style="font-weight:800;color:${pipeColor};font-size:11px">${pipe.id}: ${pipe.name}</div>
          <div style="color:#c8e0f0;font-size:10px;margin-top:2px">
            Ø${pipe.diameter}mm ${pipe.material} • <b>${pipe.flowLps} L/s</b> @ ${pipe.pressureBar} bar
          </div>
          ${
            pipe.hasLeak
              ? `<div style="color:#ff3366;font-weight:bold;font-size:10px;margin-top:2px">⚠️ Confirmed Burst: ${pipe.leakRateLpm} L/min Loss</div>`
              : ''
          }
        </div>`,
        { className: 'scada-tooltip', sticky: true }
      );

      // Active acoustic leak beacons
      if (pipe.hasLeak) {
        const leakPt = pipe.waypoints[Math.floor(pipe.waypoints.length / 2)];

        const leakIcon = L.divIcon({
          className: '',
          html: `
            <div class="relative flex items-center justify-center" style="opacity:${isDimmed ? 0.35 : 1};transition:opacity 0.2s ease;">
              <div class="absolute w-9 h-9 rounded-full bg-rose-500/30 animate-ping"></div>
              <div class="absolute w-5 h-5 rounded-full bg-rose-500/50 animate-pulse"></div>
              <div class="w-3.5 h-3.5 rounded-full bg-rose-500 border-2 border-white shadow-lg flex items-center justify-center">
                <span style="font-size:7px;color:white;font-weight:900">!</span>
              </div>
            </div>
          `,
          iconSize: [36, 36],
          iconAnchor: [18, 18],
        });

        const leakMarker = L.marker(leakPt, {
          icon: leakIcon,
          zIndexOffset: isSelected ? 700 : 400,
        }).addTo(group);

        leakMarker.on('click', (e: LeafletNS.LeafletMouseEvent) => {
          L.DomEvent.stopPropagation(e);
          onSelectPipeRef.current(pipe);
        });
        leakMarker.bindTooltip(
          `<div style="color:#ff3366;font-weight:900;font-size:11px">⚠️ UNRESOLVED PIPE BURST (${pipe.id})</div>
           <div style="font-size:10px;color:white">Loss Rate: <b>${pipe.leakRateLpm} L/min</b></div>
           <div style="font-size:9px;color:#8bb8d4">Click to inspect telemetry &amp; 3D Digital Twin</div>`,
          { className: 'scada-tooltip' }
        );
      }
    });

    // 4. HYDERABAD RESERVOIRS & MBRs (Sleek compact pill badges)
    if (showReservoirs) {
      HYDERABAD_RESERVOIRS.forEach((res) => {
        const isMbr = res.id.startsWith('MBR');
        const accent = isMbr ? '#38bdf8' : '#00d4ff';

        const reservoirIcon = L.divIcon({
          className: '',
          html: `
            <div style="
              background: rgba(2, 16, 33, 0.92);
              border: 1.5px solid ${accent};
              border-radius: 9999px;
              padding: 3px 9px;
              display: inline-flex;
              align-items: center;
              gap: 5px;
              box-shadow: 0 2px 12px rgba(0, 212, 255, 0.32), inset 0 1px 0 rgba(255,255,255,0.12);
              opacity: ${hasSelection ? 0.55 : 0.96};
              white-space: nowrap;
              transition: opacity 0.2s ease, transform 0.2s ease;
            ">
              <span style="font-size:11px;line-height:1">${isMbr ? '🛢️' : '🏛️'}</span>
              <span style="font-size:10px;font-weight:800;color:${accent};letter-spacing:0.2px">${res.shortLabel}</span>
            </div>
          `,
          iconSize: [108, 24],
          iconAnchor: [54, 12],
        });

        const marker = L.marker([res.lat, res.lng], {
          icon: reservoirIcon,
          zIndexOffset: 250,
        }).addTo(group);

        marker.bindTooltip(
          `<div style="font-weight:800;color:${accent};font-size:11px">${res.name}</div>
           <div style="font-size:10px;color:#c8e0f0">${res.sourceInfo} • Delivery Head: ${res.headBar} bar</div>`,
          { className: 'scada-tooltip' }
        );
      });
    }

    // 5. CONTROL ASSETS (Ultra-compact PRV & Booster Pump dots)
    if (showValves) {
      CONTROL_ASSETS.forEach((ca) => {
        const isPrv = ca.type === 'PRV';
        const badgeColor = isPrv ? '#ffd700' : '#00ff88';

        const icon = L.divIcon({
          className: '',
          html: `
            <div style="
              width: 22px;
              height: 22px;
              border-radius: 9999px;
              background: rgba(2, 11, 24, 0.92);
              border: 1.5px solid ${badgeColor};
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 10px;
              line-height: 1;
              box-shadow: 0 0 10px ${isPrv ? 'rgba(255,215,0,0.35)' : 'rgba(0,255,136,0.35)'};
              opacity: ${hasSelection ? 0.5 : 0.95};
              cursor: pointer;
              transition: opacity 0.2s ease;
            ">
              ${isPrv ? '⚙️' : '⚡'}
            </div>
          `,
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        });

        const marker = L.marker([ca.lat, ca.lng], {
          icon,
          zIndexOffset: 300,
        }).addTo(group);

        marker.bindTooltip(
          `<b>${ca.name} (${ca.id})</b><br>${
            isPrv
              ? `Pressure Modulation: ${ca.pressureIn} → ${ca.pressureOut} bar`
              : `Booster Capacity: ${ca.flowLps} L/s`
          }`,
          { className: 'scada-tooltip' }
        );
      });
    }

    // 6. HYDERABAD DMA ZONE NODES (Decluttered compact pills + glowing selection ring)
    zones.forEach((z) => {
      if (filterStatus !== 'ALL' && z.status !== filterStatus) return;

      const isCritical = z.status === 'CRITICAL';
      const color = isCritical ? '#ff3366' : z.status === 'WARNING' ? '#ff6b35' : '#00ff88';
      const isSelected = selectedZoneId === z.id;
      const isDimmed = hasSelection && !isSelected;
      const shortName = ZONE_SHORT_NAMES[z.id] ?? z.name.split(' ')[0];
      const nrwInt = Math.round(z.nrw);

      const zoneIcon = L.divIcon({
        className: '',
        html: `
          <div style="
            background: rgba(3, 21, 41, 0.94);
            border: ${isSelected ? '2px' : '1.5px'} solid ${color};
            border-radius: 9999px;
            padding: 3px 8px 3px 7px;
            display: inline-flex;
            align-items: center;
            gap: 5px;
            box-shadow: ${
              isSelected
                ? `0 0 0 3px ${color}40, 0 0 18px ${color}90`
                : `0 2px 10px rgba(0,0,0,0.55), 0 0 8px ${color}35`
            };
            transform: scale(${isSelected ? 1.12 : 1});
            opacity: ${isDimmed ? 0.42 : 1};
            cursor: pointer;
            white-space: nowrap;
            transition: transform 0.2s ease, opacity 0.2s ease, box-shadow 0.2s ease;
          ">
            <span style="
              width: 6px;
              height: 6px;
              border-radius: 50%;
              background: ${color};
              box-shadow: 0 0 6px ${color};
              display: inline-block;
              flex-shrink: 0;
            "></span>
            <span style="font-size:10px;font-weight:800;color:#ffffff;letter-spacing:0.1px">${shortName}</span>
            <span style="
              font-size:9px;
              font-weight:800;
              font-family:monospace;
              color:${color};
              background:${color}1f;
              padding:1px 5px;
              border-radius:9999px;
            ">${nrwInt}%</span>
          </div>
        `,
        iconSize: [120, 24],
        iconAnchor: [60, 12],
      });

      const marker = L.marker([z.lat, z.lng], {
        icon: zoneIcon,
        zIndexOffset: isSelected ? 650 : 350,
      }).addTo(group);

      marker.on('click', (e: LeafletNS.LeafletMouseEvent) => {
        L.DomEvent.stopPropagation(e);
        onSelectZoneRef.current(z);
      });

      marker.bindTooltip(
        `<div style="font-family:Inter,sans-serif;padding:2px">
          <div style="font-weight:800;color:${color};font-size:11px">${z.name} (${z.id})</div>
          <div style="color:#c8e0f0;font-size:10px;margin-top:2px">
            NRW: <b>${z.nrw}%</b> • ${z.households.toLocaleString()} connections • ${(z.supply / 1_000_000).toFixed(0)} MLD
          </div>
        </div>`,
        { className: 'scada-tooltip', direction: 'top', offset: [0, -10] }
      );
    });
  }, [
    mapReady,
    zones,
    filterStatus,
    basemap,
    showDmaBoundaries,
    showFlowAnimation,
    showValves,
    showRingMain,
    showReservoirs,
    selectedZoneId,
    selectedPipeId,
  ]);

  return (
    <div className="relative w-full h-full bg-[#020b18]">
      <div ref={mapContainerRef} className="w-full h-full" style={{ background: '#040d1a' }} />
    </div>
  );
}
