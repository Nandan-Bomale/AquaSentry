"""
AquaSentry Backend - FastAPI Server
AI-powered Water Intelligence & Infrastructure Optimisation (Hyderabad - HMWSSB)
MANTHAN 2.0 | Challenge 06
"""

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
import asyncio
import json
import random
import math
from datetime import datetime, timedelta
from typing import List, Dict
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
import pandas as pd
import uvicorn
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="AquaSentry API — Hyderabad HMWSSB",
    description="AI-powered Water Intelligence & Infrastructure Optimisation for HMWSSB",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── HYDERABAD HMWSSB CANONICAL NETWORK DATA ──────────────────────────────────

# 8 District Metered Areas (DMAs) totaling 1,440,000 households and 12,304 km pipes
ZONES = [
    {"id": "Z-001", "name": "Charminar (Old City)",         "lat": 17.3616, "lng": 78.4747, "households": 168000, "vulnerability": 0.80, "pipes_km": 1420},
    {"id": "Z-002", "name": "Asifnagar & Tolichowki",       "lat": 17.3940, "lng": 78.4350, "households": 154000, "vulnerability": 0.65, "pipes_km": 1310},
    {"id": "Z-003", "name": "Secunderabad & Marredpally",   "lat": 17.4399, "lng": 78.4983, "households": 182000, "vulnerability": 0.45, "pipes_km": 1580},
    {"id": "Z-004", "name": "Kukatpally & Moosapet",        "lat": 17.4849, "lng": 78.4138, "households": 215000, "vulnerability": 0.50, "pipes_km": 1790},
    {"id": "Z-005", "name": "Khairatabad & Banjara Hills",  "lat": 17.4150, "lng": 78.4480, "households": 145000, "vulnerability": 0.25, "pipes_km": 1240},
    {"id": "Z-006", "name": "Serilingampally (HITEC City)", "lat": 17.4416, "lng": 78.3826, "households": 205000, "vulnerability": 0.20, "pipes_km": 1860},
    {"id": "Z-007", "name": "L.B. Nagar & Sahebnagar",      "lat": 17.3412, "lng": 78.5506, "households": 196000, "vulnerability": 0.55, "pipes_km": 1620},
    {"id": "Z-008", "name": "Malkajgiri & Uppal",           "lat": 17.4478, "lng": 78.5263, "households": 175000, "vulnerability": 0.40, "pipes_km": 1484},
]

RESERVOIRS = [
    {"id": "RES-01", "name": "Osmansagar (Gandipet)",            "lat": 17.3833, "lng": 78.3000, "source": "Musi Tributary",  "capacity_ML": 110500},
    {"id": "RES-02", "name": "Himayatsagar",                     "lat": 17.3000, "lng": 78.3500, "source": "Esi Tributary",   "capacity_ML": 84100},
    {"id": "RES-03", "name": "Shamirpet / Ghanpur Godavari MBR", "lat": 17.5951, "lng": 78.5744, "source": "Godavari Phase",  "capacity_ML": 780},
    {"id": "RES-04", "name": "Sahebnagar Krishna MBR",           "lat": 17.3170, "lng": 78.5577, "source": "Krishna Phase",   "capacity_ML": 920},
]

