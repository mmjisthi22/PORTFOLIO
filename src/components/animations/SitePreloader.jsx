import React, { useEffect, useRef, useState } from 'react';
import {
  gsap,
  prefersReducedMotion,
  registerGsapPlugins,
  safeRefreshScrollTriggers,
} from './gsapConfig';

// Plays once per fresh page load/refresh; skipped on client-side SPA return from /admin
let hasPlayedBootSequence = false;

function buildBootSteps(workspaceLabel) {
  return [
    { id: '01', mod: 'core.init', desc: 'Mounting React runtime', metric: '18ms', at: 280 },
    { id: '02', mod: 'data.sync', desc: 'Fetching portfolio graph', metric: '42ms', at: 560 },
    { id: '03', mod: 'ui.shader', desc: 'Compiling fluted backdrop', metric: '29ms', at: 840 },
    { id: '04', mod: 'sec.guard', desc: 'Verifying route policies', metric: '14ms', at: 1120 },
    { id: '05', mod: 'app.ready', desc: `Launching ${workspaceLabel} workspace`, metric: 'OK', at: 1380 },
  ];
}

/**
 * Full-screen programming-runtime preloader matched to the site's obsidian + orange
 * fluted visual language. Runs once on initial site load, respects prefers-reduced-motion,
 * waits smoothly for portfolio data readiness (with a safety cap), and exits with a
 * glowing GSAP curtain reveal.
 */
