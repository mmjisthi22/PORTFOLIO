import React, { useEffect, useRef } from 'react';
import { gsap, registerGsapPlugins, prefersReducedMotion, isLowPowerClient } from './gsapConfig';

/**
 * GSAP clip-path & subtle zoom image reveal triggered cleanly on scroll.
 * Always leaves content immediately visible when reduced motion is active.
 */
export function ClipRevealImage({ src, alt, className = '', imgClassName = '', loading = 'lazy' }) {
  const frameRef = useRef(null);
  const imgRef = useRef(null);

  useEffect(() => {
    registerGsapPlugins();
    if (!frameRef.current || !imgRef.current || prefersReducedMotion() || isLowPowerClient()) {
      return undefined;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: frameRef.current,
          start: 'top 85%',
          once: true,
        },
      });

      tl.fromTo(
        frameRef.current,
        { clipPath: 'inset(10% 0% 10% 0% round 16px)', opacity: 0.6 },
        {
          clipPath: 'inset(0% 0% 0% 0% round 16px)',
          opacity: 1,
          duration: 0.8,
          ease: 'power3.out',
          clearProps: 'clipPath,opacity',
        },
      ).fromTo(
        imgRef.current,
        { scale: 1.08 },
        {
          scale: 1,
          duration: 0.9,
          ease: 'power3.out',
          clearProps: 'transform',
        },
        0,
      );
    }, frameRef);

    return () => ctx.revert();
  }, [src]);

  return (
    <div ref={frameRef} className={`overflow-hidden ${className}`}>
      <img ref={imgRef} src={src} alt={alt} loading={loading} className={imgClassName} />
    </div>
  );
}