PIPE_SEGMENTS = [
    {"id": "P-101", "zone_from": "Z-002", "zone_to": "Z-005", "diameter_mm": 900,  "material": "Cast Iron",    "age_years": 48, "length_km": 4.8,  "lat1": 17.3940, "lng1": 78.4350, "lat2": 17.4150, "lng2": 78.4480, "pressure_bar": 3.1},
    {"id": "P-102", "zone_from": "Z-004", "zone_to": "Z-006", "diameter_mm": 1000, "material": "Mild Steel",   "age_years": 28, "length_km": 6.4,  "lat1": 17.4849, "lng1": 78.4138, "lat2": 17.4416, "lng2": 78.3826, "pressure_bar": 3.5},
    {"id": "P-103", "zone_from": "Z-001", "zone_to": "Z-002", "diameter_mm": 450,  "material": "Asbestos",     "age_years": 56, "length_km": 5.6,  "lat1": 17.3616, "lng1": 78.4747, "lat2": 17.3940, "lng2": 78.4350, "pressure_bar": 2.3},
    {"id": "P-104", "zone_from": "Z-007", "zone_to": "Z-001", "diameter_mm": 1200, "material": "Ductile Iron", "age_years": 18, "length_km": 8.9,  "lat1": 17.3412, "lng1": 78.5506, "lat2": 17.3616, "lng2": 78.4747, "pressure_bar": 3.8},
    {"id": "P-105", "zone_from": "Z-003", "zone_to": "Z-008", "diameter_mm": 800,  "material": "Cast Iron",    "age_years": 38, "length_km": 4.1,  "lat1": 17.4399, "lng1": 78.4983, "lat2": 17.4478, "lng2": 78.5263, "pressure_bar": 2.9},
    {"id": "P-106", "zone_from": "Z-005", "zone_to": "Z-003", "diameter_mm": 600,  "material": "Ductile Iron", "age_years": 16, "length_km": 6.2,  "lat1": 17.4150, "lng1": 78.4480, "lat2": 17.4399, "lng2": 78.4983, "pressure_bar": 3.2},
    {"id": "P-107", "zone_from": "Z-006", "zone_to": "Z-005", "diameter_mm": 750,  "material": "HDPE",         "age_years": 6,  "length_km": 7.5,  "lat1": 17.4416, "lng1": 78.3826, "lat2": 17.4150, "lng2": 78.4480, "pressure_bar": 3.9},
    {"id": "P-108", "zone_from": "Z-008", "zone_to": "Z-007", "diameter_mm": 350,  "material": "PVC",          "age_years": 14, "length_km": 12.1, "lat1": 17.4478, "lng1": 78.5263, "lat2": 17.3412, "lng2": 78.5506, "pressure_bar": 2.7},
]

TOTAL_HOUSEHOLDS = sum(z["households"] for z in ZONES)  # 1,440,000
HMWSSB_SIV_MLD = 2600.0
HMWSSB_TARIFF_INR_PER_KL = 15.0

MATERIAL_RISK = {
    "Asbestos": 1.0,
    "Cast Iron": 0.75,
    "PSC": 0.65,
    "Ductile Iron": 0.5,
    "Mild Steel": 0.4,
    "PVC": 0.3,
    "HDPE": 0.1,
}


def zone_daily_supply_L(zone: Dict) -> float:
    """Allocate HMWSSB 2,600 MLD system input proportionally by DMA households."""
    return (HMWSSB_SIV_MLD * 1_000_000) * (zone["households"] / TOTAL_HOUSEHOLDS)