export function SitePreloader({ isAppReady = true, monogram = 'MJ' }) {
  const workspaceSlug = String(monogram || 'dev')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '') || 'dev';
  const bootCommand = `npm run boot -- --target=${workspaceSlug}.dev`;
  const bootSteps = buildBootSteps(monogram || 'Portfolio');

  const [visible, setVisible] = useState(() => !prefersReducedMotion() && !hasPlayedBootSequence);
  const [typedLength, setTypedLength] = useState(0);
  const [activeStep, setActiveStep] = useState(-1);
  const [completedCount, setCompletedCount] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  const overlayRef = useRef(null);
  const stageRef = useRef(null);
  const readyRef = useRef(isAppReady);
  const sequenceDoneRef = useRef(false);
  const exitStartedRef = useRef(false);
  const progressProxyRef = useRef({ value: 0 });
  const exitTriggerRef = useRef(null);

  useEffect(() => {
    readyRef.current = isAppReady;
    if (isAppReady && sequenceDoneRef.current && !exitStartedRef.current) {
      exitTriggerRef.current?.();
    }
  }, [isAppReady]);

  useEffect(() => {
    if (!visible) return undefined;

    registerGsapPlugins();
    progressProxyRef.current.value = 0;
    sequenceDoneRef.current = false;
    exitStartedRef.current = false;

    // Lock scroll while the boot sequence plays
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    const timers = [];
    const intervals = [];
    const addTimer = (fn, ms) => {
      const id = window.setTimeout(fn, ms);
      timers.push(id);
      return id;
    };
    const addInterval = (fn, ms) => {
      const id = window.setInterval(fn, ms);
      intervals.push(id);
      return id;
    };

    const ctx = gsap.context(() => {
      // Crisp terminal card entrance
      if (stageRef.current) {
        gsap.fromTo(
          stageRef.current,
          { opacity: 0, y: 14, scale: 0.985 },
          { opacity: 1, y: 0, scale: 1, duration: 0.36, ease: 'power3.out' },
        );
      }
    }, overlayRef);

    // Wall-clock eased progress ticker (0% -> 94%) so progress stays locked with boot stages
    const bootStartedAt = Date.now();
    const bootDurationMs = 1380;
    const progressInterval = addInterval(() => {
      if (exitStartedRef.current) {
        window.clearInterval(progressInterval);
        return;
      }
      const t = Math.min(1, (Date.now() - bootStartedAt) / bootDurationMs);
      // Smooth cubic ease-out curve up to 94%
      const eased = 1 - Math.pow(1 - t, 2.2);
      const nextVal = Math.round(eased * 94);
      progressProxyRef.current.value = nextVal;
      setProgress(nextVal);
      if (t >= 1) {
        window.clearInterval(progressInterval);
      }
    }, 20);

    // Type the boot command cleanly character-by-character
    let charIdx = 0;
    const typeInterval = addInterval(() => {
      charIdx += 1;
      setTypedLength(charIdx);
      if (charIdx >= bootCommand.length) {
        window.clearInterval(typeInterval);
      }
    }, 14);

    // Step through each live program stage (final step completes when app is ready)
    bootSteps.forEach((step, idx) => {
      addTimer(() => {
        setActiveStep(idx);
      }, step.at);

      if (idx < bootSteps.length - 1) {
        addTimer(() => {
          setCompletedCount((prev) => Math.max(prev, idx + 1));
        }, step.at + 200);
      }
    });

    const finalizeDismiss = () => {
      hasPlayedBootSequence = true;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      setVisible(false);
      safeRefreshScrollTriggers();
    };

    const triggerExit = () => {
      if (exitStartedRef.current) return;
      exitStartedRef.current = true;
      window.clearInterval(progressInterval);
      setCompletedCount(bootSteps.length);
      setActiveStep(bootSteps.length);
      setIsFinished(true);

      // Snap smoothly from current % -> 100%
      const startVal = progressProxyRef.current.value;
      const finishStart = Date.now();
      const finishDuration = 180;
      const finishInterval = addInterval(() => {
        const t = Math.min(1, (Date.now() - finishStart) / finishDuration);
        const val = Math.round(startVal + (100 - startVal) * t);
        progressProxyRef.current.value = val;
        setProgress(val);
        if (t >= 1) {
          window.clearInterval(finishInterval);
          addTimer(() => {
            let dismissed = false;
            const safeDismiss = () => {
              if (dismissed) return;
              dismissed = true;
              finalizeDismiss();
            };

            const tl = gsap.timeline({ onComplete: safeDismiss });

            if (stageRef.current) {
              tl.to(stageRef.current, {
                y: -22,
                scale: 0.97,
                opacity: 0,
                duration: 0.24,
                ease: 'power3.in',
              });
            }

            if (overlayRef.current) {
              tl.to(
                overlayRef.current,
                {
                  yPercent: -100,
                  duration: 0.44,
                  ease: 'power4.inOut',
                },
                '-=0.1',
              );
            }

            // Guarantee dismissal even if browser throttles rAF in background tab
            addTimer(safeDismiss, 680);
          }, 140);
        }
      }, 16);
    };

    exitTriggerRef.current = triggerExit;

    // Mark animation sequence complete shortly after the final step begins
    addTimer(() => {
      sequenceDoneRef.current = true;
      if (readyRef.current) {
        triggerExit();
      }
    }, 1520);

    // Hard safety cap so slow or offline backends can never trap the visitor
    addTimer(() => {
      sequenceDoneRef.current = true;
      triggerExit();
    }, 2600);

    return () => {
      intervals.forEach((id) => window.clearInterval(id));
      timers.forEach((id) => window.clearTimeout(id));
      ctx.revert();
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  if (!visible) return null;

  const paddedProgress = String(progress).padStart(2, '0');
  const statusLabel = isFinished
    ? 'RUNTIME READY'
    : activeStep >= 3
      ? 'FINALIZING BUILD'
      : activeStep >= 1
        ? 'EXECUTING MODULES'
        : 'INITIALIZING ENGINE';

  return (
    <div
      ref={overlayRef}
      role="status"
      aria-live="polite"
      aria-label="Loading portfolio"
      className="preloader-backdrop fixed inset-0 z-[120] flex h-[100svh] w-screen flex-col items-center justify-center overflow-hidden border-b border-[#ff5c00]/55 px-4 shadow-[0_14px_48px_rgba(255,92,0,0.35)] will-change-transform"
    >
      {/* Top Edge Synchronized Luminous Progress Laser */}
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[2px] bg-white/[0.06]" aria-hidden="true">
        <div
          className="h-full w-full origin-left bg-gradient-to-r from-[#9a3412] via-[#ff5c00] to-[#ff9a52] shadow-[0_0_16px_rgba(255,92,0,0.9)] will-change-transform"
          style={{ transform: `scaleX(${progress / 100})` }}
        />
      </div>

      {/* Centered Ambient Warm Spotlight */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[320px] w-[320px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ff5c00]/14 blur-[95px] sm:h-[420px] sm:w-[480px]"
        aria-hidden="true"
      />

      {/* Main Runtime Console Stage */}
      <div ref={stageRef} className="relative z-10 w-full max-w-[540px]">
        {/* Brand Monogram Header */}
        <div className="mb-5 flex items-center justify-between px-1">
          <div className="flex items-center gap-3">
            <span className="bg-gradient-to-tr from-[#ff5c00] via-[#ff9d5c] to-white bg-clip-text font-['Sora'] text-2xl font-bold italic tracking-tighter text-transparent sm:text-3xl">
              {monogram}
            </span>
            <span className="h-4 w-px bg-white/15" aria-hidden="true" />
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-400">
              Portfolio Runtime
            </span>
          </div>
          <span className="font-mono text-[11px] tracking-wider text-zinc-500">
            v{new Date().getFullYear()}.1
          </span>
        </div>

        {/* Modern Dark Glass IDE Execution Window */}
        <div className="editorial-frame overflow-hidden border-white/15 bg-[#0c0c10]/95 shadow-[0_28px_80px_-20px_rgba(0,0,0,0.9)] backdrop-blur-xl">
          {/* Window Chrome Bar */}
          <div className="flex items-center justify-between border-b border-white/[0.09] bg-white/[0.025] px-4 py-3 sm:px-5">
            <div className="flex items-center gap-3">
              {/* Signature 3 Orange-to-Peach Accent Dots */}
              <span className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-[#ff5c00]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#ff8c38]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#ffd0ad]" />
              </span>
              <span className="font-mono text-[11px] text-zinc-400 sm:text-xs">
                {workspaceSlug}-dev — boot.ts
              </span>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider transition-colors ${
                isFinished
                  ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                  : 'border-[#ff5c00]/40 bg-[#ff5c00]/12 text-[#ff9a52]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isFinished ? 'bg-emerald-400' : 'animate-pulse bg-[#ff5c00]'
                }`}
                aria-hidden="true"
              />
              {isFinished ? 'READY' : 'RUNNING'}
            </span>
          </div>

          {/* Terminal Execution Body */}
          <div className="p-4 font-mono sm:p-6">
            {/* Active Typed Command Prompt */}
            <div className="flex items-center gap-2 border-b border-white/[0.07] pb-3.5 text-xs sm:text-[13px]">
              <span className="font-bold text-[#ff5c00]" aria-hidden="true">
                &gt;
              </span>
              <span className="text-zinc-500">$</span>
              <span className="truncate text-zinc-100">
                {bootCommand.slice(0, typedLength)}
              </span>
              <span
                className="preloader-cursor inline-block h-4 w-2 shrink-0 bg-[#ff5c00]"
                aria-hidden="true"
              />
            </div>

            {/* Live Program Execution Stages */}
            <div className="mt-4 space-y-2.5">
              {bootSteps.map((step, idx) => {
                const isDone = idx < completedCount;
                const isRunning = idx === activeStep && !isDone;
                const isShown = idx <= activeStep || isDone;

                return (
                  <div
                    key={step.id}
                    className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[11px] transition-all duration-200 sm:text-xs ${
                      isShown ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-20'
                    } ${
                      isRunning
                        ? 'bg-[#ff5c00]/[0.09] text-white'
                        : isDone
                          ? 'bg-transparent text-zinc-300'
                          : 'bg-transparent text-zinc-600'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
                      <span className="shrink-0 text-zinc-600">[{step.id}]</span>
                      <span
                        className={`shrink-0 font-medium ${
                          isRunning
                            ? 'text-[#ff7a29]'
                            : isDone
                              ? 'text-[#ff9a52]'
                              : 'text-zinc-600'
                        }`}
                      >
                        {step.mod}
                      </span>
                      <span className="truncate text-zinc-400">
                        {step.desc}
                      </span>
                    </div>

                    <div className="shrink-0 text-right">
                      {isDone ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400">
                          <span aria-hidden="true">✓</span>
                          <span className="text-[10px] text-zinc-400 sm:text-[11px]">
                            {step.metric}
                          </span>
                        </span>
                      ) : isRunning ? (
                        <span className="inline-flex items-center gap-1 text-[#ff7a29]">
                          <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#ff5c00]" />
                          <span className="text-[10px] uppercase">run</span>
                        </span>
                      ) : (
                        <span className="text-[10px] text-zinc-700">···</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Telemetry Progress Bar + Zen Dots Percentage Readout */}
            <div className="mt-5 border-t border-white/[0.08] pt-4">
              <div className="mb-2.5 flex items-end justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-zinc-500">
                    Process Status
                  </p>
                  <p className="mt-0.5 flex items-center gap-2 text-xs font-medium text-zinc-200">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isFinished ? 'bg-emerald-400' : 'bg-[#ff5c00]'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{statusLabel}</span>
                  </p>
                </div>

                <div
                  className={`font-pixel text-2xl leading-none tabular-nums tracking-tight transition-colors sm:text-3xl ${
                    isFinished ? 'text-[#ff7a29]' : 'text-white'
                  }`}
                >
                  {paddedProgress}
                  <span className="ml-0.5 text-base text-[#ff5c00] sm:text-lg">%</span>
                </div>
              </div>

              {/* Luminous Orange Progress Track with Subtle Segmented Ticks */}
              <div className="relative h-2.5 w-full overflow-hidden rounded-full border border-white/10 bg-white/[0.05]">
                <div
                  className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#9a3412] via-[#ff5c00] to-[#ff9a52] shadow-[0_0_20px_rgba(255,92,0,0.85)] will-change-transform"
                  style={{ transform: `scaleX(${progress / 100})` }}
                />
                <div
                  className="pointer-events-none absolute inset-0 opacity-30"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(90deg, transparent 0px, transparent 14px, rgba(7,7,9,0.9) 14px, rgba(7,7,9,0.9) 16px)',
                  }}
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
