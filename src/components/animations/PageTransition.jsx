import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import {
  gsap,
  registerGsapPlugins,
  prefersReducedMotion,
  safeRefreshScrollTriggers,
} from './gsapConfig';
import {
  MOTION_EASE,
  getNavigationDirection,
  getResponsiveMotionProfile,
} from './motionSystem';

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

function matchesScope(pathname, scope) {
  if (scope === 'public') return !pathname.startsWith('/admin');
  if (scope === 'admin') return pathname.startsWith('/admin') && pathname !== '/admin/login';
  return true;
}

function defaultRouteKey(loc) {
  return loc.pathname;
}

function scrollToLocationTarget(loc, reduced) {
  if (typeof window === 'undefined') return;
  if (loc.hash) {
    const targetId = loc.hash.slice(1);
    requestAnimationFrame(() => {
      const el = document.getElementById(targetId);
      if (el) {
        el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
      }
    });
    return;
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
}

/**
 * Global GSAP-powered Page Transition Engine integrated with React Router.
 *
 * Supports true exit + enter transitions by freezing `displayLocation` during
 * departure so route params (`useParams`, `useSearchParams`) never flash mid-exit.
 * Handles link clicks, CTA buttons, card clicks, sidebar links, programmatic
 * `navigate()`, browser Back/Forward (`POP`), rapid repeated clicks, and
 * `prefers-reduced-motion`.
 */
export function PageTransition({
  children,
  scope = 'all',
  variant = 'public',
  getRouteKey = defaultRouteKey,
  showProgressBar = false,
  showVeil = false,
  className = '',
}) {
  const location = useLocation();
  const navType = useNavigationType();
  const reduced = useReducedMotion();

  const [displayLocation, setDisplayLocation] = useState(location);

  const stageRef = useRef(null);
  const barRef = useRef(null);
  const veilRef = useRef(null);

  const phaseRef = useRef('idle'); // 'idle' | 'exiting' | 'entering'
  const pendingLocationRef = useRef(location);
  const directionRef = useRef(1);
  const navTypeRef = useRef(navType);
  const isFirstRenderRef = useRef(true);
  const exitTweenRef = useRef(null);
  const exitTimerRef = useRef(null);
  const barTimelineRef = useRef(null);

  // Sync instantly when reduced motion is enabled (checks both hook state & live media query)
  const isReduced = reduced || prefersReducedMotion();
  const effectiveLocation = isReduced && matchesScope(location.pathname, scope) ? location : displayLocation;
  const effectiveKey = getRouteKey(effectiveLocation);
  const effectiveLocationRef = useRef(effectiveLocation);
  effectiveLocationRef.current = effectiveLocation;

  // Clean up any in-flight exit timers/tweens on unmount
  useEffect(() => {
    return () => {
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
      exitTweenRef.current?.kill();
      barTimelineRef.current?.kill();
    };
  }, []);

  // Phase 1: Detect navigation & run smooth exit before swapping displayLocation
  useEffect(() => {
    registerGsapPlugins();

    if (!matchesScope(location.pathname, scope)) {
      return undefined;
    }

    const currentKey = getRouteKey(displayLocation);
    const nextKey = getRouteKey(location);

    if (reduced || prefersReducedMotion()) {
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
      exitTweenRef.current?.kill();
      phaseRef.current = 'idle';
      if (displayLocation.key !== location.key || displayLocation.pathname !== location.pathname || displayLocation.search !== location.search || displayLocation.hash !== location.hash) {
        setDisplayLocation(location);
      }
      scrollToLocationTarget(location, true);
      safeRefreshScrollTriggers();
      return undefined;
    }

    // Same route key (hash jump, query update, or rapid click back to current page)
    if (nextKey === currentKey) {
      pendingLocationRef.current = location;

      if (phaseRef.current === 'exiting') {
        if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current);
        exitTweenRef.current?.kill();
        phaseRef.current = 'idle';
        if (stageRef.current) {
          gsap.to(stageRef.current, {
            opacity: 1,
            x: 0,
            y: 0,
            scale: 1,
            duration: 0.18,
            ease: MOTION_EASE.enter,
            clearProps: 'transform,opacity',
          });
        }
        if (barRef.current) {
          gsap.to(barRef.current, { opacity: 0, scaleX: 0, duration: 0.15 });
        }
        if (veilRef.current) {
          gsap.to(veilRef.current, { opacity: 0, duration: 0.15 });
        }
      }

      if (
        displayLocation.pathname !== location.pathname ||
        displayLocation.search !== location.search ||
        displayLocation.hash !== location.hash
      ) {
        setDisplayLocation(location);
      }
      if (location.hash) {
        scrollToLocationTarget(location, false);
      }
      return undefined;
    }

    // Genuine route transition
    pendingLocationRef.current = location;
    navTypeRef.current = navType;
    directionRef.current = getNavigationDirection(displayLocation.pathname, location.pathname, navType);

    // If an exit is already in-flight (rapid repeated clicks), let it finish and swap to latest target
    if (phaseRef.current === 'exiting') {
      return undefined;
    }

    phaseRef.current = 'exiting';
    const profile = getResponsiveMotionProfile();
    const isAdmin = variant === 'admin';
    const baseExit = navType === 'POP' ? profile.popExit : profile.pageExit;
    const exitDur = isAdmin ? Math.min(baseExit, 0.14) : baseExit;
    const dir = directionRef.current;

    // Luminous top orange navigation beam
    if (showProgressBar && barRef.current) {
      barTimelineRef.current?.kill();
      gsap.set(barRef.current, { opacity: 1, scaleX: 0.08 });
      barTimelineRef.current = gsap.to(barRef.current, {
        scaleX: 0.64,
        duration: Math.max(exitDur, 0.14),
        ease: 'power2.out',
      });
    }

    if (showVeil && veilRef.current && variant !== 'admin') {
      gsap.to(veilRef.current, {
        opacity: 1,
        duration: Math.max(exitDur * 0.85, 0.12),
        ease: 'power2.out',
      });
    }

    let swapped = false;
    const commitSwap = () => {
      if (swapped) return;
      swapped = true;
      if (exitTimerRef.current) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
      phaseRef.current = 'entering';
      setDisplayLocation(pendingLocationRef.current);
    };

    if (!stageRef.current || exitDur <= 0) {
      commitSwap();
      return undefined;
    }

    exitTweenRef.current?.kill();
    exitTweenRef.current = gsap.to(stageRef.current, {
      opacity: 0,
      x: isAdmin ? 0 : -dir * Math.round(profile.shiftX * 0.65),
      y: isAdmin ? -4 : -6,
      scale: isAdmin ? 0.996 : profile.scaleFrom,
      duration: exitDur,
      ease: MOTION_EASE.exit,
      overwrite: 'auto',
      force3D: true,
      onComplete: commitSwap,
    });

    // Safety net ensures navigation never hangs even in background/throttled tabs
    exitTimerRef.current = window.setTimeout(commitSwap, Math.round(exitDur * 1000) + 120);

    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location, displayLocation.pathname, navType, reduced, scope, variant]);

  // Phase 2: Scroll management + coordinated entrance once displayLocation swaps
  useIsoLayoutEffect(() => {
    registerGsapPlugins();
    const el = stageRef.current;
    const locSnapshot = effectiveLocationRef.current;

    const isInitial = isFirstRenderRef.current;
    isFirstRenderRef.current = false;

    if (!isInitial) {
      scrollToLocationTarget(locSnapshot, reduced || prefersReducedMotion());
    } else if (locSnapshot.hash) {
      scrollToLocationTarget(locSnapshot, reduced || prefersReducedMotion());
    }

    if (!el || reduced || prefersReducedMotion()) {
      if (el) gsap.set(el, { clearProps: 'transform,opacity' });
      if (barRef.current) gsap.set(barRef.current, { opacity: 0, scaleX: 0 });
      if (veilRef.current) gsap.set(veilRef.current, { opacity: 0 });
      phaseRef.current = 'idle';
      safeRefreshScrollTriggers();
      return undefined;
    }

    // On initial load, zone wrapper stays static (inner view / SitePreloader / Hero own entrance)
    if (isInitial && (variant === 'zone' || (locSnapshot.pathname === '/' && variant === 'public'))) {
      gsap.set(el, { clearProps: 'transform,opacity' });
      phaseRef.current = 'idle';
      safeRefreshScrollTriggers();
      return undefined;
    }

    const profile = getResponsiveMotionProfile();
    const isAdmin = variant === 'admin';
    const isPop = navTypeRef.current === 'POP';
    const rawEnter = isInitial ? profile.pageEnter * 0.85 : isPop ? profile.popEnter : profile.pageEnter;
    const enterDur = isAdmin ? Math.min(rawEnter, 0.24) : rawEnter;
    const dir = isInitial ? 0 : directionRef.current;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        {
          opacity: 0,
          x: isAdmin ? 0 : dir * profile.shiftX,
          y: isAdmin ? 8 : profile.shiftY,
          scale: isInitial || isAdmin ? 0.996 : profile.scaleFrom,
        },
        {
          opacity: 1,
          x: 0,
          y: 0,
          scale: 1,
          duration: enterDur,
          ease: MOTION_EASE.enter,
          force3D: true,
          clearProps: 'transform,opacity',
          onComplete: () => {
            phaseRef.current = 'idle';
            safeRefreshScrollTriggers();
          },
        },
      );
    }, stageRef);

    // Complete luminous orange progress bar & dissolve subtle ambient veil
    if (showProgressBar && barRef.current && !isInitial) {
      barTimelineRef.current?.kill();
      barTimelineRef.current = gsap
        .timeline()
        .to(barRef.current, {
          scaleX: 1,
          duration: Math.max(enterDur * 0.5, 0.14),
          ease: 'power2.out',
        })
        .to(barRef.current, {
          opacity: 0,
          duration: 0.22,
          ease: 'power2.out',
        })
        .set(barRef.current, { scaleX: 0 });
    }

    if (showVeil && veilRef.current) {
      gsap.to(veilRef.current, {
        opacity: 0,
        duration: Math.max(enterDur * 0.75, 0.18),
        ease: 'power2.out',
      });
    }

    return () => {
      ctx.revert();
    };
  }, [effectiveKey, reduced, showProgressBar, showVeil, variant]);

  const content = typeof children === 'function' ? children(effectiveLocation) : children;

  return (
    <>
      {showProgressBar && <div ref={barRef} className="route-transition-bar" aria-hidden="true" />}
      {showVeil && <div ref={veilRef} className="route-transition-veil" aria-hidden="true" />}
      <div
        ref={stageRef}
        data-transition-key={effectiveKey}
        className={className}
      >
        {content}
      </div>
    </>
  );
}

/**
 * Coordinates subtle staggered entrance of key above-the-fold page elements
 * (`[data-page-enter]`) whenever a lazy or eager page mounts.
 * Safe under reduced-motion and cleans up automatically via gsap.context.
 */
export function PageEntrance({ children, className = '' }) {
  const ref = useRef(null);

  useEffect(() => {
    registerGsapPlugins();
    const root = ref.current;
    if (!root || prefersReducedMotion()) return undefined;

    const profile = getResponsiveMotionProfile();
    if (profile.reduced) return undefined;

    const items = root.querySelectorAll('[data-page-enter]');
    if (!items.length) return undefined;

    const ctx = gsap.context(() => {
      gsap.from(items, {
        y: Math.min(profile.shiftY, 14),
        opacity: 0,
        duration: Math.min(profile.pageEnter + 0.08, 0.44),
        stagger: profile.stagger,
        delay: 0.03,
        ease: MOTION_EASE.enter,
        force3D: true,
        clearProps: 'transform,opacity',
      });
    }, ref);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