def generate_time_series(zone_id: str, days: int = 90) -> List[Dict]:
    """Generate realistic daily HMWSSB DMA water balance time series."""
    np.random.seed(hash(zone_id) % 10000)
    zone = next(z for z in ZONES if z["id"] == zone_id)
    base_supply = zone_daily_supply_L(zone)
    base_loss = 0.10 + zone["vulnerability"] * 0.425  # 18.5% - 44.0% matching ~35% NRW
    series = []

    for i in range(days):
        date = datetime.now() - timedelta(days=days - i)
        seasonal = 1.0 + 0.08 * math.sin(2 * math.pi * i / 365)
        dow = date.weekday()
        weekly = 1.04 if dow < 5 else 0.92

        supply = base_supply * seasonal * weekly * np.random.uniform(0.96, 1.04)

        anomaly_flag = False
        loss_pct = base_loss

        # Leak events on Z-001 (Charminar), Z-002 (Asifnagar), Z-004 (Kukatpally)
        if (i in [15, 16, 17] or (days >= 90 and i in [72, 73, 74])) and zone_id in ["Z-001", "Z-002", "Z-004"]:
            loss_pct = min(0.56, base_loss + 0.16)
            anomaly_flag = True
        # Meter fault clusters on Z-003 (Secunderabad) and Z-007 (L.B. Nagar)
        elif (i in [22, 23] or (days >= 90 and i in [40, 41, 80, 81])) and zone_id in ["Z-003", "Z-007"]:
            loss_pct = min(0.48, base_loss + 0.12)
            anomaly_flag = True

        billed = supply * (1.0 - loss_pct) * np.random.uniform(0.97, 1.03)

        # Minimum Night Flow (2-4 AM) elevated during bursts
        night_flow_rate = 18.5 if anomaly_flag else 5.2
        night_flow_rate += np.random.uniform(-0.6, 0.6)

        pressure_dip = -0.45 if anomaly_flag else 0.0
        pressure = 2.6 + (1.0 - zone["vulnerability"]) * 0.7 + pressure_dip + np.random.uniform(-0.15, 0.15)

        series.append({
            "date": date.strftime("%Y-%m-%d"),
            "supply_L": round(supply),
            "billed_L": round(billed),
            "unaccounted_L": round(supply - billed),
            "loss_pct": round(loss_pct * 100, 1),
            "night_flow_Lps": round(night_flow_rate, 2),
            "anomaly": anomaly_flag,
            "pressure_bar": round(pressure, 2),
        })
    return series


def run_isolation_forest(zone_id: str) -> Dict:
    """Run Isolation Forest multivariate anomaly detection on DMA telemetry."""
    series = generate_time_series(zone_id, 90)
    df = pd.DataFrame(series)

    features = df[["supply_L", "billed_L", "loss_pct", "night_flow_Lps", "pressure_bar"]].values
    scaler = StandardScaler()
    X = scaler.fit_transform(features)

    model = IsolationForest(contamination=0.1, random_state=42, n_estimators=100)
    scores = model.fit_predict(X)
    anomaly_scores = model.score_samples(X)

    df["anomaly_predicted"] = scores == -1
    df["anomaly_score"] = anomaly_scores

    anomalies = df[df["anomaly_predicted"]].to_dict("records")

    return {
        "zone_id": zone_id,
        "total_days": len(df),
        "anomalies_detected": int(df["anomaly_predicted"].sum()),
        "anomaly_rate": round(float(df["anomaly_predicted"].mean()) * 100, 1),
        "anomalies": anomalies[:10],
        "time_series": series[-30:],
        "model": "Isolation Forest",
        "precision_estimate": 0.84,
        "recall_estimate": 0.81,
    }


