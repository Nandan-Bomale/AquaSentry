'use client';
import { useEffect, useRef, useState } from 'react';
import { Activity, AlertTriangle, Radio, ShieldCheck, Volume2, Headphones } from 'lucide-react';

type DefectType = 'none' | 'pinhole' | 'crack' | 'joint';

interface PipeModel {
  id: string;
  name: string;
  material: string;
  diameterMm: number;
  nominalThicknessMm: number;
  ageYears: number;
  basePressureBar: number;
  flowMps: number;
  defaultDefect: DefectType;
  zone: string;
}

const PIPE_OPTIONS: PipeModel[] = [
  {
    id: 'P-101',
    name: 'Osmansagar–Asifnagar–Charminar Heritage Conduit',
    material: 'Cast Iron / Masonry',
    diameterMm: 600,
    nominalThicknessMm: 22.0,
    ageYears: 62,
    basePressureBar: 2.6,
    flowMps: 1.65,
    defaultDefect: 'crack',
    zone: 'Charminar / Asifnagar',
  },
  {
    id: 'P-102',
    name: 'Manjeera West Feeder – HITEC to Kukatpally',
    material: 'Pit Cast Iron',
    diameterMm: 500,
    nominalThicknessMm: 18.5,
    ageYears: 48,
    basePressureBar: 2.3,
    flowMps: 1.45,
    defaultDefect: 'pinhole',
    zone: 'Kukatpally & Moosapet',
  },
  {
    id: 'P-103',
    name: 'Himayatsagar–Rajendranagar South Trunk',
    material: 'Asbestos Cement (AC)',
    diameterMm: 450,
    nominalThicknessMm: 16.0,
    ageYears: 54,
    basePressureBar: 2.1,
    flowMps: 1.32,
    defaultDefect: 'joint',
    zone: 'Charminar South',
  },
  {
    id: 'P-104',
    name: 'Shamirpet Godavari Bulk Trunk',
    material: 'Mild Steel / Epoxy',
    diameterMm: 1200,
    nominalThicknessMm: 16.5,
    ageYears: 11,
    basePressureBar: 3.8,
    flowMps: 2.35,
    defaultDefect: 'none',
    zone: 'Secunderabad North',
  },
];

interface WindowWithWebkitAudio extends Window {
  webkitAudioContext?: typeof AudioContext;
}

