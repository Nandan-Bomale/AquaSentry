'use client';

import { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Compass,
  HardHat,
  MapPin,
  Radio,
  ShieldCheck,
  Wrench,
  Zap,
} from 'lucide-react';

type WorkOrderStatus = 'DISPATCHED' | 'ON_SITE_SURVEY' | 'EXCAVATING' | 'REPAIR_VERIFIED';

interface WorkOrder {
  id: string;
  zone: string;
  circle: string;
  segmentId: string;
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  assignedTeam: string;
  leadEngineer: string;
  status: WorkOrderStatus;
  reportedLeakLpm: number;
  defaultConfirmedLpm: number;
  defaultAcousticDb: number;
  defaultDepthM: number;
  defaultNotes: string;
  reportedAt: string;
  gpsCoords: string;
  defectCategory: string;
  pipeMaterial: string;
  soilType: string;
}

const INITIAL_WORK_ORDERS: WorkOrder[] = [
  {
    id: 'WO-HMW-901',
    zone: 'Charminar / Old City',
    circle: 'Circle-1 · Moghalpura Ring',
    segmentId: 'P-101',
    priority: 'CRITICAL',
    assignedTeam: 'Circle-1 Old City Squad (Fast Response)',
    leadEngineer: 'Syed Irfan Ali, Deputy Executive Engineer (HMWSSB)',
    status: 'ON_SITE_SURVEY',
    reportedLeakLpm: 680,
    defaultConfirmedLpm: 662,
    defaultAcousticDb: 74,
    defaultDepthM: 1.6,
    defaultNotes:
      'Hydrophone correlator detected 315 Hz continuous leak peak along 62-yr Osmansagar Cast Iron trunk P-101 near Lad Bazaar junction. Lead-caulked bell-and-spigot joint weeping into storm drain; stainless steel split-collar clamp staged.',
    reportedAt: '22 mins ago',
    gpsCoords: '17.3616° N, 78.4747° E',
    defectCategory: 'Bell-and-Spigot Trunk Fracture',
    pipeMaterial: 'Cast Iron · 62 yr (400mm)',
    soilType: 'Red/Deccan Granite & Loam',
  },
  {
    id: 'WO-HMW-902',
    zone: 'Asifnagar & Tolichowki',
    circle: 'Circle-3 · Manjeera Western Feeder',
    segmentId: 'P-103',
    priority: 'CRITICAL',
    assignedTeam: 'Circle-3 Western Rapid Squad',
    leadEngineer: 'Dr. Kavitha Reddy, Senior Hydrologist',
    status: 'EXCAVATING',
    reportedLeakLpm: 390,
    defaultConfirmedLpm: 378,
    defaultAcousticDb: 68,
    defaultDepthM: 1.5,
    defaultNotes:
      'Night step-testing isolated 390 L/min loss on 54-yr Asbestos/CI feeder P-103 off Mehdipatnam–Tolichowki corridor. Murram bedding settlement cracked collar; 6m Ductile Iron (K9) spool replacement underway.',
    reportedAt: '1 hr 15 mins ago',
    gpsCoords: '17.3940° N, 78.4350° E',
    defectCategory: 'Asbestos/CI Longitudinal Split',
    pipeMaterial: 'Asbestos/CI · 54 yr (300mm)',
    soilType: 'Murram & Clayey Fill',
  },
  {
    id: 'WO-HMW-903',
    zone: 'Kukatpally & Moosapet',
    circle: 'Circle-9 · North-West Ring Main',
    segmentId: 'P-102',
    priority: 'CRITICAL',
    assignedTeam: 'Circle-9 Kukatpally Unit',
    leadEngineer: 'Prashanth Goud, Assistant Engineer',
    status: 'DISPATCHED',
    reportedLeakLpm: 520,
    defaultConfirmedLpm: 505,
    defaultAcousticDb: 71,
    defaultDepthM: 1.8,
    defaultNotes:
      'Transient surge (+1.1 bar) following intermittent morning valve opening ruptured saddle on 48-yr Pit Cast Iron main P-102 near Moosapet Metro Pier. Rock-breaker dispatched for weathered granite trenching.',
    reportedAt: '2 hrs ago',
    gpsCoords: '17.4849° N, 78.4138° E',
    defectCategory: 'High-Pressure Saddle Blowout',
    pipeMaterial: 'Pit Cast Iron · 48 yr (350mm)',
    soilType: 'Weathered Granite',
  },
  {
    id: 'WO-HMW-904',
    zone: 'Secunderabad & Marredpally',
    circle: 'Circle-10 · Cantonment & Bulk Meter Grid',
    segmentId: 'P-107',
    priority: 'HIGH',
    assignedTeam: 'Secunderabad AMI Audit Crew',
    leadEngineer: 'Rohan Deshmukh, Smart Metering Lead',
    status: 'DISPATCHED',
    reportedLeakLpm: 185,
    defaultConfirmedLpm: 180,
    defaultAcousticDb: 49,
    defaultDepthM: 0.9,
    defaultNotes:
      'Cluster of 42 commercial & residential CAN IDs reporting zero consumption for 14+ days alongside 185 L/min sub-DMA night residual on Cast Iron feeder P-107. Ultrasonic clamp-on check & meter-box tamper audit active.',
    reportedAt: '3 hrs 40 mins ago',
    gpsCoords: '17.4399° N, 78.4983° E',
    defectCategory: 'Cluster Zero-Read CAN Audit',
    pipeMaterial: 'Cast Iron · 38 yr (250mm)',
    soilType: 'Cluster Zero-Read CAN Audit',
  },
];