def calculate_repair_priority(zone: Dict) -> Dict:
    """Equity-weighted multi-factor repair prioritisation engine for HMWSSB DMAs."""
    series = generate_time_series(zone["id"], 30)
    df = pd.DataFrame(series)

    avg_loss_pct = float(df["loss_pct"].mean())
    avg_supply = float(df["supply_L"].mean())
    daily_loss_L = avg_supply * avg_loss_pct / 100.0

    # 1. Volume loss score (0-25), scaled for Hyderabad ~300-400 MLD per-DMA supply
    vol_score = min(25.0, daily_loss_L / 140_000_000 * 25.0)

    # 2. Infrastructure risk score (0-25)
    pipe = next((p for p in PIPE_SEGMENTS if p["zone_from"] == zone["id"] or p["zone_to"] == zone["id"]), None)
    age_risk = min(1.0, (pipe["age_years"] if pipe else 25) / 60.0)
    material_risk = MATERIAL_RISK.get(pipe["material"] if pipe else "Cast Iron", 0.5)
    infra_score = (age_risk * 0.6 + material_risk * 0.4) * 25.0

    # 3. Community vulnerability (0-20)
    vuln_score = zone["vulnerability"] * 20.0

    # 4. Anomaly confidence (0-15)
    anomaly_score = 15.0 if avg_loss_pct > 30.0 else (avg_loss_pct / 30.0) * 15.0

    # 5. Response urgency (0-15)
    urgency = 15.0 if avg_loss_pct > 35.0 else 10.0 if avg_loss_pct > 25.0 else 5.0

    total_score = vol_score + infra_score + vuln_score + anomaly_score + urgency

    if avg_loss_pct > 35.0:
        loss_type = "Physical Leak"
        loss_confidence = 0.81
    elif avg_loss_pct > 24.0:
        loss_type = "Mixed (Leak + Meter Fault)"
        loss_confidence = 0.68
    else:
        loss_type = "Meter Inaccuracy / Data Gap"
        loss_confidence = 0.74

    daily_revenue_loss = (daily_loss_L / 1000.0) * HMWSSB_TARIFF_INR_PER_KL
    annual_revenue_loss = daily_revenue_loss * 365.0
    repair_cost = random.uniform(450_000, 2_800_000)
    payback_days = max(1, round(repair_cost / daily_revenue_loss)) if daily_revenue_loss > 0 else 999

    priority = "CRITICAL" if total_score > 68 else "HIGH" if total_score > 52 else "MEDIUM" if total_score > 36 else "LOW"

    return {
        "zone_id": zone["id"],
        "zone_name": zone["name"],
        "priority": priority,
        "total_score": round(total_score, 1),
        "scores": {
            "volume_loss": round(vol_score, 1),
            "infrastructure_risk": round(infra_score, 1),
            "community_vulnerability": round(vuln_score, 1),
            "anomaly_confidence": round(anomaly_score, 1),
            "urgency": round(urgency, 1),
        },
        "loss_type": loss_type,
        "loss_confidence": loss_confidence,
        "avg_loss_pct": round(avg_loss_pct, 1),
        "daily_loss_L": round(daily_loss_L),
        "daily_revenue_loss_INR": round(daily_revenue_loss),
        "annual_revenue_loss_INR": round(annual_revenue_loss),
        "repair_cost_estimate_INR": round(repair_cost),
        "payback_days": payback_days,
        "recommended_action": f"Inspect trunk/distribution segment in {zone['name']} — {loss_type}",
        "households_affected": zone["households"],
        "vulnerability_level": "High" if zone["vulnerability"] > 0.5 else "Medium" if zone["vulnerability"] > 0.3 else "Low",
        "pipe_age_years": pipe["age_years"] if pipe else None,
        "pipe_material": pipe["material"] if pipe else None,
    }


# ─── API ENDPOINTS ────────────────────────────────────────────────────────────

@app.get("/api/health")
def health():
    return {"status": "ok", "version": "2.0.0", "platform": "AquaSentry", "utility": "HMWSSB Hyderabad"}


@app.get("/api/reservoirs")
def get_reservoirs():
    """Major Hyderabad supply sources and Master Balancing Reservoirs (MBRs)."""
    return RESERVOIRS


@app.get("/api/dashboard/kpis")
def get_dashboard_kpis():
    """Main HMWSSB dashboard KPIs (2,600 MLD baseline, 35% NRW)."""
    system_input_ML = 2600.0
    billed_ML = 1690.0
    nrw_ML = 910.0
    nrw_pct = 35.0
    tariff_per_KL = HMWSSB_TARIFF_INR_PER_KL

    return {
        "system_input_ML": system_input_ML,
        "billed_ML": billed_ML,
        "nrw_ML": nrw_ML,
        "nrw_pct": nrw_pct,
        "tariff_per_KL": tariff_per_KL,
        "open_investigations": 8,
        "critical_zones": 3,
        "alerts_today": 18,
        "water_recovered_ML_month": 148.5,
        "revenue_at_risk_lakh_INR": round(nrw_ML * 1000.0 * tariff_per_KL * 365.0 / 100_000.0, 1),
        "mean_response_hours": 16.8,
        "meter_completeness_pct": 68.4,
        "zones_total": len(ZONES),
        "pipe_network_km": 12304,
        "avg_pressure_bar": 2.95,
        "last_updated": datetime.now().isoformat(),
    }


