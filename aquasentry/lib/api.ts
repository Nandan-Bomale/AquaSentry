// API client & TypeScript contracts for AquaSentry backend (Hyderabad HMWSSB)
const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export async function fetchAPI<T = unknown>(endpoint: string): Promise<T | null> {
  try {
    const res = await fetch(`${BASE_URL}${endpoint}`, {
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
    });
    if (!res.ok) throw new Error(`API error: ${res.status}`);
    return (await res.json()) as T;
  } catch (err) {
    console.error('API fetch failed:', err);
    return null;
  }
}

export const api = {
  kpis: () => fetchAPI<DashboardKPIs>('/api/dashboard/kpis'),
  zones: () => fetchAPI<Zone[]>('/api/zones'),
  pipes: () => fetchAPI<PipeSegment[]>('/api/pipes'),
  reservoirs: () => fetchAPI<Reservoir[]>('/api/reservoirs'),
  alerts: () => fetchAPI<Alert[]>('/api/alerts'),
  priorityList: () => fetchAPI<PriorityItem[]>('/api/priority-list'),
  waterBalance: () => fetchAPI<WaterBalance>('/api/water-balance'),
  iwaWaterBalance: (siv = 2600.0, billedMetered = 1638.0) =>
    fetchAPI<IWAWaterBalance>(`/api/water-balance/iwa?siv=${siv}&billed_metered=${billedMetered}`),
  impactAnalytics: () => fetchAPI<ImpactAnalytics>('/api/impact-analytics'),
  meterHealth: () => fetchAPI<MeterHealth[]>('/api/meter-health'),
  flowRates: () => fetchAPI<FlowRateReading[]>('/api/flow-rates/realtime'),
  hydraulicSimulation: (targetNightPressure = 2.0, replacedKm = 250.0, amiCoveragePct = 68.4) =>
    fetchAPI<{ simulation: HydraulicSimulationPoint[] }>(
      `/api/simulation/diurnal?target_night_pressure=${targetNightPressure}&replaced_km=${replacedKm}&ami_coverage_pct=${amiCoveragePct}`
    ),
  zoneTimeseries: (zoneId: string, days = 90) =>
    fetchAPI<ZoneTimeseriesPoint[]>(`/api/zones/${zoneId}/timeseries?days=${days}`),
  zoneAnomalies: (zoneId: string) =>
    fetchAPI<ZoneAnomalyReport>(`/api/zones/${zoneId}/anomalies`),
};

/** HMWSSB District Metered Area (DMA) zone summary */
export type Zone = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  households: number;
  vulnerability: number;
  pipes_km: number;
  avg_loss_pct: number;
  status: string;
  daily_supply_L: number;
  daily_loss_L: number;
  open_tickets: number;
  last_inspection: string;
};

/** Hyderabad primary supply reservoir or Master Balancing Reservoir (MBR) */
export type Reservoir = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  source: string;
  capacity_ML: number;
};

/** Transmission / distribution pipe segment (P-101 to P-108) */
export type PipeSegment = {
  id: string;
  zone_from: string;
  zone_to: string;
  diameter_mm: number;
  material: string;
  age_years: number;
  length_km: number;
  lat1: number;
  lng1: number;
  lat2: number;
  lng2: number;
  pressure_bar: number;
  risk_score: number;
  risk_level: string;
  flow_rate_Lps: number;
  last_maintenance: string;
  has_leak_signal: boolean;
};

export type Alert = {
  id: string;
  zone: string;
  zone_id: string;
  type: string;
  severity: string;
  message: string;
  timestamp: string;
  loss_rate_Lpm: number | null;
};

export type PriorityItem = {
  rank: number;
  zone_id: string;
  zone_name: string;
  priority: string;
  total_score: number;
  loss_type: string;
  loss_confidence?: number;
  avg_loss_pct: number;
  daily_loss_L?: number;
  daily_revenue_loss_INR: number;
  annual_revenue_loss_INR: number;
  repair_cost_estimate_INR: number;
  payback_days: number;
  recommended_action: string;
  households_affected: number;
  vulnerability_level: string;
  investigation_id: string;
  assigned_team?: string;
  created_at?: string;
  scores: Record<string, number>;
  pipe_age_years: number | null;
  pipe_material: string | null;
};