const STATUS_SEQUENCE: WorkOrderStatus[] = [
  'DISPATCHED',
  'ON_SITE_SURVEY',
  'EXCAVATING',
  'REPAIR_VERIFIED',
];

export default function FieldDispatchPage() {
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>(INITIAL_WORK_ORDERS);
  const [selectedId, setSelectedId] = useState<string>(INITIAL_WORK_ORDERS[0].id);

  // Per-ticket terminal form states
  const [confirmedLossLpm, setConfirmedLossLpm] = useState<number>(INITIAL_WORK_ORDERS[0].defaultConfirmedLpm);
  const [acousticReadingDb, setAcousticReadingDb] = useState<number>(INITIAL_WORK_ORDERS[0].defaultAcousticDb);
  const [depthOfCoverM, setDepthOfCoverM] = useState<number>(INITIAL_WORK_ORDERS[0].defaultDepthM);
  const [feedbackNotes, setFeedbackNotes] = useState<string>(INITIAL_WORK_ORDERS[0].defaultNotes);
  const [lastLoggedBanner, setLastLoggedBanner] = useState<string | null>(null);

  const selectedOrder = workOrders.find((wo) => wo.id === selectedId) || workOrders[0];
  const isRepaired = selectedOrder.status === 'REPAIR_VERIFIED';

  const selectOrder = (wo: WorkOrder) => {
    setSelectedId(wo.id);
    setConfirmedLossLpm(wo.defaultConfirmedLpm);
    setAcousticReadingDb(wo.defaultAcousticDb);
    setDepthOfCoverM(wo.defaultDepthM);
    setFeedbackNotes(wo.defaultNotes);
    setLastLoggedBanner(null);
  };

  const handleAdvanceStatus = (nextStatus: WorkOrderStatus) => {
    setWorkOrders((prev) =>
      prev.map((wo) => (wo.id === selectedOrder.id ? { ...wo, status: nextStatus } : wo))
    );
  };

  const handleVerifyRepair = () => {
    setWorkOrders((prev) =>
      prev.map((wo) =>
        wo.id === selectedOrder.id
          ? {
              ...wo,
              status: 'REPAIR_VERIFIED',
              defaultConfirmedLpm: confirmedLossLpm,
              defaultAcousticDb: acousticReadingDb,
              defaultDepthM: depthOfCoverM,
              defaultNotes: feedbackNotes,
            }
          : wo
      )
    );
    const recoveredKlPerDay = ((confirmedLossLpm * 1440) / 1000).toFixed(1);
    const recoveredInrPerDay = Math.round(((confirmedLossLpm * 1440) / 1000) * 15).toLocaleString();
    setLastLoggedBanner(
      `${selectedOrder.id} closed: ${recoveredKlPerDay} KL/day (₹${recoveredInrPerDay}/day @ ₹15/KL) logged to HMWSSB Active Learning Pipeline.`
    );
  };

  const concordancePct = Math.max(
    0,
    100 - (Math.abs(confirmedLossLpm - selectedOrder.reportedLeakLpm) / selectedOrder.reportedLeakLpm) * 100
  );

  const verifiedCount = workOrders.filter((wo) => wo.status === 'REPAIR_VERIFIED').length;
  const activeCount = workOrders.length - verifiedCount;

  return (
    <div className="p-6 min-h-screen" style={{ background: 'linear-gradient(135deg, #020b18, #031629)' }}>
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 pb-4 border-b border-cyan-500/15 gap-4">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-black text-white tracking-tight">
              HMWSSB Field Dispatch & Ground Verification
            </h1>
            <span
              className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5"
              style={{
                background: 'rgba(0,212,255,0.15)',
                color: '#00d4ff',
                border: '1px solid rgba(0,212,255,0.3)',
              }}
            >
              <Radio className="w-3 h-3" />
              HUMAN-IN-THE-LOOP ACTIVE LEARNING
            </span>
          </div>
          <p className="text-xs text-blue-300/80 mt-1">
            Dispatch Hyderabad circle squads · Record acoustic correlator & CAN audit metrics · Close the AI feedback loop.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-2 font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>{activeCount} Squads Active · {verifiedCount} Verified</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Left: Active Work Order Roster (5 cols) */}
        <div className="col-span-12 lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-cyan-400 tracking-wider uppercase">
              HYDERABAD DISPATCH TICKETS
            </span>
            <span className="text-[11px] font-mono text-blue-400">
              {workOrders.reduce((s, w) => s + w.reportedLeakLpm, 0).toLocaleString()} L/min total flagged
            </span>
          </div>

          <div className="space-y-3">
            {workOrders.map((wo) => {
              const isSelected = selectedOrder.id === wo.id;
              const isVerified = wo.status === 'REPAIR_VERIFIED';
              return (
                <div
                  key={wo.id}
                  onClick={() => selectOrder(wo)}
                  className={`p-4 rounded-xl cursor-pointer transition-all border ${
                    isSelected
                      ? 'border-cyan-400 bg-cyan-950/40 shadow-lg shadow-cyan-500/15'
                      : 'border-blue-900/40 bg-blue-950/25 hover:border-blue-600/60'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5 gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold font-mono text-cyan-300">{wo.id}</span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          wo.priority === 'CRITICAL'
                            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                            : 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                        }`}
                      >
                        {wo.priority}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] font-bold font-mono px-2 py-0.5 rounded-full ${
                        isVerified
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                          : 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/35'
                      }`}
                    >
                      {isVerified ? 'VERIFIED & CLOSED' : wo.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="text-sm font-bold text-white mb-0.5">{wo.zone}</div>
                  <div className="text-[11px] text-blue-400 mb-1.5">{wo.circle}</div>
                  <div className="text-xs text-blue-200/90 mb-2.5 flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                    <span>
                      {wo.defectCategory} · <span className="font-mono text-cyan-300">{wo.segmentId}</span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-blue-400 border-t border-blue-900/40 pt-2">
                    <span className="truncate pr-2">{wo.assignedTeam.split('(')[0]}</span>
                    <span className="text-rose-400 font-bold font-mono flex-shrink-0">
                      {wo.reportedLeakLpm} L/min
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Field Verification & Active Learning Terminal (7 cols) */}
        <div className="col-span-12 lg:col-span-7 space-y-5">
          <div className="glass-card p-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between mb-4 border-b border-cyan-500/15 pb-4 gap-3">
              <div>
                <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest">
                  GROUND VERIFICATION TERMINAL · {selectedOrder.id}
                </span>
                <h3 className="text-lg font-black text-white mt-0.5">{selectedOrder.zone}</h3>
                <div className="text-xs text-blue-300/85 mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="flex items-center gap-1 font-mono">
                    <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                    {selectedOrder.gpsCoords}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <HardHat className="w-3.5 h-3.5 text-amber-400" />
                    {selectedOrder.leadEngineer}
                  </span>
                </div>
                <div className="text-[11px] text-blue-400 mt-1 font-mono">
                  Asset: {selectedOrder.pipeMaterial} · Segment {selectedOrder.segmentId} · Soil/Audit: {selectedOrder.soilType}
                </div>
              </div>

              <div className="sm:text-right flex-shrink-0">
                <span className="text-xs text-blue-400">Model Predicted Loss:</span>
                <div className="text-xl font-black text-rose-400 font-mono mt-0.5">
                  {selectedOrder.reportedLeakLpm} L/min
                </div>
                <div className="text-[10px] text-blue-400 font-mono">
                  ≈ {((selectedOrder.reportedLeakLpm * 1440) / 1000).toFixed(0)} KL/day
                </div>
              </div>
            </div>

            {/* Interactive Status Stage Stepper */}
            <div className="mb-5">
              <div className="text-[10px] font-bold text-blue-400 uppercase tracking-wider mb-2">
                Field Crew Workflow Stage
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {STATUS_SEQUENCE.map((stage, idx) => {
                  const currentIdx = STATUS_SEQUENCE.indexOf(selectedOrder.status);
                  const isDone = idx <= currentIdx;
                  const isCurrent = stage === selectedOrder.status;
                  return (
                    <button
                      key={stage}
                      type="button"
                      onClick={() => handleAdvanceStatus(stage)}
                      className={`px-2.5 py-2 rounded-lg text-[10px] font-bold font-mono transition-all border text-center cursor-pointer ${
                        isCurrent
                          ? stage === 'REPAIR_VERIFIED'
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-300'
                            : 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : isDone
                          ? 'bg-blue-900/35 border-cyan-500/30 text-blue-200'
                          : 'bg-blue-950/30 border-blue-900/40 text-blue-400/70 hover:border-blue-700'
                      }`}
                    >
                      {idx + 1}. {stage.replace(/_/g, ' ')}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Field Measurement Form */}
            <div className="space-y-4">
              <div className="text-xs font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5" />
                <span>Ground Inspection Telemetry Input</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* Measured Loss */}
                <div className="p-3 rounded-xl bg-blue-950/45 border border-blue-900/50">
                  <div className="text-[10px] text-blue-400 uppercase font-semibold">Field Verified Loss</div>
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <input
                      type="number"
                      min={0}
                      value={confirmedLossLpm}
                      onChange={(e) => setConfirmedLossLpm(parseInt(e.target.value, 10) || 0)}
                      className="w-24 bg-blue-900/50 border border-cyan-500/40 rounded px-2 py-1 text-white font-bold font-mono text-sm focus:outline-none focus:border-cyan-300"
                    />
                    <span className="text-xs text-blue-300 font-mono">L/min</span>
                  </div>
                  <div className="text-[10px] text-emerald-400 mt-1.5 font-mono">
                    {concordancePct.toFixed(1)}% model concordance
                  </div>
                </div>

                {/* Acoustic Sound Level */}
                <div className="p-3 rounded-xl bg-blue-950/45 border border-blue-900/50">
                  <div className="text-[10px] text-blue-400 uppercase font-semibold">Acoustic Intensity</div>
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <input
                      type="number"
                      min={0}
                      value={acousticReadingDb}
                      onChange={(e) => setAcousticReadingDb(parseInt(e.target.value, 10) || 0)}
                      className="w-24 bg-blue-900/50 border border-cyan-500/40 rounded px-2 py-1 text-white font-bold font-mono text-sm focus:outline-none focus:border-cyan-300"
                    />
                    <span className="text-xs text-blue-300 font-mono">dBμV</span>
                  </div>
                  <div className="text-[10px] text-blue-400 mt-1.5 font-mono">
                    Correlator Peak @ 315 Hz
                  </div>
                </div>

                {/* Depth */}
                <div className="p-3 rounded-xl bg-blue-950/45 border border-blue-900/50">
                  <div className="text-[10px] text-blue-400 uppercase font-semibold">Excavation / Trench</div>
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <input
                      type="number"
                      min={0}
                      step="0.1"
                      value={depthOfCoverM}
                      onChange={(e) => setDepthOfCoverM(parseFloat(e.target.value) || 0)}
                      className="w-24 bg-blue-900/50 border border-cyan-500/40 rounded px-2 py-1 text-white font-bold font-mono text-sm focus:outline-none focus:border-cyan-300"
                    />
                    <span className="text-xs text-blue-300 font-mono">meters</span>
                  </div>
                  <div className="text-[10px] text-cyan-300/90 mt-1.5 truncate" title={selectedOrder.soilType}>
                    {selectedOrder.soilType}
                  </div>
                </div>
              </div>

              {/* Engineering Log Notes */}
              <div>
                <label className="text-xs text-blue-300 font-medium flex items-center justify-between mb-1.5">
                  <span>HMWSSB Field Engineer Log & Defect Characterization:</span>
                  <span className="text-[10px] font-mono text-blue-400">{selectedOrder.reportedAt}</span>
                </label>
                <textarea
                  rows={3}
                  value={feedbackNotes}
                  onChange={(e) => setFeedbackNotes(e.target.value)}
                  className="w-full rounded-xl bg-blue-950/50 border border-blue-900/60 p-3 text-xs text-blue-100 leading-relaxed focus:outline-none focus:border-cyan-400"
                />
              </div>

              {/* Active Learning Feedback Notice */}
              <div className="p-3.5 rounded-xl bg-cyan-950/25 border border-cyan-500/30 flex items-start gap-2.5 text-xs text-blue-200">
                <Compass className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="text-cyan-300 font-bold">Active Learning Feedback: </span>
                  Submitting this verification recalibrates the Isolation Forest anomaly weights and soil-attenuation acoustic curve for{' '}
                  <span className="text-white font-semibold">{selectedOrder.zone}</span> ({selectedOrder.segmentId}).
                </div>
              </div>

              {lastLoggedBanner && (
                <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300 flex items-center gap-2 font-medium">
                  <ShieldCheck className="w-4 h-4 flex-shrink-0" />
                  <span>{lastLoggedBanner}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleVerifyRepair}
                  disabled={isRepaired}
                  className={`flex-1 py-3 px-4 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 ${
                    isRepaired
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                      : 'bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 hover:brightness-110 shadow-lg shadow-cyan-500/20 cursor-pointer'
                  }`}
                >
                  {isRepaired ? <CheckCircle2 className="w-4 h-4" /> : <Zap className="w-4 h-4" />}
                  <span>
                    {isRepaired
                      ? 'REPAIR VERIFIED & LOGGED TO HMWSSB ML PIPELINE'
                      : 'CONFIRM PHYSICAL REPAIR & LOG RECOVERED WATER'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