@app.get("/api/zones")
def get_zones():
    """Hyderabad DMA zone data with live metrics."""
    result = []
    for zone in ZONES:
        series = generate_time_series(zone["id"], 30)
        df = pd.DataFrame(series)
        avg_loss = float(df["loss_pct"].mean())
        daily_supply = zone_daily_supply_L(zone)

        result.append({
            **zone,
            "avg_loss_pct": round(avg_loss, 1),
            "status": "CRITICAL" if avg_loss > 35 else "WARNING" if avg_loss > 24 else "NORMAL",
            "daily_supply_L": round(daily_supply),
            "daily_loss_L": round(daily_supply * avg_loss / 100.0),
            "open_tickets": random.randint(1, 6),
            "last_inspection": (datetime.now() - timedelta(days=random.randint(5, 45))).strftime("%Y-%m-%d"),
        })
    return result


@app.get("/api/pipes")
def get_pipes():
    """Hyderabad trunk and distribution pipe segments with structural risk scoring."""
    result = []
    for pipe in PIPE_SEGMENTS:
        age_factor = min(1.0, pipe["age_years"] / 60.0)
        mat_risk = MATERIAL_RISK.get(pipe["material"], 0.5)
        risk_score = (age_factor * 0.6 + mat_risk * 0.4) * 100.0
        flow_rate = round(
            (pipe["diameter_mm"] / 1000.0) * math.pi * ((pipe["diameter_mm"] / 2000.0) ** 2) * pipe["pressure_bar"] * 0.6 * 1000.0,
            1,
        )

        result.append({
            **pipe,
            "risk_score": round(risk_score, 1),
            "risk_level": "HIGH" if risk_score > 65 else "MEDIUM" if risk_score > 40 else "LOW",
            "flow_rate_Lps": round(abs(flow_rate) + random.uniform(-2.0, 2.0), 1),
            "last_maintenance": (datetime.now() - timedelta(days=random.randint(30, 420))).strftime("%Y-%m-%d"),
            "has_leak_signal": pipe["id"] in ["P-101", "P-102", "P-103"] or (risk_score > 60 and random.random() > 0.4),
        })
    return result


@app.get("/api/zones/{zone_id}/timeseries")
def get_zone_timeseries(zone_id: str, days: int = 90):
    return generate_time_series(zone_id, days)


@app.get("/api/zones/{zone_id}/anomalies")
def get_zone_anomalies(zone_id: str):
    return run_isolation_forest(zone_id)


@app.get("/api/priority-list")
def get_priority_list():
    """AI-ranked repair priority worklist across HMWSSB DMAs."""
    priorities = [calculate_repair_priority(z) for z in ZONES]
    priorities.sort(key=lambda x: x["total_score"], reverse=True)
    for i, p in enumerate(priorities):
        p["rank"] = i + 1
        p["investigation_id"] = f"INV-{2026100 + i}"
        p["assigned_team"] = f"HMWSSB-Team-{chr(65 + i)}"
        p["created_at"] = (datetime.now() - timedelta(hours=random.randint(1, 72))).isoformat()
    return priorities


