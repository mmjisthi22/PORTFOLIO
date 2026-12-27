import React, { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion, isLowPowerClient } from './gsapConfig';

/**
 * Reusable GSAP + IntersectionObserver reveal container.
 * Immune to stale scroll-height caches from lazy-loaded sections, expanding accordions,
 * or async image loads, ensuring lower-page sections never remain stuck invisible.
 */
export function ScrollReveal({
  children,
  className = '',
  y = 24,
  duration = 0.65,
  delay = 0,
  staggerSelector = null,
}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    const targets = staggerSelector ? Array.from(el.querySelectorAll(staggerSelector)) : [el];
    if (!targets.length) return undefined;

    const reducedY = isLowPowerClient() ? Math.min(y, 12) : y;
    const reducedDuration = isLowPowerClient() ? Math.min(duration, 0.42) : duration;

    let revealed = false;
    let ctx = null;

    const playReveal = () => {
      if (revealed) return;
      revealed = true;
      ctx = gsap.context(() => {
        gsap.to(targets, {
          y: 0,
          opacity: 1,
          duration: reducedDuration,
          delay,
          stagger: staggerSelector ? 0.07 : 0,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          overwrite: 'auto',
        });
      }, ref);
    };

    const isNearViewportOrBottom = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight || 800;
      const nearBottom = window.scrollY + vh >= document.documentElement.scrollHeight - 64;
      return rect.top <= vh + 48 || nearBottom;
    };

    // Hide only while genuinely below the viewport; immediately reveal if already in view
    gsap.set(targets, { y: reducedY, opacity: 0 });

    if (isNearViewportOrBottom()) {
      playReveal();
      return () => {
        ctx?.revert();
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          window.removeEventListener('scroll', onScrollCheck);
          playReveal();
        }
      },
      { rootMargin: '0px 0px 80px 0px', threshold: 0.01 },
    );

    const onScrollCheck = () => {
      if (isNearViewportOrBottom()) {
        observer.disconnect();
        window.removeEventListener('scroll', onScrollCheck);
        playReveal();
      }
    };

    observer.observe(el);
    window.addEventListener('scroll', onScrollCheck, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScrollCheck);
      ctx?.revert();
      gsap.set(targets, { clearProps: 'transform,opacity' });
    };
  }, [y, duration, delay, staggerSelector]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/**
 * Animates ONLY genuine numerical portfolio statistics (e.g. actual count of published projects/skills).
 */
export function AnimatedCounter({ value, suffix = '', className = '' }) {
  const numRef = useRef(null);
  const safeVal = Number.isFinite(Number(value)) ? Number(value) : 0;

  useEffect(() => {
    const el = numRef.current;
    if (!el) return undefined;

    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      el.textContent = `${safeVal}${suffix}`;
      return undefined;
    }

    let animated = false;
    let ctx = null;

    const run = () => {
      if (animated) return;
      animated = true;
      const obj = { val: 0 };
      ctx = gsap.context(() => {
        gsap.to(obj, {
          val: safeVal,
          duration: 1.05,
          ease: 'power2.out',
          snap: { val: 1 },
          onUpdate: () => {
            el.textContent = `${Math.round(obj.val)}${suffix}`;
          },
        });
      }, numRef);
    };

    const rect = el.getBoundingClientRect();
    if (rect.top <= (window.innerHeight || 800)) {
      run();
      return () => ctx?.revert();
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          run();
        }
      },
      { rootMargin: '0px 0px 40px 0px', threshold: 0.05 },
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      ctx?.revert();
    };
  }, [safeVal, suffix]);

  return (
    <span ref={numRef} className={className}>
      {safeVal}
      {suffix}
    </span>
  );
}

