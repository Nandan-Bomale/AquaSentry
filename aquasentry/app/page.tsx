'use client';
import { useEffect, useRef } from 'react';
import Link from 'next/link';

interface StatCard {
  label: string;
  val: string;
  color: string;
  sub: string;
}

const CORE_STATS: StatCard[] = [
  { label: 'Unaccounted NRW', val: '35.0%', color: '#ff6b35', sub: 'CAG Benchmark: 39% UFW' },
  { label: 'Daily Water Loss', val: '910 MLD', color: '#ff3366', sub: 'Out of 2,600 MLD Supply' },
  { label: 'AI Detection Precision', val: '86%', color: '#00d4ff', sub: 'Isolation Forest + FAVAD' },
  { label: 'Recovery Potential', val: '₹136.5L/d', color: '#00ff88', sub: 'Tariff & Production Value' },
];

const CAPABILITY_BADGES: string[] = [
  '⚖️ IWA Standard Water Balance',
  '🌲 Isolation Forest ML Anomaly Detection',
  '💧 Minimum Night Flow (MNF) Analysis',
  '🎯 Equity-Weighted Repair Prioritisation',
  '👷 Human-in-the-Loop Field Dispatch',
  '🧪 FAVAD Hydraulic Sandbox',
  '📡 Ultrasonic & Acoustic NDT Inspection',
];

