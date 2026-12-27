import React, { useEffect, useRef } from 'react';
import { gsap, prefersReducedMotion, isLowPowerClient } from './gsapConfig';

/**
 * Subtle magnetic desktop hover accent powered by GSAP quickTo.
 * Automatically degrades to static positioning on touch / reduced-motion devices.
 */
export function MagneticWrap({ children, strength = 0.22, className = 'inline-block' }) {
  const wrapRef = useRef(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || prefersReducedMotion() || isLowPowerClient()) return undefined;
    if (!window.matchMedia?.('(pointer: fine)').matches) return undefined;

    const xTo = gsap.quickTo(el, 'x', { duration: 0.35, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.35, ease: 'power3.out' });

    const onMove = (e) => {
      const rect = el.getBoundingClientRect();
      const relX = (e.clientX - (rect.left + rect.width / 2)) * strength;
      const relY = (e.clientY - (rect.top + rect.height / 2)) * strength;
      xTo(relX);
      yTo(relY);
    };

    const onLeave = () => {
      xTo(0);
      yTo(0);
    };

    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave);

    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, [strength]);

  return (
    <span ref={wrapRef} className={className}>
      {children}
    </span>
  );
}

