/**
 * Dynamic Project Color Theme Engine
 *
 * Extracts the dominant visual accent color directly from any uploaded project thumbnail
 * (via offscreen canvas hue-bucket weighting) and generates an accessible, dark-mode-tuned
 * palette scoped to the Project Details page via CSS custom properties.
 *
 * Never hardcodes colors per project; gracefully falls back to the portfolio's signature
 * obsidian + orange theme if an image is monochrome, unavailable, or blocks CORS pixel reads.
 */

const SAMPLE_SIZE = 64;
const HUE_BUCKETS = 24; // 15 deg per bucket
const THEME_SESSION_KEY = 'mj_project_theme_cache_v1';
const themeCache = new Map();

function readPersistedTheme(imageUrl) {
  if (typeof window === 'undefined' || !imageUrl) return null;
  try {
    const raw = window.sessionStorage.getItem(THEME_SESSION_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw);
    const hit = map?.[imageUrl];
    if (hit && typeof hit.accent === 'string' && typeof hit.accentRgb === 'string') {
      themeCache.set(imageUrl, hit);
      return hit;
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function persistTheme(imageUrl, theme) {
  if (typeof window === 'undefined' || !imageUrl || !theme?.isExtracted) return;
  try {
    const raw = window.sessionStorage.getItem(THEME_SESSION_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map[imageUrl] = theme;
    window.sessionStorage.setItem(THEME_SESSION_KEY, JSON.stringify(map));
  } catch {
    // Ignore quota / private mode restrictions
  }
}

export const DEFAULT_PROJECT_THEME = Object.freeze({
  accent: '#ff5c00',
  accentBright: '#ff8a47',
  accentDeep: '#9a3412',
  accentRgb: '255, 92, 0',
  accentBrightRgb: '255, 138, 71',
  accentDeepRgb: '154, 52, 18',
  onAccent: '#ffffff',
  hue: 22,
  isExtracted: false,
});

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;
  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));
    if (max === rn) {
      h = ((gn - bn) / delta) % 6;
    } else if (max === gn) {
      h = (bn - rn) / delta + 2;
    } else {
      h = (rn - gn) / delta + 4;
    }
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }

  return { h, s, l };
}

