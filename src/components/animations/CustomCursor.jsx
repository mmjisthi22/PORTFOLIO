import React, { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion, isLowPowerClient } from './gsapConfig';

/**
 * Refined desktop-only custom orange ring & core cursor powered by gsap.quickTo.
 * Automatically disabled on touch pointers, reduced-motion mode, and low-power devices.
 */
export function CustomCursor({ enabled = true }) {
  const dotRef = useRef(null);
  const ringRef = useRef(null);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return undefined;
    if (prefersReducedMotion() || isLowPowerClient()) return undefined;
    const isFinePointer = window.matchMedia?.('(pointer: fine)').matches;
    if (!isFinePointer) return undefined;

    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return undefined;

    gsap.set([dot, ring], { xPercent: -50, yPercent: -50, opacity: 0 });

    const moveDotX = gsap.quickTo(dot, 'x', { duration: 0.12, ease: 'power3.out' });
    const moveDotY = gsap.quickTo(dot, 'y', { duration: 0.12, ease: 'power3.out' });
    const moveRingX = gsap.quickTo(ring, 'x', { duration: 0.32, ease: 'power3.out' });
    const moveRingY = gsap.quickTo(ring, 'y', { duration: 0.32, ease: 'power3.out' });

    let visible = false;

    const handleMove = (e) => {
      if (!visible && e.movementX === 0 && e.movementY === 0) return;
      if (!visible) {
        visible = true;
        gsap.to([dot, ring], { opacity: 1, duration: 0.25 });
      }
      moveDotX(e.clientX);
      moveDotY(e.clientY);
      moveRingX(e.clientX);
      moveRingY(e.clientY);
    };

    const handleOver = (e) => {
      const interactive = e.target?.closest?.('a, button, [role="button"], input, textarea, select, [data-cursor="hover"]');
      if (interactive) {
        gsap.to(ring, {
          scale: 1.75,
          borderColor: 'rgba(255, 92, 0, 0.9)',
          backgroundColor: 'rgba(255, 92, 0, 0.08)',
          duration: 0.22,
          ease: 'power2.out',
        });
        gsap.to(dot, { scale: 0.6, duration: 0.22 });
      }
    };

    const handleOut = (e) => {
      const interactive = e.target?.closest?.('a, button, [role="button"], input, textarea, select, [data-cursor="hover"]');
      if (interactive) {
        gsap.to(ring, {
          scale: 1,
          borderColor: 'rgba(255, 92, 0, 0.45)',
          backgroundColor: 'transparent',
          duration: 0.22,
          ease: 'power2.out',
        });
        gsap.to(dot, { scale: 1, duration: 0.22 });
      }
    };

    const handleLeave = () => {
      visible = false;
      gsap.to([dot, ring], { opacity: 0, duration: 0.2 });
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('pointerover', handleOver, { passive: true });
    document.addEventListener('pointerout', handleOut, { passive: true });
    document.documentElement.addEventListener('mouseleave', handleLeave);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      document.removeEventListener('pointerover', handleOver);
      document.removeEventListener('pointerout', handleOut);
      document.documentElement.removeEventListener('mouseleave', handleLeave);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[90] hidden lg:block" aria-hidden="true">
      <div
        ref={ringRef}
        className="fixed left-0 top-0 h-9 w-9 rounded-full border border-[#ff5c00]/45 opacity-0 will-change-transform"
      />
      <div
        ref={dotRef}
        className="fixed left-0 top-0 h-2 w-2 rounded-full bg-[#ff5c00] opacity-0 will-change-transform"
      />
    </div>
  );
}