@app.get("/api/water-balance")
def get_water_balance():
    """System-level HMWSSB water balance (2,600 MLD Sankey data)."""
    system_input_mld = 2600.0
    system_input_L = int(system_input_mld * 1_000_000)

    billed_metered_L = 1_638_000_000
    billed_unmetered_L = 52_000_000
    unbilled_metered_L = 39_000_000
    unbilled_unmetered_L = 65_000_000

    billed_authorised_L = billed_metered_L + billed_unmetered_L          # 1,690 MLD (65.0%)
    unbilled_authorised_L = unbilled_metered_L + unbilled_unmetered_L    # 104 MLD (4.0%)
    authorised_consumption_L = billed_authorised_L + unbilled_authorised_L  # 1,794 MLD (69.0%)

    meter_errors_L = 182_000_000
    theft_L = 104_000_000
    apparent_losses_L = meter_errors_L + theft_L                         # 286 MLD (11.0%)

    storage_overflow_L = 39_000_000
    real_losses_L = 520_000_000                                          # 520 MLD (20.0%)
    physical_leakage_L = real_losses_L - storage_overflow_L              # 481 MLD
    water_losses_L = real_losses_L + apparent_losses_L                   # 806 MLD (31.0%)

    return {
        "system_input_L": system_input_L,
        "system_input_ML": system_input_mld,
        "authorised_consumption_L": authorised_consumption_L,
        "billed_authorised_L": billed_authorised_L,
        "billed_metered_L": billed_metered_L,
        "billed_unmetered_L": billed_unmetered_L,
        "unbilled_authorised_L": unbilled_authorised_L,
        "water_losses_L": water_losses_L,
        "real_losses_L": real_losses_L,
        "apparent_losses_L": apparent_losses_L,
        "physical_leakage_L": physical_leakage_L,
        "meter_errors_L": meter_errors_L,
        "unauthorised_use_L": theft_L,
        "storage_overflow_L": storage_overflow_L,
        "uarl_ML": 115.0,
        "nrw_pct": 35.0,
        "ili": 4.52,
        "date": datetime.now().strftime("%Y-%m-%d"),
    }


@app.get("/api/alerts")
def get_alerts():
    """Active HMWSSB Hyderabad SCADA & acoustic alerts."""
    return [
        {
            "id": "ALT-001",
            "zone": "Asifnagar & Tolichowki",
            "zone_id": "Z-002",
            "type": "LEAK_SIGNAL",
            "severity": "CRITICAL",
            "message": "P-101 900mm Cast Iron feeder burst — night flow 3.4× above baseline along Osmansagar conduit",
            "timestamp": (datetime.now() - timedelta(minutes=10)).isoformat(),
            "loss_rate_Lpm": 680,
        },
        {
            "id": "ALT-002",
            "zone": "Kukatpally & Moosapet",
            "zone_id": "Z-004",
            "type": "LEAK_SIGNAL",
            "severity": "CRITICAL",
            "message": "P-102 1000mm transmission main burst near Moosapet junction — acoustic spike 74 dB",
            "timestamp": (datetime.now() - timedelta(minutes=28)).isoformat(),
            "loss_rate_Lpm": 520,
        },
        {
            "id": "ALT-003",
            "zone": "Charminar (Old City)",
            "zone_id": "Z-001",
            "type": "LEAK_SIGNAL",
            "severity": "HIGH",
            "message": "P-103 450mm legacy AC main leak detected — high community vulnerability zone",
            "timestamp": (datetime.now() - timedelta(hours=1, minutes=15)).isoformat(),
            "loss_rate_Lpm": 390,
        },
        {
            "id": "ALT-004",
            "zone": "Secunderabad & Marredpally",
            "zone_id": "Z-003",
            "type": "METER_FAULT",
            "severity": "HIGH",
            "message": "Zero-read CAN smart meter cluster (38 endpoints) — billing gap 185,000 L/day",
            "timestamp": (datetime.now() - timedelta(hours=3)).isoformat(),
            "loss_rate_Lpm": None,
        },
        {
            "id": "ALT-005",
            "zone": "Khairatabad & Banjara Hills",
            "zone_id": "Z-005",
            "type": "PRESSURE_DROP",
            "severity": "MEDIUM",
            "message": "Mugdha Reservoir feeder pressure dropped 0.7 bar in 90 min — inspect PRV-05",
            "timestamp": (datetime.now() - timedelta(hours=5)).isoformat(),
            "loss_rate_Lpm": 210,
        },
        {
            "id": "ALT-006",
            "zone": "L.B. Nagar & Sahebnagar",
            "zone_id": "Z-007",
            "type": "NRW_SPIKE",
            "severity": "MEDIUM",
            "message": "Sahebnagar Krishna MBR diurnal outflow spike (+28% above 14-day MNF envelope)",
            "timestamp": (datetime.now() - timedelta(hours=9)).isoformat(),
            "loss_rate_Lpm": 260,
        },
    ]