export function hslToRgb(h, s, l) {
  const hue = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hue < 60) [r1, g1, b1] = [c, x, 0];
  else if (hue < 120) [r1, g1, b1] = [x, c, 0];
  else if (hue < 180) [r1, g1, b1] = [0, c, x];
  else if (hue < 240) [r1, g1, b1] = [0, x, c];
  else if (hue < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

function rgbToHex(r, g, b) {
  return `#${[r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('')}`;
}

function relativeLuminance(r, g, b) {
  const toLinear = (c) => {
    const n = c / 255;
    return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * Computes perceptual dark-mode theme tokens from an extracted dominant RGB color.
 * Preserves the exact hue of the thumbnail while tuning saturation/lightness so accents
 * remain vivid, harmonious, and WCAG-readable on #09090b obsidian backgrounds.
 */
export function buildProjectThemeFromRgb(r, g, b) {
  const { h, s } = rgbToHsl(r, g, b);

  // Perceptual lightness calibration by hue band so blues/reds/greens/ambers all pop evenly on obsidian
  let targetAccentL = 0.52;
  let targetBrightL = 0.7;

  if (h >= 200 && h <= 265) {
    // Royal blue / cobalt / indigo need slightly higher lightness on dark surfaces
    targetAccentL = 0.58;
    targetBrightL = 0.73;
  } else if (h >= 340 || h <= 15) {
    // Crimson / red
    targetAccentL = 0.56;
    targetBrightL = 0.72;
  } else if (h >= 100 && h <= 165) {
    // Forest / emerald green
    targetAccentL = 0.45;
    targetBrightL = 0.65;
  } else if (h >= 40 && h <= 70) {
    // Amber / gold / yellow
    targetAccentL = 0.52;
    targetBrightL = 0.68;
  }

  const accentSat = clamp(Math.max(s, 0.72), 0.7, 0.92);
  const brightSat = clamp(accentSat * 0.95, 0.68, 0.94);
  const deepSat = clamp(accentSat * 0.92, 0.62, 0.88);

  const primary = hslToRgb(h, accentSat, targetAccentL);
  const bright = hslToRgb(h, brightSat, targetBrightL);
  const deep = hslToRgb(h, deepSat, clamp(targetAccentL - 0.2, 0.24, 0.36));

  // Ensure crisp readable button foreground contrast against solid primary accent
  const lum = relativeLuminance(primary.r, primary.g, primary.b);
  const onAccent = lum > 0.42 ? '#09090b' : '#ffffff';

  return {
    accent: rgbToHex(primary.r, primary.g, primary.b),
    accentBright: rgbToHex(bright.r, bright.g, bright.b),
    accentDeep: rgbToHex(deep.r, deep.g, deep.b),
    accentRgb: `${primary.r}, ${primary.g}, ${primary.b}`,
    accentBrightRgb: `${bright.r}, ${bright.g}, ${bright.b}`,
    accentDeepRgb: `${deep.r}, ${deep.g}, ${deep.b}`,
    onAccent,
    hue: h,
    isExtracted: true,
  };
}

/**
 * Pure pixel-buffer analyzer: identifies the dominant chromatic theme color using
 * 24-bin perceptual hue clustering with vibrance & framing weights.
 */
export function extractDominantRgbFromPixels(pixelData, width, height) {
  if (!pixelData || !pixelData.length || !width || !height) return null;

  const buckets = Array.from({ length: HUE_BUCKETS }, () => ({
    weight: 0,
    r: 0,
    g: 0,
    b: 0,
    count: 0,
  }));

  const edgeX = Math.max(2, Math.floor(width * 0.22));
  const edgeY = Math.max(2, Math.floor(height * 0.22));
  let totalChromaticWeight = 0;

  for (let y = 0; y < height; y += 1) {
    const isOuterY = y < edgeY || y >= height - edgeY;
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      const alpha = pixelData[idx + 3];
      if (alpha < 140) continue;

      const r = pixelData[idx];
      const g = pixelData[idx + 1];
      const b = pixelData[idx + 2];
      const { h, s, l } = rgbToHsl(r, g, b);

      // Ignore near-black, near-white, and grey neutral UI chrome/bezels
      if (s < 0.18 || l < 0.08 || l > 0.9) continue;

      const chromaWeight = Math.pow(s, 1.45) * (1 - Math.min(0.85, Math.abs(l - 0.44) * 1.15));
      const isOuter = isOuterY || x < edgeX || x >= width - edgeX;
      const weight = chromaWeight * (isOuter ? 1.35 : 1);

      const bin = Math.floor((h % 360) / (360 / HUE_BUCKETS)) % HUE_BUCKETS;
      buckets[bin].weight += weight;
      buckets[bin].r += r * weight;
      buckets[bin].g += g * weight;
      buckets[bin].b += b * weight;
      buckets[bin].count += 1;
      totalChromaticWeight += weight;
    }
  }

  // Require meaningful chromatic presence; otherwise fall back to default portfolio accent
  if (totalChromaticWeight < 1.5) return null;

  // Score each bucket together with its immediate +/- 15 deg hue neighbors for smooth peak detection
  let bestIdx = -1;
  let bestClusterWeight = 0;

  for (let i = 0; i < HUE_BUCKETS; i += 1) {
    const prev = buckets[(i - 1 + HUE_BUCKETS) % HUE_BUCKETS];
    const curr = buckets[i];
    const next = buckets[(i + 1) % HUE_BUCKETS];
    const clusterWeight = curr.weight + prev.weight * 0.45 + next.weight * 0.45;
    if (clusterWeight > bestClusterWeight && curr.count > 0) {
      bestClusterWeight = clusterWeight;
      bestIdx = i;
    }
  }

  if (bestIdx === -1) return null;

  const prev = buckets[(bestIdx - 1 + HUE_BUCKETS) % HUE_BUCKETS];
  const curr = buckets[bestIdx];
  const next = buckets[(bestIdx + 1) % HUE_BUCKETS];

  const sumW = curr.weight + prev.weight * 0.35 + next.weight * 0.35;
  if (sumW <= 0) return null;

  return {
    r: Math.round((curr.r + prev.r * 0.35 + next.r * 0.35) / sumW),
    g: Math.round((curr.g + prev.g * 0.35 + next.g * 0.35) / sumW),
    b: Math.round((curr.b + prev.b * 0.35 + next.b * 0.35) / sumW),
  };
}

/**
 * Maps a ProjectTheme object into inline CSS custom properties scoped to the project page.
 */
export function projectThemeToCssVars(theme = DEFAULT_PROJECT_THEME) {
  const t = theme || DEFAULT_PROJECT_THEME;
  return {
    '--pt-accent': t.accent,
    '--pt-accent-bright': t.accentBright,
    '--pt-accent-deep': t.accentDeep,
    '--pt-accent-rgb': t.accentRgb,
    '--pt-accent-bright-rgb': t.accentBrightRgb,
    '--pt-accent-deep-rgb': t.accentDeepRgb,
    '--pt-on-accent': t.onAccent,
  };
}

async function loadDrawableImage(imageUrl) {
  if (imageUrl.startsWith('data:')) {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.decoding = 'async';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Data URI image failed to decode'));
      el.src = imageUrl;
    });
    return { source: img, cleanup: () => {} };
  }

  // Fetch with explicit CORS + cache: 'no-store' so it never collides with
  // a prior non-CORS <img> cache entry in Chromium/Safari.
  if (typeof fetch === 'function') {
    const res = await fetch(imageUrl, {
      mode: 'cors',
      credentials: 'omit',
      cache: 'no-store',
    });
    if (!res.ok) {
      throw new Error(`Thumbnail fetch failed with HTTP ${res.status}`);
    }
    const blob = await res.blob();

    if (typeof createImageBitmap === 'function') {
      const bitmap = await createImageBitmap(blob);
      return {
        source: bitmap,
        cleanup: () => {
          if (typeof bitmap.close === 'function') bitmap.close();
        },
      };
    }

    const objectUrl = URL.createObjectURL(blob);
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.decoding = 'async';
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Object URL image failed to decode'));
        el.src = objectUrl;
      });
      return { source: img, cleanup: () => URL.revokeObjectURL(objectUrl) };
    } catch (err) {
      URL.revokeObjectURL(objectUrl);
      throw err;
    }
  }

  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.decoding = 'async';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Thumbnail failed to load for color analysis'));
    el.src = imageUrl;
  });
  return { source: img, cleanup: () => {} };
}