export default function DigitalTwinPage() {
  const [selectedPipe, setSelectedPipe] = useState<PipeModel>(PIPE_OPTIONS[0]);
  const [pressure, setPressure] = useState<number>(PIPE_OPTIONS[0].basePressureBar);
  const [flowVelocity, setFlowVelocity] = useState<number>(PIPE_OPTIONS[0].flowMps);
  const [defectType, setDefectType] = useState<DefectType>(PIPE_OPTIONS[0].defaultDefect);
  const [corrosionPct, setCorrosionPct] = useState<number>(68);
  const [audioListening, setAudioListening] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fftCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<{ source: AudioBufferSourceNode; gain: GainNode } | null>(null);

  // Update parameters when selected pipe changes
  useEffect(() => {
    setPressure(selectedPipe.basePressureBar);
    setFlowVelocity(selectedPipe.flowMps);
    setDefectType(selectedPipe.defaultDefect);
    setCorrosionPct(selectedPipe.ageYears > 50 ? 68 : selectedPipe.ageYears > 30 ? 46 : 14);
  }, [selectedPipe]);

  // Web Audio acoustic synthesis for leak listening
  useEffect(() => {
    if (audioListening && defectType !== 'none') {
      try {
        const AudioContextClass =
          window.AudioContext || (window as WindowWithWebkitAudio).webkitAudioContext;
        if (!AudioContextClass) return;
        const ctx = new AudioContextClass();
        audioCtxRef.current = ctx;

        // White noise buffer for water rushing sound + bandpass filter for leak resonance
        const bufferSize = ctx.sampleRate * 2;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2 - 1;
        }

        const whiteNoise = ctx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        whiteNoise.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        // Leaks emit around 300-800Hz depending on pressure and diameter
        filter.frequency.value = 320 + pressure * 70;
        filter.Q.value = 4.0;

        const gainNode = ctx.createGain();
        gainNode.gain.value = 0.25;

        whiteNoise.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(ctx.destination);
        whiteNoise.start();

        audioSourceRef.current = { source: whiteNoise, gain: gainNode };
      } catch (e) {
        console.error('Audio initialization error:', e);
      }
    } else if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
      audioSourceRef.current = null;
    }

    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
        audioSourceRef.current = null;
      }
    };
  }, [audioListening, defectType, pressure]);

  // Main Canvas Fluid & Structural Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let tick = 0;

    interface FlowParticle {
      x: number;
      yRatio: number;
      size: number;
      opacity: number;
      speedMult: number;
    }

    const particles: FlowParticle[] = Array.from({ length: 90 }, () => ({
      x: Math.random() * 820,
      yRatio: Math.random(),
      size: Math.random() * 2.5 + 1.2,
      opacity: Math.random() * 0.6 + 0.3,
      speedMult: Math.random() * 0.4 + 0.8,
    }));

    interface SprayParticle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      maxLife: number;
    }
    const sprayParticles: SprayParticle[] = [];

    const render = () => {
      tick++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const w = canvas.width;
      const h = canvas.height;

      const pipeTop = h * 0.3;
      const pipeBottom = h * 0.7;
      const pipeHeight = pipeBottom - pipeTop;
      const wallThickness = 22;

      // Outer background / soil environment
      const soilGrad = ctx.createLinearGradient(0, 0, 0, h);
      soilGrad.addColorStop(0, '#040d1a');
      soilGrad.addColorStop(0.3, '#06162a');
      soilGrad.addColorStop(0.7, '#06162a');
      soilGrad.addColorStop(1, '#040d1a');
      ctx.fillStyle = soilGrad;
      ctx.fillRect(0, 0, w, h);

      // Soil strata texture lines
      ctx.strokeStyle = 'rgba(0, 212, 255, 0.05)';
      ctx.lineWidth = 1;
      for (let y = 20; y < h; y += 35) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y + Math.sin(y + tick * 0.02) * 4);
        ctx.stroke();
      }

      // --- 1. Pipe Outer Wall (Metallic / Masonry / Cement casing) ---
      const outerWallColor = selectedPipe.material.includes('Asbestos')
        ? '#5a6d7c'
        : selectedPipe.material.includes('Mild Steel')
        ? '#265370'
        : selectedPipe.material.includes('Masonry')
        ? '#544a44'
        : '#3d4f5d';

      const topWallGrad = ctx.createLinearGradient(0, pipeTop - wallThickness, 0, pipeTop);
      topWallGrad.addColorStop(0, '#101e2c');
      topWallGrad.addColorStop(0.5, outerWallColor);
      topWallGrad.addColorStop(1, '#0b1622');
      ctx.fillStyle = topWallGrad;
      ctx.fillRect(0, pipeTop - wallThickness, w, wallThickness);

      const botWallGrad = ctx.createLinearGradient(0, pipeBottom, 0, pipeBottom + wallThickness);
      botWallGrad.addColorStop(0, '#0b1622');
      botWallGrad.addColorStop(0.5, outerWallColor);
      botWallGrad.addColorStop(1, '#101e2c');
      ctx.fillStyle = botWallGrad;
      ctx.fillRect(0, pipeBottom, w, wallThickness);

      // --- 2. Corrosion / Tuberculation internal crust ---
      const corrosionHeight = (corrosionPct / 100) * 9;
      if (corrosionHeight > 0) {
        ctx.fillStyle = selectedPipe.material.includes('Asbestos')
          ? '#7d7053'
          : selectedPipe.material.includes('Mild Steel')
          ? '#4b5b6b'
          : '#7a3e21';

        ctx.beginPath();
        ctx.moveTo(0, pipeTop);
        for (let x = 0; x <= w; x += 15) {
          const rough = Math.sin(x * 0.05 + 1) * Math.cos(x * 0.1) * corrosionHeight;
          ctx.lineTo(x, pipeTop + Math.max(1, rough + corrosionHeight * 0.7));
        }
        ctx.lineTo(w, pipeTop);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(0, pipeBottom);
        for (let x = 0; x <= w; x += 15) {
          const rough = Math.cos(x * 0.06 + 2) * Math.sin(x * 0.08) * corrosionHeight;
          ctx.lineTo(x, pipeBottom - Math.max(1, rough + corrosionHeight * 0.7));
        }
        ctx.lineTo(w, pipeBottom);
        ctx.closePath();
        ctx.fill();
      }

      // --- 3. Internal Fluid Lumen (Water flow stream) ---
      const waterGrad = ctx.createLinearGradient(0, pipeTop, 0, pipeBottom);
      waterGrad.addColorStop(0, 'rgba(0, 140, 255, 0.65)');
      waterGrad.addColorStop(0.5, 'rgba(0, 212, 255, 0.85)');
      waterGrad.addColorStop(1, 'rgba(0, 100, 220, 0.65)');
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, pipeTop, w, pipeHeight);

      // Fluid streamline velocity vectors (Parabolic Poiseuille profile)
      ctx.lineWidth = 1.2;
      for (let r = 0.15; r <= 0.85; r += 0.18) {
        const streamY = pipeTop + pipeHeight * r;
        const centerFactor = 1 - 4 * Math.pow(r - 0.5, 2);
        const streamSpeed = flowVelocity * 1.8 * centerFactor;

        ctx.strokeStyle = `rgba(255, 255, 255, ${0.12 + centerFactor * 0.25})`;
        ctx.beginPath();
        const offset = (tick * streamSpeed * 3) % 40;
        ctx.setLineDash([18, 22]);
        ctx.lineDashOffset = -offset;
        ctx.moveTo(0, streamY);
        ctx.lineTo(w, streamY);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // --- 4. Flow Particles ---
      particles.forEach((p) => {
        const centerFactor = 1 - 4 * Math.pow(p.yRatio - 0.5, 2);
        const speed = flowVelocity * 3.5 * (0.4 + centerFactor * 0.9) * p.speedMult;
        p.x += speed;
        if (p.x > w) p.x = 0;

        const py = pipeTop + p.yRatio * pipeHeight;
        ctx.beginPath();
        ctx.arc(p.x, py, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(220, 245, 255, ${p.opacity * (0.4 + centerFactor * 0.6)})`;
        ctx.fill();
      });

      // --- 5. Defect & Leakage Physics ---
      if (defectType !== 'none') {
        const defectX = w * 0.52;
        const defectY = pipeTop;

        ctx.fillStyle = '#ff1744';
        ctx.shadowColor = '#ff1744';
        ctx.shadowBlur = 12;

        if (defectType === 'pinhole') {
          ctx.beginPath();
          ctx.arc(defectX, defectY, 6, 0, Math.PI * 2);
          ctx.fill();
        } else if (defectType === 'crack') {
          ctx.beginPath();
          ctx.ellipse(defectX, defectY - 2, 24, 5, -0.15, 0, Math.PI * 2);
          ctx.fill();
        } else if (defectType === 'joint') {
          ctx.fillRect(defectX - 8, defectY - wallThickness, 16, wallThickness + 4);
        }
        ctx.shadowBlur = 0;

        const waveCount = 4;
        for (let i = 0; i < waveCount; i++) {
          const waveRadius = ((tick * 1.8 + (i * 120) / waveCount) % 110) + 10;
          const alpha = Math.max(0, 1 - waveRadius / 110) * 0.65;
          ctx.strokeStyle = `rgba(255, 51, 102, ${alpha})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(defectX, defectY, waveRadius, Math.PI, 2 * Math.PI);
          ctx.stroke();
        }

        const sprayIntensity = pressure * 1.4;
        for (let s = 0; s < 4; s++) {
          sprayParticles.push({
            x: defectX + (Math.random() - 0.5) * 8,
            y: defectY - 2,
            vx: (Math.random() - 0.5) * (sprayIntensity * 2.2),
            vy: -(Math.random() * (sprayIntensity * 4.5) + 3),
            life: 0,
            maxLife: Math.random() * 25 + 15,
          });
        }
      }

      for (let i = sprayParticles.length - 1; i >= 0; i--) {
        const sp = sprayParticles[i];
        sp.x += sp.vx;
        sp.y += sp.vy;
        sp.vy += 0.18;
        sp.life++;

        const progress = sp.life / sp.maxLife;
        const alpha = Math.max(0, 1 - progress);

        ctx.fillStyle = `rgba(180, 240, 255, ${alpha * 0.75})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, Math.max(1, 3.5 * (1 - progress)), 0, Math.PI * 2);
        ctx.fill();

        if (sp.life >= sp.maxLife) {
          sprayParticles.splice(i, 1);
        }
      }

      // --- 6. Non-Destructive Testing (NDT) Measurement Overlay HUD ---
      ctx.strokeStyle = 'rgba(0, 212, 255, 0.4)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(10, h * 0.5);
      ctx.lineTo(w - 10, h * 0.5);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#00ff88';
      ctx.beginPath();
      ctx.moveTo(w - 30, h * 0.5);
      ctx.lineTo(w - 45, h * 0.5 - 8);
      ctx.lineTo(w - 45, h * 0.5 + 8);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#8bb8d4';
      ctx.font = '11px Inter, monospace';
      ctx.fillText(
        `${selectedPipe.id} • Ø ${selectedPipe.diameterMm}mm • ${selectedPipe.material} • ${selectedPipe.zone}`,
        20,
        pipeTop - wallThickness - 10
      );
      ctx.fillText(`PRESSURE: ${pressure.toFixed(2)} bar`, 20, pipeBottom + wallThickness + 22);
      ctx.fillText(`VELOCITY: ${flowVelocity.toFixed(2)} m/s`, 190, pipeBottom + wallThickness + 22);
      ctx.fillText(`AGE: ${selectedPipe.ageYears} YRS`, 360, pipeBottom + wallThickness + 22);

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [selectedPipe, pressure, flowVelocity, defectType, corrosionPct]);

  // FFT Acoustic Spectrum Canvas Loop
  useEffect(() => {
    const canvas = fftCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;

    const renderFFT = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const w = canvas.width;
      const h = canvas.height;

      ctx.strokeStyle = 'rgba(0, 212, 255, 0.08)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 30) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 20) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const bars = 36;
      const barWidth = (w - 20) / bars;
      const leakActive = defectType !== 'none';
      const peakBin = 14;

      for (let i = 0; i < bars; i++) {
        let barHeight = 0;
        if (leakActive) {
          const dist = Math.abs(i - peakBin);
          const bell = Math.exp(-Math.pow(dist / 3.8, 2));
          const noise = (Math.random() - 0.5) * 8;
          barHeight = (bell * (h * 0.78) + Math.random() * 12 + noise) * (pressure / 2.5);
        } else {
          barHeight = Math.random() * 14 + 4;
        }

        const x = 10 + i * barWidth;
        const y = h - Math.max(3, barHeight);

        const barColor =
          i >= peakBin - 2 && i <= peakBin + 2 && leakActive
            ? '#ff3366'
            : leakActive
            ? '#00d4ff'
            : '#4a8fa8';

        ctx.fillStyle = barColor;
        ctx.fillRect(x, y, barWidth - 2, Math.max(3, barHeight));
      }

      animId = requestAnimationFrame(renderFFT);
    };

    renderFFT();
    return () => cancelAnimationFrame(animId);
  }, [defectType, pressure]);

  // Hydraulic Calculations
  const areaSqM = Math.PI * Math.pow(selectedPipe.diameterMm / 2000, 2);
  const flowRateLps = flowVelocity * areaSqM * 1000;
  const reynoldsNumber = Math.round(flowVelocity * (selectedPipe.diameterMm / 1000) * 1e6);
  const headM = pressure * 10.197;
  const defectAreaSqMm = defectType === 'none' ? 0 : defectType === 'pinhole' ? 12 : defectType === 'crack' ? 75 : 120;
  const leakRateLpm =
    defectType === 'none'
      ? 0
      : Math.round(0.62 * (defectAreaSqMm * 1e-6) * Math.sqrt(2 * 9.81 * headM) * 1000 * 60);

  const residualThicknessMm = Math.max(2.1, selectedPipe.nominalThicknessMm * (1 - corrosionPct / 100));

  return (
    <div className="p-6 md:p-8 min-h-screen" style={{ background: 'linear-gradient(135deg, #020b18, #031629)' }}>
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 pb-4 border-b border-cyan-500/15 gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-black text-white tracking-tight">
              HMWSSB 3D Pipe Digital Twin &amp; Acoustic Inspector
            </h1>
            <span
              className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5"
              style={{ background: 'rgba(0,212,255,0.15)', color: '#00d4ff', border: '1px solid rgba(0,212,255,0.3)' }}
            >
              <Activity className="w-3 h-3" />
              SCADA HYDROPHYSICS ENGINE
            </span>
          </div>
          <p className="text-xs text-blue-300/80 mt-1.5">
            Hyderabad transmission mains hydrodynamic cross-section, ultrasonic NDT wall degradation &amp; hydrophone acoustic FFT spectrum.
          </p>
        </div>

        {/* Audio Listening Stick Button */}
        <button
          onClick={() => setAudioListening(!audioListening)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${
            audioListening
              ? 'bg-rose-500 text-white animate-pulse shadow-lg shadow-rose-500/30'
              : 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/20'
          }`}
        >
          {audioListening ? <Volume2 className="w-4 h-4" /> : <Headphones className="w-4 h-4" />}
          <span>{audioListening ? 'Mute Acoustic Hydrophone' : 'Listen via Acoustic Stick (Web Audio)'}</span>
        </button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-12 gap-6">
        {/* Left: Pipe Selector & Hydraulic Controls (4 cols) */}
        <div className="col-span-12 lg:col-span-4 space-y-5">
          {/* Pipe Selection Card */}
          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-cyan-400 tracking-wider uppercase">
                Select Hyderabad Trunk Corridor
              </span>
              <span className="text-[10px] font-mono text-blue-400">4 CRITICAL MAINS</span>
            </div>
            <div className="space-y-2.5">
              {PIPE_OPTIONS.map((pipe) => {
                const isSelected = selectedPipe.id === pipe.id;
                return (
                  <button
                    key={pipe.id}
                    type="button"
                    onClick={() => setSelectedPipe(pipe)}
                    className={`w-full text-left p-3.5 rounded-xl cursor-pointer transition-all border ${
                      isSelected
                        ? 'border-cyan-400 bg-cyan-950/45 shadow-lg shadow-cyan-500/15'
                        : 'border-blue-900/40 bg-blue-950/20 hover:border-blue-700/60'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black font-mono text-white">{pipe.id}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-950/80 text-cyan-300 border border-cyan-500/20">
                          {pipe.zone}
                        </span>
                      </div>
                      <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded-md font-mono"
                        style={{
                          background: pipe.ageYears > 45 ? 'rgba(255,51,102,0.15)' : 'rgba(0,255,136,0.15)',
                          color: pipe.ageYears > 45 ? '#ff3366' : '#00ff88',
                        }}
                      >
                        {pipe.ageYears} yrs
                      </span>
                    </div>
                    <div className="text-xs text-blue-100 font-semibold truncate" title={pipe.name}>
                      {pipe.name}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-blue-400/85 mt-2">
                      <span>{pipe.material}</span>
                      <span className="font-mono">
                        Ø {pipe.diameterMm} mm • {pipe.basePressureBar.toFixed(1)} bar
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Simulation Parameters */}
          <div className="glass-card p-5 space-y-4">
            <div className="text-xs font-bold text-cyan-400 tracking-wider uppercase">
              Hydraulic &amp; Structural Controls
            </div>

            {/* Pressure Slider */}
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span className="text-blue-200">System Pressure</span>
                <span className="text-cyan-400 font-mono">{pressure.toFixed(2)} bar</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="5.0"
                step="0.1"
                value={pressure}
                onChange={(e) => setPressure(parseFloat(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-blue-950 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-blue-400/60 mt-0.5">
                <span>0.5 bar (Low)</span>
                <span>5.0 bar (Surge)</span>
              </div>
            </div>

            {/* Flow Velocity Slider */}
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span className="text-blue-200">Bulk Velocity</span>
                <span className="text-cyan-400 font-mono">{flowVelocity.toFixed(2)} m/s</span>
              </div>
              <input
                type="range"
                min="0.2"
                max="3.5"
                step="0.05"
                value={flowVelocity}
                onChange={(e) => setFlowVelocity(parseFloat(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-blue-950 rounded-lg cursor-pointer"
              />
            </div>

            {/* Corrosion Slider */}
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span className="text-blue-200">Internal Encrustation / Tuberculation</span>
                <span className="text-orange-400 font-mono">{corrosionPct}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="80"
                step="1"
                value={corrosionPct}
                onChange={(e) => setCorrosionPct(parseInt(e.target.value, 10))}
                className="w-full accent-orange-400 h-1.5 bg-blue-950 rounded-lg cursor-pointer"
              />
            </div>

            {/* Defect Selector */}
            <div>
              <div className="text-xs font-semibold text-blue-200 mb-2">Simulate Structural Defect Orifice</div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'none', label: 'Intact (No Leak)' },
                    { id: 'pinhole', label: 'Pinhole Orifice' },
                    { id: 'crack', label: 'Longitudinal Crack' },
                    { id: 'joint', label: 'Blown Bell Joint' },
                  ] as const
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDefectType(d.id)}
                    className={`py-2 px-2.5 rounded-lg text-[11px] font-bold text-center transition-all cursor-pointer ${
                      defectType === d.id
                        ? d.id === 'none'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 shadow-sm'
                          : 'bg-rose-500/20 text-rose-300 border border-rose-500/50 shadow-sm'
                        : 'bg-blue-950/40 text-blue-400 border border-blue-900/40 hover:bg-blue-900/30'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Interactive Canvas + Live Diagnostics (8 cols) */}
        <div className="col-span-12 lg:col-span-8 space-y-5">
          {/* Canvas Box */}
          <div className="glass-card p-5 relative overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-base font-bold text-white">
                  Cross-Sectional Hydrodynamic Streamline Simulation
                </h3>
                <p className="text-xs text-blue-400 mt-0.5">
                  Parabolic Poiseuille flow profile • {selectedPipe.name} ({selectedPipe.zone})
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-black uppercase flex items-center gap-1.5 w-fit ${
                  defectType === 'none'
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                    : 'bg-rose-500/20 text-rose-400 border border-rose-500/40 animate-pulse'
                }`}
              >
                {defectType === 'none' ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    HYDRAULICALLY SEALED
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5" />
                    ACTIVE LEAK: {defectType.toUpperCase()}
                  </>
                )}
              </span>
            </div>

            {/* The Main 2D Canvas */}
            <div className="relative rounded-2xl overflow-hidden border border-cyan-500/20 shadow-2xl bg-[#040d1a]">
              <canvas ref={canvasRef} width={820} height={340} className="w-full h-auto block" />

              {defectType !== 'none' && (
                <div
                  className="absolute top-4 left-4 p-3 rounded-xl backdrop-blur-md"
                  style={{ background: 'rgba(2,11,24,0.88)', border: '1px solid rgba(255,51,102,0.45)' }}
                >
                  <div className="text-[10px] text-rose-400 font-bold uppercase tracking-wider">
                    Measured Leakage Orifice
                  </div>
                  <div className="text-xl font-black font-mono text-white mt-0.5">
                    {leakRateLpm} <span className="text-xs font-sans text-rose-400">L/min</span>
                  </div>
                  <div className="text-[10px] text-blue-300 mt-1 font-mono">
                    {((leakRateLpm * 60 * 24) / 1000).toFixed(1)} KL/day Loss Exposure
                  </div>
                </div>
              )}
            </div>

            {/* Ultrasonic Wall Thickness & Hydrodynamics Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
              <div className="p-3 rounded-xl bg-blue-950/30 border border-blue-900/40 text-center">
                <div className="text-[10px] text-blue-400 uppercase font-semibold">Bulk Flow Rate</div>
                <div className="text-lg font-black font-mono text-cyan-400 mt-0.5">
                  {flowRateLps.toFixed(1)} <span className="text-xs font-sans">L/s</span>
                </div>
                <div className="text-[9px] text-blue-400/75 font-mono">
                  {((flowRateLps * 86400) / 1e6).toFixed(1)} MLD Throughput
                </div>
              </div>

              <div className="p-3 rounded-xl bg-blue-950/30 border border-blue-900/40 text-center">
                <div className="text-[10px] text-blue-400 uppercase font-semibold">Reynolds Number (Re)</div>
                <div className="text-lg font-black font-mono text-emerald-400 mt-0.5">
                  {reynoldsNumber.toLocaleString()}
                </div>
                <div className="text-[9px] text-emerald-500/80">Turbulent Regime</div>
              </div>

              <div className="p-3 rounded-xl bg-blue-950/30 border border-blue-900/40 text-center">
                <div className="text-[10px] text-blue-400 uppercase font-semibold">Ultrasonic Wall NDT</div>
                <div
                  className="text-lg font-black font-mono mt-0.5"
                  style={{ color: residualThicknessMm < 8 ? '#ff3366' : '#ffd700' }}
                >
                  {residualThicknessMm.toFixed(1)} <span className="text-xs font-sans">mm</span>
                </div>
                <div className="text-[9px] text-blue-400 font-mono">Orig: {selectedPipe.nominalThicknessMm} mm</div>
              </div>

              <div className="p-3 rounded-xl bg-blue-950/30 border border-blue-900/40 text-center">
                <div className="text-[10px] text-blue-400 uppercase font-semibold">Hydrophone Energy</div>
                <div
                  className="text-lg font-black font-mono mt-0.5"
                  style={{ color: defectType === 'none' ? '#00ff88' : '#ff3366' }}
                >
                  {defectType === 'none' ? '14 dBμV' : '68 dBμV'}
                </div>
                <div className="text-[9px] text-blue-400">
                  {defectType === 'none' ? 'Normal Quiet' : 'Peak Acoustic Rush'}
                </div>
              </div>
            </div>
          </div>

          {/* Acoustic FFT Frequency Spectrum Analyzer */}
          <div className="glass-card p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div>
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Radio className="w-4 h-4 text-cyan-400" />
                  Piezoelectric Acoustic Spectral FFT Analyzer (10 Hz – 2000 Hz)
                </h4>
                <p className="text-xs text-blue-400 mt-0.5">
                  Narrowband leak acoustic fingerprinting — isolates Hyderabad underground trunk bursts through soil attenuation.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-mono text-cyan-300">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                <span>Peak: {defectType === 'none' ? 'None (Ambient)' : `${Math.round(320 + pressure * 20)} Hz (P-Wave)`}</span>
              </div>
            </div>

            <div className="rounded-xl overflow-hidden border border-cyan-500/20 bg-[#020b18]">
              <canvas ref={fftCanvasRef} width={820} height={120} className="w-full h-auto block" />
            </div>

            <div className="flex justify-between text-[10px] font-mono text-blue-400/70 mt-2 px-2">
              <span>50 Hz (Mains Hum)</span>
              <span>250 Hz</span>
              <span className="text-rose-400 font-bold">320–450 Hz (Pipe Leak Peak)</span>
              <span>1000 Hz</span>
              <span>2000 Hz (Cavitation)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