@app.get("/api/impact-analytics")
def get_impact_analytics():
    """HMWSSB impact tracking — water recovered, revenue savings at ₹15/KL, equity metrics."""
    months = []
    base_nrw = 40.5
    for i in range(12):
        date = datetime.now() - timedelta(days=330 - i * 30)
        nrw = base_nrw - i * 0.5 + random.uniform(-0.4, 0.4)
        supply_ML = 2600.0 + random.uniform(-45.0, 45.0)
        water_recovered = 16.5 + i * 12.0 + random.uniform(-2.0, 2.0)
        months.append({
            "month": date.strftime("%b %Y"),
            "nrw_pct": round(nrw, 1),
            "supply_ML": round(supply_ML, 1),
            "water_recovered_ML": round(water_recovered, 1),
            "revenue_saved_lakh": round(water_recovered * 1000.0 * HMWSSB_TARIFF_INR_PER_KL / 100_000.0, 2),
            "interventions": random.randint(8, 20),
            "mean_response_hours": round(42.0 - i * 2.3 + random.uniform(-1.5, 1.5), 1),
            "complaints_resolved": random.randint(45, 140),
        })
    return {
        "monthly": months,
        "total_water_recovered_ML": 148.5,
        "total_revenue_saved_lakh": round(148.5 * 1000.0 * HMWSSB_TARIFF_INR_PER_KL * 12 / 100_000.0, 1),
        "total_interventions": 164,
        "nrw_reduction_pct_points": 5.5,
        "avg_response_time_improvement_hrs": 25.2,
        "vulnerable_zones_addressed": 4,
    }


@app.get("/api/meter-health")
def get_meter_health():
    """Meter data quality and CAG-aligned AMI completeness metrics across HMWSSB DMAs."""
    result = []
    for zone in ZONES:
        total_meters = zone["households"]
        active = round(total_meters * random.uniform(0.60, 0.77))
        faulty = round((total_meters - active) * random.uniform(0.32, 0.48))
        delayed = round((total_meters - active - faulty) * random.uniform(0.35, 0.55))
        no_read = max(0, total_meters - active - faulty - delayed)

        result.append({
            "zone_id": zone["id"],
            "zone_name": zone["name"],
            "total_meters": total_meters,
            "active_meters": active,
            "faulty_meters": faulty,
            "delayed_reads": delayed,
            "no_read_30d": no_read,
            "completeness_pct": round(active / total_meters * 100.0, 1),
            "avg_read_lag_hours": round(random.uniform(4.0, 46.0), 1),
        })
    return result


@app.get("/api/flow-rates/realtime")
def get_realtime_flow():
    """Simulated real-time SCADA flow rates across P-101 to P-108."""
    result = []
    for pipe in PIPE_SEGMENTS:
        base_flow = pipe["diameter_mm"] * 0.45
        anomaly = pipe["id"] in ["P-101", "P-102", "P-103"]
        flow = base_flow * (1.35 if anomaly else 1.0) + random.uniform(-6.0, 6.0)
        result.append({
            "pipe_id": pipe["id"],
            "flow_Lps": round(max(0.0, flow), 2),
            "pressure_bar": round(pipe["pressure_bar"] + (-0.35 if anomaly else 0.0) + random.uniform(-0.1, 0.1), 2),
            "temperature_c": round(26.0 + random.uniform(-2.0, 2.0), 1),
            "timestamp": datetime.now().isoformat(),
            "anomaly_flag": anomaly,
        })
    return result