/**
 * Asynchronously extracts a ProjectTheme from an image URL (Appwrite Storage URL or data URI).
 * Caches results by URL so revisiting a project applies its theme synchronously without flicker.
 */
export async function extractProjectThemeFromImage(imageUrl) {
  if (!imageUrl || typeof window === 'undefined' || typeof document === 'undefined') {
    return DEFAULT_PROJECT_THEME;
  }

  if (themeCache.has(imageUrl)) {
    return themeCache.get(imageUrl);
  }

  let loaded = null;
  try {
    loaded = await loadDrawableImage(imageUrl);

    const canvas = document.createElement('canvas');
    canvas.width = SAMPLE_SIZE;
    canvas.height = SAMPLE_SIZE;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      return DEFAULT_PROJECT_THEME;
    }

    ctx.drawImage(loaded.source, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
    const { data } = ctx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
    const dominant = extractDominantRgbFromPixels(data, SAMPLE_SIZE, SAMPLE_SIZE);
    const theme = dominant ? buildProjectThemeFromRgb(dominant.r, dominant.g, dominant.b) : DEFAULT_PROJECT_THEME;

    themeCache.set(imageUrl, theme);
    persistTheme(imageUrl, theme);
    return theme;
  } catch {
    return DEFAULT_PROJECT_THEME;
  } finally {
    loaded?.cleanup();
  }
}

export function getCachedProjectTheme(imageUrl) {
  if (!imageUrl) return DEFAULT_PROJECT_THEME;
  return themeCache.get(imageUrl) || readPersistedTheme(imageUrl) || DEFAULT_PROJECT_THEME;
}

export function clearProjectThemeCache() {
  themeCache.clear();
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.removeItem(THEME_SESSION_KEY);
    } catch {
      // Ignore storage access errors
    }
  }
}