/** HMWSSB network-wide KPIs (2,600 MLD System Input, ₹15.0/KL baseline tariff) */
export type DashboardKPIs = {
  system_input_ML: number;
  billed_ML: number;
  nrw_ML: number;
  nrw_pct: number;
  tariff_per_KL: number;
  open_investigations: number;
  critical_zones: number;
  alerts_today: number;
  water_recovered_ML_month: number;
  revenue_at_risk_lakh_INR: number;
  mean_response_hours: number;
  meter_completeness_pct: number;
  zones_total: number;
  pipe_network_km: number;
  avg_pressure_bar: number;
  last_updated: string;
};

export type WaterBalance = {
  system_input_L: number;
  system_input_ML?: number;
  authorised_consumption_L: number;
  billed_authorised_L: number;
  billed_metered_L?: number;
  billed_unmetered_L?: number;
  unbilled_authorised_L: number;
  water_losses_L: number;
  real_losses_L: number;
  apparent_losses_L: number;
  physical_leakage_L: number;
  meter_errors_L: number;
  unauthorised_use_L: number;
  storage_overflow_L: number;
  uarl_ML?: number;
  nrw_pct: number;
  ili: number;
  date: string;
};

export type IWAWaterBalance = {
  siv_mld: number;
  billed_metered_mld: number;
  billed_unmetered_mld: number;
  unbilled_metered_mld: number;
  unbilled_unmetered_mld: number;
  revenue_water_mld: number;
  non_revenue_water_mld: number;
  nrw_pct: number;
  authorized_consumption_mld: number;
  apparent_losses_mld: number;
  real_losses_mld: number;
  mains_leakage_mld: number;
  storage_overflow_mld: number;
  meter_errors_mld: number;
  theft_mld: number;
  uarl_mld: number;
  ili_index: number;
};

export type MeterHealth = {
  zone_id: string;
  zone_name: string;
  total_meters: number;
  active_meters: number;
  faulty_meters: number;
  delayed_reads: number;
  no_read_30d: number;
  completeness_pct: number;
  avg_read_lag_hours: number;
};

export type FlowRateReading = {
  pipe_id: string;
  flow_Lps: number;
  pressure_bar: number;
  temperature_c: number;
  timestamp: string;
  anomaly_flag: boolean;
};

export type HydraulicSimulationPoint = {
  hour: string;
  baseline_pressure: number;
  simulated_pressure: number;
  baseline_leak_lps: number;
  simulated_leak_lps: number;
  water_saved_lps: number;
};

export type ZoneTimeseriesPoint = {
  date: string;
  supply_L: number;
  billed_L: number;
  unaccounted_L: number;
  loss_pct: number;
  night_flow_Lps: number;
  anomaly: boolean;
  pressure_bar: number;
};

export type ZoneAnomalyReport = {
  zone_id: string;
  total_days: number;
  anomalies_detected: number;
  anomaly_rate: number;
  anomalies: Array<ZoneTimeseriesPoint & { anomaly_predicted?: boolean; anomaly_score?: number }>;
  time_series: ZoneTimeseriesPoint[];
  model: string;
  precision_estimate: number;
  recall_estimate: number;
};

export type ImpactAnalytics = {
  monthly: Array<{
    month: string;
    nrw_pct: number;
    supply_ML: number;
    water_recovered_ML: number;
    revenue_saved_lakh: number;
    interventions: number;
    mean_response_hours: number;
    complaints_resolved: number;
  }>;
  total_water_recovered_ML: number;
  total_revenue_saved_lakh: number;
  total_interventions: number;
  nrw_reduction_pct_points: number;
  avg_response_time_improvement_hrs: number;
  vulnerable_zones_addressed: number;
};