@app.get("/api/simulation/diurnal")
def get_hydraulic_simulation(target_night_pressure: float = 2.0, replaced_km: float = 250.0, ami_coverage_pct: float = 68.4):
    """24-hour diurnal pressure and leak curve simulation using FAVAD equations (2,600 MLD scale)."""
    hours_data = []
    for h in range(24):
        is_night = 1 <= h <= 5
        is_peak = (6 <= h <= 9) or (18 <= h <= 21)
        base_pressure = 3.6 if is_night else (2.2 if is_peak else 2.8)
        # 520 MLD real loss baseline ≈ 6,018.5 L/s across the 12,304 km network
        base_leak = 6018.5 * math.pow(base_pressure / 2.8, 1.15)

        sim_pressure = target_night_pressure if is_night else base_pressure
        sim_leak = base_leak * math.pow(max(0.5, target_night_pressure) / base_pressure, 1.15) if is_night else base_leak
        sim_leak *= max(0.35, 1.0 - min(0.45, (replaced_km / 1230.4) * 0.45))
        sim_leak *= max(0.65, 1.0 - (min(100.0, max(0.0, ami_coverage_pct)) / 100.0) * 0.22)

        hours_data.append({
            "hour": f"{h:02d}:00",
            "baseline_pressure": round(base_pressure, 2),
            "simulated_pressure": round(sim_pressure, 2),
            "baseline_leak_lps": round(base_leak, 1),
            "simulated_leak_lps": round(sim_leak, 1),
            "water_saved_lps": round(max(0.0, base_leak - sim_leak), 1),
        })
    return {"simulation": hours_data}


@app.get("/api/water-balance/iwa")
def get_iwa_water_balance(siv: float = 2600.0, billed_metered: float = 1638.0):
    """IWA / AWWA M36 standard water balance decomposition (HMWSSB 2,600 MLD baseline)."""
    billed_unmetered = 52.0
    unbilled_metered = 39.0
    unbilled_unmetered = 65.0
    meter_errors = 182.0
    theft = 104.0
    storage_overflow = 39.0
    uarl = 115.0

    auth_consumption = billed_metered + billed_unmetered + unbilled_metered + unbilled_unmetered
    revenue_water = billed_metered + billed_unmetered
    nrw = max(0.0, siv - revenue_water)
    apparent_loss = meter_errors + theft
    real_loss = max(0.0, siv - auth_consumption - apparent_loss)
    mains_leakage = max(0.0, real_loss - storage_overflow)

    return {
        "siv_mld": siv,
        "billed_metered_mld": round(billed_metered, 2),
        "billed_unmetered_mld": billed_unmetered,
        "unbilled_metered_mld": unbilled_metered,
        "unbilled_unmetered_mld": unbilled_unmetered,
        "revenue_water_mld": round(revenue_water, 2),
        "non_revenue_water_mld": round(nrw, 2),
        "nrw_pct": round((nrw / siv) * 100.0, 1) if siv > 0 else 0.0,
        "authorized_consumption_mld": round(auth_consumption, 2),
        "apparent_losses_mld": round(apparent_loss, 2),
        "real_losses_mld": round(real_loss, 2),
        "mains_leakage_mld": round(mains_leakage, 2),
        "storage_overflow_mld": storage_overflow,
        "meter_errors_mld": meter_errors,
        "theft_mld": theft,
        "uarl_mld": uarl,
        "ili_index": round(real_loss / uarl, 2),
    }


class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except Exception:
                pass


manager = ConnectionManager()


@app.websocket("/ws/live")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            data = {
                "type": "flow_update",
                "timestamp": datetime.now().isoformat(),
                "flow_rates": get_realtime_flow(),
                "nrw_live": round(35.0 + random.uniform(-0.5, 0.5), 1),
                "active_alerts": len(get_alerts()),
            }
            await websocket.send_text(json.dumps(data))
            await asyncio.sleep(2)
    except WebSocketDisconnect:
        manager.disconnect(websocket)


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)
