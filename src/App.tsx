/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';

const LOGO_SRC = '/assets/aistudio/file_0000000098488211a27a828fe0b367ba_2cc3bda8.png';
const SPLASH_DURATION_MS = 3400;

const DESIGN_WIDTH = 1280;
const DESIGN_HEIGHT = 780;

export default function App() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [showSplash, setShowSplash] = useState(true);
  const [fadingOut, setFadingOut] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const lockLandscape = () => {
      const orientation = screen.orientation as
        | (ScreenOrientation & { lock?: (o: string) => Promise<void> })
        | undefined;
      if (orientation && typeof orientation.lock === 'function') {
        orientation.lock('landscape').catch(() => {});
      }
    };

    const fit = () => {
      const stage = stageRef.current;
      if (!stage) return;
      const w = window.visualViewport?.width ?? window.innerWidth;
      const h = window.visualViewport?.height ?? window.innerHeight;
      const isPortrait = h > w;
      const longSide = isPortrait ? h : w;
      const shortSide = isPortrait ? w : h;
      const scale = Math.min(1, longSide / DESIGN_WIDTH, shortSide / DESIGN_HEIGHT);

      stage.style.width = `${longSide / scale}px`;
      stage.style.height = `${shortSide / scale}px`;
      stage.style.left = '50%';
      stage.style.top = '50%';
      stage.style.transformOrigin = 'center center';
      stage.style.transform = `translate(-50%, -50%) ${isPortrait ? 'rotate(90deg) ' : ''}scale(${scale})`;
    };

    lockLandscape();
    fit();

    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', fit);
    window.addEventListener('orientationchange', lockLandscape);
    window.addEventListener('pointerdown', lockLandscape, { passive: true });
    window.visualViewport?.addEventListener('resize', fit);
    window.visualViewport?.addEventListener('scroll', fit);

    return () => {
      window.removeEventListener('resize', fit);
      window.removeEventListener('orientationchange', fit);
      window.removeEventListener('orientationchange', lockLandscape);
      window.removeEventListener('pointerdown', lockLandscape);
      window.visualViewport?.removeEventListener('resize', fit);
      window.visualViewport?.removeEventListener('scroll', fit);
    };
  }, []);

  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, (elapsed / SPLASH_DURATION_MS) * 100);
      setProgress(pct);
      if (elapsed < SPLASH_DURATION_MS) {
        rafId = requestAnimationFrame(tick);
      } else {
        setFadingOut(true);
        closeTimerRef.current = window.setTimeout(() => setShowSplash(false), 520);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  const dismissSplash = () => {
    if (fadingOut) return;
    setProgress(100);
    setFadingOut(true);
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => setShowSplash(false), 450);
  };

  const statusText =
    progress < 38
      ? 'Inisialisasi sistem biometrik...'
      : progress < 78
        ? 'Kalibrasi sensor QRMA-999...'
        : 'Sistem siap digunakan';

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#121e2e] select-none">
      <div
        ref={stageRef}
        className="fixed top-0 left-0 origin-top-left overflow-hidden bg-[#121e2e]"
      >
        <iframe
          src="/quantum-analyzer.html"
          title="QUANTUM ANALYZER"
          allow="autoplay; fullscreen; bluetooth; hid; usb"
          className="block w-full h-full border-0"
        />

        {showSplash && (
          <div
            role="dialog"
            aria-label="Layar pembuka Quantum Analyzer"
            onClick={dismissSplash}
            className={`absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#121e2e] bio-grid-bg cursor-pointer select-none transition-opacity duration-500 ${
              fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          >
            {/* Ambient radial glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute w-[420px] h-[420px] rounded-full bg-sky-400/12 blur-3xl bio-glow-breathe"
            />

          {/* Biometric Scanner Frame */}
          <div className="relative flex items-center justify-center w-60 h-60 sm:w-64 sm:h-64">
            {/* Corner registration ticks */}
            <span aria-hidden="true" className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-cyan-400/70" />
            <span aria-hidden="true" className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-cyan-400/70" />
            <span aria-hidden="true" className="absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-cyan-400/70" />
            <span aria-hidden="true" className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-cyan-400/70" />

            {/* Concentric biometric pulse rings */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute w-40 h-40 rounded-full border border-cyan-400/60 bio-pulse-ring"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute w-40 h-40 rounded-full border border-emerald-400/45 bio-pulse-ring-delay"
            />

            {/* Outer dashed rotating reticle */}
            <svg
              aria-hidden="true"
              viewBox="0 0 220 220"
              className="pointer-events-none absolute w-52 h-52 sm:w-56 sm:h-56 bio-spin-slow"
            >
              <circle
                cx="110"
                cy="110"
                r="102"
                fill="none"
                stroke="rgba(34,211,238,0.38)"
                strokeWidth="1.5"
                strokeDasharray="10 8"
              />
              <circle
                cx="110"
                cy="110"
                r="92"
                fill="none"
                stroke="rgba(52,211,153,0.45)"
                strokeWidth="1"
                strokeDasharray="36 180"
              />
            </svg>

            {/* Inner counter-rotating arc ring */}
            <svg
              aria-hidden="true"
              viewBox="0 0 180 180"
              className="pointer-events-none absolute w-44 h-44 sm:w-48 sm:h-48 bio-spin-reverse"
            >
              <circle
                cx="90"
                cy="90"
                r="82"
                fill="none"
                stroke="rgba(34,211,238,0.75)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray="55 120 35 120"
              />
            </svg>

            {/* Circular Logo with Laser Scan Sweep */}
            <div className="relative w-32 h-32 sm:w-36 sm:h-36 rounded-full overflow-hidden bg-white ring-2 ring-cyan-400/80 shadow-[0_0_32px_rgba(34,211,238,0.42)]">
              <img
                src={LOGO_SRC}
                alt="Logo Quantum Analyzer"
                className="w-full h-full object-cover"
              />
              {/* Scanning laser beam */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-10 bio-scan-beam bg-gradient-to-b from-transparent via-cyan-400/35 to-cyan-200/95 shadow-[0_3px_16px_rgba(34,211,238,0.85)]"
              />
            </div>
          </div>

          {/* Title */}
          <div className="relative mt-6 text-center">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-[0.14em] text-slate-100 uppercase">
              QUANTUM <span className="text-cyan-400 drop-shadow-[0_0_12px_rgba(34,211,238,0.65)]">ANALYZER</span>
            </h1>
          </div>

          {/* Live Biometric ECG Trace */}
          <div className="relative mt-3 w-64 sm:w-72 h-9 flex items-center justify-center">
            <svg viewBox="0 0 320 40" className="w-full h-full overflow-visible">
              <path
                d="M0 22 L70 22 L84 18 L94 26 L108 22 L126 22 L136 6 L148 36 L160 12 L170 22 L200 22 L214 14 L228 28 L240 22 L320 22"
                fill="none"
                stroke="rgba(34,211,238,0.2)"
                strokeWidth="1.5"
              />
              <path
                d="M0 22 L70 22 L84 18 L94 26 L108 22 L126 22 L136 6 L148 36 L160 12 L170 22 L200 22 L214 14 L228 28 L240 22 L320 22"
                fill="none"
                stroke="#22d3ee"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="bio-ecg-trace drop-shadow-[0_0_6px_rgba(34,211,238,0.9)]"
              />
            </svg>
          </div>

          {/* Minimal Calibration Progress */}
          <div className="relative mt-3 w-56 sm:w-64 space-y-2">
            <div className="h-1 w-full rounded-full bg-slate-800/90 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-[width] duration-75"
                style={{ width: `${Math.round(progress)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] font-mono text-cyan-200/80 tracking-wide">
              <span>{statusText}</span>
              <span className="tabular-nums">{Math.round(progress)}%</span>
            </div>
          </div>
          </div>
        )}
      </div>
    </main>
  );
}
