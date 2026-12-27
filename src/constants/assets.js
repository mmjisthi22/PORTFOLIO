/**
 * Centralized asset paths and image resolution utilities.
 * Reuses the existing assets/HERO.png (and its optimized WebP/PNG outputs in src/assets/images/).
 */
import heroPortraitWebp from '@/assets/images/hero-portrait.webp';
import heroPortraitSmWebp from '@/assets/images/hero-portrait-sm.webp';
import heroPortraitPng from '@/assets/images/hero-portrait.png';
import { createDocumentedPlaceholderSvg } from './placeholderSvg.js';

export const LOCAL_ASSETS = {
  heroPortrait: {
    webp: heroPortraitWebp,
    webpSmall: heroPortraitSmWebp,
    fallback: heroPortraitPng,
    originalPath: 'assets/HERO.png',
    alt: 'Developer portrait',
  },
  ogImage: '/images/og-cover.png',
  favicon: '/favicon/favicon.svg',
};

export { createDocumentedPlaceholderSvg };