export default function LandingPage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const configureCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    configureCanvas();
    window.addEventListener('resize', configureCanvas);

    interface MeshNode {
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      color: string;
    }

    const colors = ['#00d4ff', '#0080ff', '#00ff88', '#38bdf8'];
    const nodes: MeshNode[] = Array.from({ length: 72 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      radius: Math.random() * 2.2 + 1.1,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Deep SCADA backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, '#020b18');
      bgGrad.addColorStop(0.5, '#031629');
      bgGrad.addColorStop(1, '#020914');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Subtle engineering grid
      ctx.strokeStyle = 'rgba(0, 212, 255, 0.035)';
      ctx.lineWidth = 1;
      const gridSize = 56;
      for (let x = 0; x < width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Sensor mesh interconnections
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const distSq = dx * dx + dy * dy;

          if (distSq < 15625) {
            const dist = Math.sqrt(distSq);
            const alpha = (1 - dist / 125) * 0.18;
            ctx.strokeStyle = `rgba(0, 212, 255, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.stroke();
          }
        }
      }

      // Update & draw telemetry nodes
      for (const n of nodes) {
        n.x += n.vx;
        n.y += n.vy;

        if (n.x < 0) n.x = width;
        if (n.x > width) n.x = 0;
        if (n.y < 0) n.y = height;
        if (n.y > height) n.y = 0;

        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx.fillStyle = n.color;
        ctx.shadowColor = n.color;
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', configureCanvas);
    };
  }, []);

  return (
    <div className="relative min-h-screen w-full overflow-hidden text-slate-100 flex flex-col justify-between">
      {/* Background Interactive Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none z-0" />

      {/* Top Navbar */}
      <header className="relative z-20 flex items-center justify-between px-6 md:px-8 py-5 border-b border-cyan-500/12 bg-[#020b18]/75 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/25 ring-1 ring-white/20">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M12 2C8.5 7 4 9.5 4 14a8 8 0 0016 0c0-4.5-4.5-7-8-12z" fill="white" />
              <path d="M12 10c-2 3-4 4.5-4 7a4 4 0 008 0c0-2.5-2-4-4-7z" fill="rgba(0,0,0,0.3)" />
            </svg>
          </div>
          <div>
            <div className="text-xl font-black tracking-tight text-white flex items-center gap-2">
              <span>
                Aqua<span className="text-cyan-400">Sentry</span>
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 tracking-wider">
                HMWSSB • HYDERABAD
              </span>
            </div>
            <div className="text-[10px] text-blue-400/80 font-mono tracking-widest uppercase">
              AI Water SCADA &amp; Digital Twin Infrastructure Intelligence
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-xs text-blue-300/80 hidden md:block font-mono">
            2,600 MLD Grid • <span className="text-cyan-300 font-semibold">8 Metro DMAs Monitored</span>
          </span>
          <Link
            href="/dashboard"
            className="px-5 py-2.5 rounded-xl font-bold text-xs bg-gradient-to-r from-cyan-400 to-blue-500 text-black shadow-lg shadow-cyan-400/20 hover:scale-105 transition-all"
          >
            Launch Command Center →
          </Link>
        </div>
      </header>

      {/* Main Hero Container */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6 py-12 max-w-5xl mx-auto w-full">
        {/* Status Pill */}
        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full mb-6 bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 text-xs font-semibold backdrop-blur-md shadow-[0_0_24px_rgba(0,212,255,0.12)]">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span className="tracking-wide font-mono text-[11px]">
            HYDERABAD HMWSSB TELEMETRY ONLINE • ISOLATION FOREST ML ACTIVE
          </span>
        </div>

        {/* Hero Headline */}
        <h1 className="text-5xl md:text-7xl font-black tracking-tight text-white leading-[1.08] mb-5">
          Every Drop <br />
          <span className="bg-gradient-to-r from-cyan-400 via-sky-300 to-emerald-400 bg-clip-text text-transparent">
            Accounted For.
          </span>
        </h1>

        <p className="text-base md:text-lg text-blue-200/90 max-w-2xl mx-auto leading-relaxed mb-9">
          Hyderabad&apos;s enterprise water intelligence platform turning invisible underground trunk and distribution loss
          across Krishna, Godavari, Osmansagar, and Himayatsagar feeds into explainable, financially viable, and
          socially equitable repair actions.
        </p>

        {/* 4 Core Stat Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full mb-10">
          {CORE_STATS.map((stat) => (
            <div
              key={stat.label}
              className="glass-card p-4 md:p-5 rounded-2xl text-center"
            >
              <div className="text-2xl md:text-3xl font-black font-mono tracking-tight" style={{ color: stat.color }}>
                {stat.val}
              </div>
              <div className="text-xs font-bold text-white mt-1.5 uppercase tracking-wider">{stat.label}</div>
              <div className="text-[11px] text-blue-300/75 mt-1">{stat.sub}</div>
            </div>
          ))}
        </div>

        {/* Call-to-Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-4 mb-12">
          <Link
            href="/dashboard"
            className="w-full sm:w-auto px-8 py-4 rounded-2xl font-black text-sm bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 text-black shadow-xl shadow-cyan-500/30 hover:scale-105 transition-all flex items-center justify-center gap-2"
          >
            <span>🌊</span>
            <span>Open SCADA Operations Dashboard</span>
          </Link>

          <Link
            href="/map"
            className="w-full sm:w-auto px-8 py-4 rounded-2xl font-bold text-sm bg-blue-950/70 border border-cyan-500/40 text-cyan-300 hover:bg-blue-900/40 hover:text-white transition-all flex items-center justify-center gap-2"
          >
            <span>🗺️</span>
            <span>Explore Hyderabad GIS Map</span>
          </Link>

          <Link
            href="/digital-twin"
            className="w-full sm:w-auto px-8 py-4 rounded-2xl font-bold text-sm bg-blue-950/70 border border-cyan-500/40 text-cyan-300 hover:bg-blue-900/40 hover:text-white transition-all flex items-center justify-center gap-2"
          >
            <span>🔬</span>
            <span>3D Pipe Digital Twin</span>
          </Link>
        </div>

        {/* Feature Badges */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 max-w-4xl">
          {CAPABILITY_BADGES.map((tag) => (
            <span
              key={tag}
              className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-cyan-950/45 border border-cyan-500/25 text-blue-200/90 backdrop-blur-sm"
            >
              {tag}
            </span>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 px-8 py-4 border-t border-cyan-500/12 text-center text-xs text-blue-300/70 bg-[#020b18]/70 backdrop-blur-sm font-mono">
        AquaSentry Intelligent Water System • Hyderabad HMWSSB Water Grid (12,304 km • 14.4L Connections)
      </footer>
    </div>
  );
}
