'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ShieldCheck, Play, ArrowRight, Sparkles, CheckCircle2, Lock, Radio } from 'lucide-react';

interface StudentNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseRadius: number;
  claimed: boolean;
  pulsePhase: number;
  id: number;
}

export function HeroConstellation() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [claimedCount, setClaimedCount] = useState(14);
  const [isRunning, setIsRunning] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = canvas.parentElement?.clientWidth || 600);
    let height = (canvas.height = canvas.parentElement?.clientHeight || 450);

    const handleResize = () => {
      if (!canvas || !canvas.parentElement) return;
      width = canvas.width = canvas.parentElement.clientWidth;
      height = canvas.height = canvas.parentElement.clientHeight;
    };
    window.addEventListener('resize', handleResize);

    // Initialize 60 student nodes arranged in orbits around the central teacher hub
    const nodes: StudentNode[] = [];
    const nodeCount = 60;
    const centerX = width / 2;
    const centerY = height / 2;

    for (let i = 0; i < nodeCount; i++) {
      const angle = (i / nodeCount) * Math.PI * 2 + (Math.random() * 0.4 - 0.2);
      const distance = 60 + Math.random() * (Math.min(width, height) * 0.42);
      nodes.push({
        x: centerX + Math.cos(angle) * distance,
        y: centerY + Math.sin(angle) * distance,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        baseRadius: Math.random() * 2 + 3,
        claimed: i < 14,
        pulsePhase: Math.random() * Math.PI * 2,
        id: i,
      });
    }

    // Interval to simulate students joining and claiming
    const interval = setInterval(() => {
      setClaimedCount((prev) => {
        const next = prev < 58 ? prev + 1 : 12;
        nodes.forEach((n, idx) => {
          n.claimed = idx < next;
        });
        return next;
      });
    }, 1200);

    // Intersection observer to pause rendering when off-screen
    const observer = new IntersectionObserver(([entry]) => {
      setIsRunning(entry.isIntersecting);
    });
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    // Canvas render loop
    let lastTime = performance.now();
    const render = (time: number) => {
      const dt = (time - lastTime) / 1000;
      lastTime = time;

      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;

      // Draw faint concentric range circles from the Teacher Hub
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.15)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      [80, 140, 200].forEach((r) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // Draw Central Teacher Hub
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, Math.PI * 2);
      ctx.fillStyle = '#F59E0B';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#111827';
      ctx.stroke();

      // Hub radar pulse
      const pulseSize = 14 + (Math.sin(time / 400) + 1) * 8;
      ctx.beginPath();
      ctx.arc(cx, cy, pulseSize, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Hub label
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('HUB', cx, cy + 3);

      // Draw student nodes & connection lines to the hub
      nodes.forEach((n) => {
        n.x += n.vx;
        n.y += n.vy;

        // Keep within bounds
        if (n.x < 20 || n.x > width - 20) n.vx *= -1;
        if (n.y < 20 || n.y > height - 20) n.vy *= -1;

        const distToCenter = Math.hypot(n.x - cx, n.y - cy);

        // Draw connecting cryptographical verification beam if claimed
        if (n.claimed) {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(n.x, n.y);
          ctx.strokeStyle = 'rgba(16, 185, 129, 0.25)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        // Draw node
        ctx.beginPath();
        const r = n.claimed ? n.baseRadius + Math.sin(time / 300 + n.pulsePhase) * 1 : n.baseRadius;
        ctx.arc(n.x, n.y, Math.max(2, r), 0, Math.PI * 2);
        ctx.fillStyle = n.claimed ? '#10B981' : '#94A3B8';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#111827';
        ctx.stroke();
      });

      if (isRunning) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      clearInterval(interval);
      window.removeEventListener('resize', handleResize);
      observer.disconnect();
    };
  }, [isRunning]);

  return (
    <section ref={containerRef} className="relative pt-8 sm:pt-14 pb-16 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Column: Manifesto & CTAs */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-amber-400 text-stone-950 font-black text-xs uppercase tracking-wider border-2 border-stone-900 shadow-neo-sm">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              <span>India-First Presence Protocol</span>
            </div>

            <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-stone-950 dark:text-stone-50 leading-[1.08]">
              Proof of presence,{' '}
              <span className="bg-amber-400 dark:bg-amber-500 text-stone-950 px-2 py-0.5 inline-block -rotate-1 border-2 border-stone-950 shadow-neo-sm">
                not proof of face.
              </span>
            </h1>

            <p className="text-lg sm:text-xl text-stone-700 dark:text-stone-300 font-medium leading-relaxed max-w-2xl">
              Traditional attendance apps trust a single signal—a face photo, a forwarded WhatsApp QR, or a GPS spoof. Upasthiti layers rotating cryptographic proximity tokens, hardware-signed claims, unpredictable spot-checks, and tamper-evident hash chains.
            </p>

            {/* Neo-brutalist Value Pills */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3 py-2">
              <div className="neo-box-sm p-3 bg-white dark:bg-stone-900">
                <span className="block text-2xl font-black text-amber-600 dark:text-amber-400 font-mono">
                  &lt; 60s
                </span>
                <span className="text-[11px] font-bold text-stone-600 dark:text-stone-400">
                  Full 60-student class check-in
                </span>
              </div>
              <div className="neo-box-sm p-3 bg-white dark:bg-stone-900">
                <span className="block text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                  Zero
                </span>
                <span className="text-[11px] font-bold text-stone-600 dark:text-stone-400">
                  Central face biometric databases
                </span>
              </div>
              <div className="neo-box-sm p-3 bg-white dark:bg-stone-900">
                <span className="block text-2xl font-black text-indigo-600 dark:text-indigo-400 font-mono">
                  100%
                </span>
                <span className="text-[11px] font-bold text-stone-600 dark:text-stone-400">
                  Offline verifiable hash chain
                </span>
              </div>
            </div>

            {/* Primary Action Buttons */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/demo"
                className="neo-btn bg-amber-400 hover:bg-amber-300 text-stone-950 px-6 py-3.5 text-base font-black shadow-neo hover:translate-x-0.5 hover:translate-y-0.5"
              >
                <span>Launch Interactive Demo</span>
                <ArrowRight className="w-5 h-5 ml-2" />
              </Link>
              <a
                href="#how-it-works"
                className="neo-btn bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 px-5 py-3.5 text-base font-bold shadow-neo"
              >
                <span>Read Protocol Spec</span>
              </a>
            </div>
          </div>

          {/* Right Column: WebGL / Interactive 60-Student Constellation Box */}
          <div className="lg:col-span-5">
            <div className="neo-box bg-white dark:bg-stone-900 p-4 sm:p-5 relative overflow-hidden">
              <div className="flex items-center justify-between pb-3 border-b-2 border-stone-900 dark:border-stone-100 mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-red-500 border border-black rounded-full" />
                  <div className="w-3 h-3 bg-amber-500 border border-black rounded-full" />
                  <div className="w-3 h-3 bg-emerald-500 border border-black rounded-full" />
                  <span className="text-xs font-mono font-bold text-stone-600 dark:text-stone-400 ml-2">
                    LIVE_CONSTELLATION_ROOM
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping inline-block" />
                  <span>{claimedCount} / 60 PRESENT</span>
                </div>
              </div>

              {/* Canvas viewport */}
              <div className="relative w-full h-[320px] sm:h-[360px] bg-stone-50 dark:bg-stone-950 border-2 border-stone-900 dark:border-stone-700 overflow-hidden">
                <canvas ref={canvasRef} className="w-full h-full block" />

                {/* Floating micro-badges */}
                <div className="absolute top-3 left-3 bg-white/90 dark:bg-stone-900/90 border border-stone-800 px-2 py-1 text-[10px] font-mono shadow-sm">
                  ⚡ 5s HMAC Token Rotating
                </div>
                <div className="absolute bottom-3 right-3 bg-white/90 dark:bg-stone-900/90 border border-stone-800 px-2 py-1 text-[10px] font-mono shadow-sm">
                  🔒 Passkey Hardware Bound
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between text-xs font-mono text-stone-500 dark:text-stone-400">
                <span>Teacher Hub (BLE + Rotating QR)</span>
                <span>Sub-60s Convergence</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
