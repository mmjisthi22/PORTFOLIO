import React from 'react';

/**
 * Unified full-width block-based section container.
 * Eliminates uneven empty voids between adjacent sections across mobile, tablet, and desktop
 * while preserving consistent 1380px centered inner bounds and subtle obsidian block framing.
 */
export function SectionBlock({ id, className = '', containerClassName = '', children }) {
  return (
    <section id={id} className={`section-block ${className}`.trim()}>
      <div className={`site-container ${containerClassName}`.trim()}>{children}</div>
    </section>
  );
}

