# 🌊 AquaSentry: AI-Powered Water Intelligence & Infrastructure Optimisation

[![Hackathon](https://img.shields.io/badge/MANTHAN%202.0-Challenge%2006%3A%20Water%20Loss-00d4ff.svg)](https://github.com/Nandan-Bomale/AquaSentry)
[![Next.js](https://img.shields.io/badge/Next.js-16%20(Turbopack)-0080ff.svg)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Python%203.11-00ff88.svg)](https://fastapi.tiangolo.com/)
[![Scikit--Learn](https://img.shields.io/badge/Scikit--Learn-Isolation%20Forest%20ML-ff6b35.svg)](https://scikit-learn.org/)
[![GIS](https://img.shields.io/badge/Leaflet-ESRI%20Dark%20Canvas-ffd700.svg)](https://leafletjs.com/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> **"Every drop accounted for. Every decision optimised. Every community considered."**

---

## 📌 Executive Summary & Problem Context

In Hyderabad's municipal water distribution network managed by the **Hyderabad Metropolitan Water Supply and Sewerage Board (HMWSSB)**, approximately **2,600 Million Litres per Day (MLD)** of treated drinking water enter a **12,304 km** distribution grid serving **1,440,000 households**. Yet roughly **35% (910 MLD) is lost as Non-Revenue Water (NRW)** before reaching a billed tap.

Findings from the **Comptroller and Auditor General (CAG) Performance Audit of HMWSSB** and HMWSSB operational benchmarks highlight persistent structural gaps:
- **Invisible Physical Real Losses (520 MLD / 20.0%):** Aging Asbestos Cement and Cast Iron mains across older DMAs (such as Charminar and Asifnagar) leak silently underground at elevated night pressures.
- **Metering & Apparent Losses (286 MLD / 11.0%):** Partial consumer metering completeness (**68.4%** baseline improving via AMI rollout), zero-read clusters, and unauthorised draw contribute heavily to unbilled water.
- **Complaint-Led Equity Bias:** Reactive repairs often prioritise high-complaint affluent corridors (e.g., Banjara Hills, HITEC City) while high-vulnerability wards endure chronic supply losses.
- **Data Fragmentation:** Supply telemetry from major sources (**Osmansagar, Himayatsagar, Godavari & Krishna MBRs**), pressure nodes, and billing ledgers operate in disconnected silos.

**AquaSentry** is an end-to-end **Enterprise Water SCADA & Digital Twin Intelligence Platform** built for HMWSSB that combines **unsupervised machine learning**, **IWA M36 water audits**, and **hydrodynamic physics** to convert invisible water loss into financially prioritised, equity-weighted repair actions.

---

## 🚀 Key Modules & Platform Capabilities

| Module | Route | Highlights |
|---|---|---|
| **Operations Overview** | `/dashboard` | Live SCADA overview for Hyderabad's 2,600 MLD grid: 8 KPI scorecards (1,690 MLD billed, 910 MLD NRW, ₹15.0/KL tariff baseline), 30-day supply vs billed charts, and live AI alarm stream. |
| **GIS Pipeline Network Map** | `/map` | Leaflet GIS cartography across 8 HMWSSB DMAs (**12,304 km** network) and 4 primary reservoirs/MBRs (**Osmansagar, Himayatsagar, Shamirpet/Ghanpur Godavari MBR, Sahebnagar Krishna MBR**) with animated flow pulses and acoustic leak beacons. |
| **3D Pipe Digital Twin** | `/digital-twin` | **Hydrodynamic cross-section**: Hagen-Poiseuille parabolic velocity streamlines, internal tuberculation corrosion crust, ultrasonic wall thickness NDT, and real-time acoustic FFT spectrum analyzer (with Web Audio leak hydrophone sound). |
| **AI Anomaly Detection** | `/anomalies` | Scikit-learn **Isolation Forest** model evaluating Minimum Night Flow (MNF), pressure dips, and multi-class loss categorisation across Charminar, Asifnagar, Kukatpally, Secunderabad, and L.B. Nagar DMAs. |
| **IWA Standard Water Balance** | `/water-balance` | Official **IWA / AWWA M36** standard balance matrix decomposing **2,600 MLD** System Input into Revenue Water (**1,690 MLD / 65.0%**), Unbilled Authorised (**104 MLD / 4.0%**), Apparent Losses (**286 MLD / 11.0%**), and Real Physical Losses (**520 MLD / 20.0%**) + ILI calculator (**4.52**). |
| **Repair Prioritisation** | `/priority` | 100-point multi-factor rank integrating Volume Loss (25), Infrastructure Risk (25), **Community Vulnerability (20)**, Anomaly Confidence (15), and Urgency (15) using HMWSSB ₹15.0/KL tariff payback economics. |
| **Field Crew Dispatch** | `/field-dispatch` | **Human-in-the-Loop Ground Verification terminal**: GPS team dispatch (`HMWSSB-Team-A..H`), hydrophone acoustic dB input, excavation depth logs, and active learning feedback loop. |
| **Hydraulic Sandbox** | `/simulation` | 24-hour diurnal FAVAD pressure-leak simulator ($Q_{leak} = C \cdot P^{1.15}$) calibrated to Hyderabad's **3.6 bar** baseline night pressure and 2,600 MLD network scale. |
| **Impact & ESG Analytics** | `/impact` | **148.5 ML/month** verified water recovered, revenue protection at ₹15.0/KL, response-time reduction (42 hr → 16.8 hr), and high-vulnerability DMA equity tracking. |
| **Meter Health & QA** | `/data-quality` | CAG-aligned metering audit tracking **68.4%** active meter completeness, zero-read CAN clusters, telemetry ingestion lag, and billing reconciliation. |

---

## 🗺️ Canonical HMWSSB Network Coverage (8 DMAs & 4 Reservoirs/MBRs)

| DMA ID | Zone Name | Households | Network (km) | Vulnerability | Primary Water Sources / MBRs |
|---|---|---|---|---|---|
| `Z-001` | Charminar (Old City) | 168,000 | 1,420 km | 0.80 (High) | Osmansagar (Gandipet) & Himayatsagar |
| `Z-002` | Asifnagar & Tolichowki | 154,000 | 1,310 km | 0.65 (High) | Osmansagar (Gandipet) |
| `Z-003` | Secunderabad & Marredpally | 182,000 | 1,580 km | 0.45 (Medium) | Shamirpet / Ghanpur Godavari MBR |
| `Z-004` | Kukatpally & Moosapet | 215,000 | 1,790 km | 0.50 (Medium) | Shamirpet / Ghanpur Godavari MBR |
| `Z-005` | Khairatabad & Banjara Hills | 145,000 | 1,240 km | 0.25 (Low) | Osmansagar & Godavari Feeder |
| `Z-006` | Serilingampally (HITEC City) | 205,000 | 1,860 km | 0.20 (Low) | Osmansagar & Godavari Phase |
| `Z-007` | L.B. Nagar & Sahebnagar | 196,000 | 1,620 km | 0.55 (High) | Sahebnagar Krishna MBR |
| `Z-008` | Malkajgiri & Uppal | 175,000 | 1,484 km | 0.40 (Medium) | Godavari & Krishna Link |
| **Total** | **8 HMWSSB DMAs** | **1,440,000** | **12,304 km** | — | **4 Major Sources / MBRs** |

---

## 🛠️ Architecture & Tech Stack

```mermaid
graph TD
    A[HMWSSB Reservoir & Bulk Flow Meters] --> B[FastAPI Backend Engine]
    C[Smart AMI & CAN Consumer Meters] --> B
    D[DMA Pressure Sensor Nodes] --> B
    
    subgraph AI & Analytics Engine
        B --> E[Isolation Forest Anomaly Detection]
        B --> F[FAVAD Hydraulic Simulator]
        B --> G[IWA M36 Water Balance Decomposer]
        B --> H[Equity Prioritisation Ranker]
    end
    
    E --> I[Next.js 16 Web Command Center]
    F --> I
    G --> I
    H --> I
    
    I --> J[GIS Pipeline Map - Leaflet / ESRI]
    I --> K[3D Pipe Digital Twin & FFT Spectrum]
    I --> L[Ground Crew Mobile Verification Terminal]
    
    L -. Active Learning Feedback .-> E
```

### Frontend:
- **Framework:** Next.js 16 (App Router & Turbopack)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4 + Custom Dark Glassmorphism SCADA Theme
- **Data Visualisation:** Recharts 3, D3.js
- **GIS Cartography:** Leaflet.js with ESRI Dark Gray Base Canvas
- **Acoustic Audio:** Web Audio API (Synthesizing pressurised leak resonance)

### Backend & Machine Learning:
- **Framework:** FastAPI (Python 3.11) + Uvicorn
- **Machine Learning:** `scikit-learn` (`IsolationForest`, `StandardScaler`)
- **Data Manipulation:** `pandas`, `numpy`, `scipy`
- **Hydraulic Modeling:** Fixed and Variable Area Discharges (FAVAD) principles

---

## ⚡ Quick Start & Installation

### Option 1: One-Click Launch (Windows)
Simply double-click the included batch launcher:
```bat
START_AQUASENTRY.bat
```
This automatically starts the FastAPI backend, compiles the Next.js frontend, and launches the browser to `http://localhost:3000`.

---

### Option 2: Manual Terminal Startup

#### 1. Start the AI Backend:
```bash
cd aquasentry-backend
pip install fastapi uvicorn scikit-learn numpy pandas scipy
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```
- API Endpoint: `http://localhost:8000`
- Interactive Swagger Docs: `http://localhost:8000/docs`

#### 2. Start the Next.js Frontend:
```bash
cd aquasentry
npm install
npm run dev
```
- Frontend Web App: `http://localhost:3000`

---

## 📊 IWA Standard Water Balance Decomposition (HMWSSB 2,600 MLD)

Based on the International Water Association (IWA) and American Water Works Association (AWWA) M36 standard, aligned with HMWSSB benchmarks and CAG audit findings:

$$\text{System Input Volume (2,600.0 MLD)} = \text{Authorised Consumption (1,794.0 MLD)} + \text{Water Losses (806.0 MLD)}$$

- **Revenue Water (1,690.0 MLD / 65.0%):** Billed Metered (`1,638.0 MLD`) + Billed Unmetered (`52.0 MLD`)
- **Unbilled Authorised Consumption (104.0 MLD / 4.0%):** Unbilled Metered (`39.0 MLD`) + Unbilled Unmetered (`65.0 MLD`)
- **Non-Revenue Water (910.0 MLD / 35.0%):** Unbilled Authorised (`104.0 MLD`) + Water Losses (`806.0 MLD`)

$$\text{Water Losses (806.0 MLD)} = \underbrace{\text{Real Losses (520.0 MLD / 20.0\%)}}_{\text{Mains Leakage 481 MLD + Storage Overflow 39 MLD}} + \underbrace{\text{Apparent Losses (286.0 MLD / 11.0\%)}}_{\text{Meter Errors 182 MLD + Theft 104 MLD}}$$

$$\text{Infrastructure Leakage Index (ILI)} = \frac{\text{Current Annual Real Losses (CARL)}}{\text{Unavoidable Annual Real Losses (UARL)}} = \frac{520.0}{115.0} = \mathbf{4.52}$$

---

## 🏆 Hackathon Defense & Judging Highlights

1. **Not a Generic AI Wrapper:** Includes real Scikit-learn unsupervised machine learning pipelines (`IsolationForest` + `StandardScaler`) running live multivariate anomaly scoring across HMWSSB DMAs.
2. **Real-World Utility Grounding:** Built around HMWSSB's **2,600 MLD** supply, **12,304 km** network, **35% NRW**, **68.4%** metering completeness (CAG audit context), and **Osmansagar / Himayatsagar / Godavari / Krishna** trunk corridors.
3. **Equity-Weighted Prioritisation:** Community vulnerability accounts for 20% of the priority score, ensuring older high-vulnerability zones like Charminar and Asifnagar are never deprioritised behind affluent corridors.
4. **Human-in-the-Loop Active Learning:** Field crew ground verification feeds back into model retraining.

---

## 👥 Authors & Team
- **MANTHAN 2.0 Hackathon** | Round 2 (Develop) & Round 3 (Defend)
- **Challenge 06:** The Water Loss No One Can See
- **Repository:** [https://github.com/Nandan-Bomale/AquaSentry](https://github.com/Nandan-Bomale/AquaSentry)
