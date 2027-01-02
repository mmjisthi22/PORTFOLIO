/**
 * Centralized Project Theme Management Engine
 *
 * Supports:
 * 1. Explicit admin-configured per-project themes stored in Appwrite (`themeConfig` JSON):
 *    primary, secondary, accent, background, surface, text, and optional presetId.
 * 2. Curated predefined palettes + custom color picker tokens.
 * 3. Optional thumbnail color extraction (for auto-detecting a starting palette in the Admin Panel
 *    or gracefully supporting legacy projects without a saved `themeConfig`).
 *
 * All tokens are strictly scoped to `.project-detail-themed` or `.project-card-themed` via
 * CSS custom properties (`--pt-*`) so project themes never bleed into the global portfolio theme.
 */

const SAMPLE_SIZE = 64;
const HUE_BUCKETS = 24; // 15 deg per bucket
const THEME_SESSION_KEY = 'mj_project_theme_cache_v2';
const themeCache = new Map();

const HEX_SHORT_RE = /^#([0-9a-f]{3})$/i;
const HEX_FULL_RE = /^#([0-9a-f]{6})$/i;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function normalizeHexColor(value, fallback = '#ff5c00') {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  const shortMatch = trimmed.match(HEX_SHORT_RE);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  if (HEX_FULL_RE.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  return fallback;
}

export function isValidHexColor(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return HEX_FULL_RE.test(trimmed) || HEX_SHORT_RE.test(trimmed);
}

export function hexToRgb(hex) {
  const safe = normalizeHexColor(hex, '#ff5c00').slice(1);
  return {
    r: parseInt(safe.slice(0, 2), 16),
    g: parseInt(safe.slice(2, 4), 16),
    b: parseInt(safe.slice(4, 6), 16),
  };
}

export function rgbToHex(r, g, b) {
  return `#${[r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('')}`;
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

function relativeLuminance(r, g, b) {
  const toLinear = (c) => {
    const n = c / 255;
    return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function mixHex(hexA, hexB, weightB = 0.5) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const w = clamp(weightB, 0, 1);
  return rgbToHex(
    a.r * (1 - w) + b.r * w,
    a.g * (1 - w) + b.g * w,
    a.b * (1 - w) + b.b * w,
  );
}

function formatRgbString({ r, g, b }) {
  return `${r}, ${g}, ${b}`;
}

export const PROJECT_THEME_PRESETS = Object.freeze([
  {
    id: 'obsidian-orange',
    name: 'Obsidian Orange',
    description: 'Portfolio signature charcoal and vibrant orange',
    primary: '#ff5c00',
    secondary: '#ff8a47',
    accent: '#ff6b1a',
    background: '#09090b',
    surface: '#111116',
    text: '#fafafa',
  },
  {
    id: 'electric-cobalt',
    name: 'Electric Cobalt',
    description: 'Deep slate canvas with crisp cobalt blue accents',
    primary: '#2563eb',
    secondary: '#60a5fa',
    accent: '#3b82f6',
    background: '#060913',
    surface: '#0e1526',
    text: '#f8fafc',
  },
  {
    id: 'emerald-matrix',
    name: 'Emerald Matrix',
    description: 'Dark graphite paired with vivid emerald green',
    primary: '#10b981',
    secondary: '#34d399',
    accent: '#059669',
    background: '#060c0a',
    surface: '#0e1915',
    text: '#f0fdf4',
  },
  {
    id: 'royal-violet',
    name: 'Royal Violet',
    description: 'Midnight plum canvas with luminous violet tones',
    primary: '#7c3aed',
    secondary: '#a78bfa',
    accent: '#8b5cf6',
    background: '#090712',
    surface: '#130f22',
    text: '#faf5ff',
  },
  {
    id: 'crimson-pulse',
    name: 'Crimson Pulse',
    description: 'Obsidian charcoal with bold rose-crimson energy',
    primary: '#e11d48',
    secondary: '#fb7185',
    accent: '#f43f5e',
    background: '#0e070a',
    surface: '#1a0f15',
    text: '#fff1f2',
  },
  {
    id: 'cyber-teal',
    name: 'Cyber Teal',
    description: 'Deep ocean dark theme with cyan-teal highlights',
    primary: '#06b6d4',
    secondary: '#22d3ee',
    accent: '#0891b2',
    background: '#050c0f',
    surface: '#0b181e',
    text: '#ecfeff',
  },
  {
    id: 'solar-amber',
    name: 'Solar Amber',
    description: 'Warm espresso dark mode with golden amber highlights',
    primary: '#f59e0b',
    secondary: '#fbbf24',
    accent: '#d97706',
    background: '#0d0a05',
    surface: '#19130a',
    text: '#fffbeb',
  },
  {
    id: 'arctic-editorial',
    name: 'Arctic Light',
    description: 'Clean high-contrast editorial light theme',
    primary: '#2563eb',
    secondary: '#0f172a',
    accent: '#3b82f6',
    background: '#f4f6fb',
    surface: '#ffffff',
    text: '#0f172a',
  },
]);

export const DEFAULT_PROJECT_THEME_INPUT = Object.freeze({
  presetId: 'obsidian-orange',
  primary: '#ff5c00',
  secondary: '#ff8a47',
  accent: '#ff5c00',
  background: '#09090b',
  surface: '#111116',
  text: '#fafafa',
});

/**
 * Expands a minimal 6-color project theme configuration into complete accessible CSS tokens.
 */
export function buildProjectTheme(input = DEFAULT_PROJECT_THEME_INPUT, { isExtracted = false, isConfigured = false } = {}) {
  const primaryHex = normalizeHexColor(input?.primary, DEFAULT_PROJECT_THEME_INPUT.primary);
  const secondaryHex = normalizeHexColor(input?.secondary, DEFAULT_PROJECT_THEME_INPUT.secondary);
  const accentHex = normalizeHexColor(input?.accent || primaryHex, primaryHex);
  const backgroundHex = normalizeHexColor(input?.background, DEFAULT_PROJECT_THEME_INPUT.background);
  const surfaceHex = normalizeHexColor(input?.surface, DEFAULT_PROJECT_THEME_INPUT.surface);
  const textHex = normalizeHexColor(input?.text, DEFAULT_PROJECT_THEME_INPUT.text);

  const primaryRgbObj = hexToRgb(primaryHex);
  const secondaryRgbObj = hexToRgb(secondaryHex);
  const accentRgbObj = hexToRgb(accentHex);
  const bgRgbObj = hexToRgb(backgroundHex);
  const surfaceRgbObj = hexToRgb(surfaceHex);
  const textRgbObj = hexToRgb(textHex);

  const { h, s, l } = rgbToHsl(accentRgbObj.r, accentRgbObj.g, accentRgbObj.b);
  const brightRgbObj = hslToRgb(h, clamp(Math.max(s, 0.55), 0.45, 0.96), clamp(l + 0.16, 0.52, 0.8));
  const deepRgbObj = hslToRgb(h, clamp(s * 0.92, 0.4, 0.92), clamp(l - 0.2, 0.18, 0.4));

  const accentBright = rgbToHex(brightRgbObj.r, brightRgbObj.g, brightRgbObj.b);
  const accentDeep = rgbToHex(deepRgbObj.r, deepRgbObj.g, deepRgbObj.b);

  const primaryLum = relativeLuminance(primaryRgbObj.r, primaryRgbObj.g, primaryRgbObj.b);
  const accentLum = relativeLuminance(accentRgbObj.r, accentRgbObj.g, accentRgbObj.b);
  const surfaceLum = relativeLuminance(surfaceRgbObj.r, surfaceRgbObj.g, surfaceRgbObj.b);
  const isLightSurface = surfaceLum > 0.45;

  const onPrimary = primaryLum > 0.42 ? '#09090b' : '#ffffff';
  const onAccent = accentLum > 0.42 ? '#09090b' : '#ffffff';
  const textMuted = mixHex(textHex, surfaceHex, isLightSurface ? 0.34 : 0.36);
  const surfaceElevated = isLightSurface
    ? mixHex(surfaceHex, '#e2e8f0', 0.38)
    : mixHex(surfaceHex, '#ffffff', 0.055);
  const borderColor = isLightSurface
    ? 'rgba(15, 23, 42, 0.12)'
    : 'rgba(255, 255, 255, 0.09)';

  return {
    presetId: typeof input?.presetId === 'string' && input.presetId.trim() ? input.presetId.trim() : 'custom',
    primary: primaryHex,
    secondary: secondaryHex,
    accent: accentHex,
    accentBright,
    accentDeep,
    background: backgroundHex,
    surface: surfaceHex,
    surfaceElevated,
    text: textHex,
    textMuted,
    border: borderColor,
    primaryRgb: formatRgbString(primaryRgbObj),
    secondaryRgb: formatRgbString(secondaryRgbObj),
    accentRgb: formatRgbString(accentRgbObj),
    accentBrightRgb: formatRgbString(brightRgbObj),
    accentDeepRgb: formatRgbString(deepRgbObj),
    backgroundRgb: formatRgbString(bgRgbObj),
    surfaceRgb: formatRgbString(surfaceRgbObj),
    textRgb: formatRgbString(textRgbObj),
    onPrimary,
    onAccent,
    isLightSurface,
    hue: h,
    isExtracted: Boolean(isExtracted),
    isConfigured: Boolean(isConfigured),
  };
}

export const DEFAULT_PROJECT_THEME = Object.freeze(
  buildProjectTheme(DEFAULT_PROJECT_THEME_INPUT, { isExtracted: false, isConfigured: false }),
);

/**
 * Safely parses a project's `themeConfig` column (JSON string or object) stored in Appwrite.
 * Returns null if unset or malformed.
 */
export function parseProjectThemeConfig(rawConfig) {
  if (!rawConfig) return null;
  let obj = rawConfig;
  if (typeof rawConfig === 'string') {
    const trimmed = rawConfig.trim();
    if (!trimmed) return null;
    try {
      obj = JSON.parse(trimmed);
    } catch {
      return null;
    }
  }
  if (!obj || typeof obj !== 'object') return null;

  const hasAnyColor = ['primary', 'secondary', 'accent', 'background', 'surface', 'text'].some((k) =>
    isValidHexColor(obj[k]),
  );
  if (!hasAnyColor) return null;

  const rawPresetId = obj.presetId || obj.id;
  return {
    presetId: typeof rawPresetId === 'string' && rawPresetId.trim() ? rawPresetId.trim().slice(0, 64) : 'custom',
    primary: normalizeHexColor(obj.primary || obj.accent, DEFAULT_PROJECT_THEME_INPUT.primary),
    secondary: normalizeHexColor(obj.secondary || obj.accentBright || obj.primary, DEFAULT_PROJECT_THEME_INPUT.secondary),
    accent: normalizeHexColor(obj.accent || obj.primary, DEFAULT_PROJECT_THEME_INPUT.accent),
    background: normalizeHexColor(obj.background, DEFAULT_PROJECT_THEME_INPUT.background),
    surface: normalizeHexColor(obj.surface, DEFAULT_PROJECT_THEME_INPUT.surface),
    text: normalizeHexColor(obj.text, DEFAULT_PROJECT_THEME_INPUT.text),
  };
}

/**
 * Serializes a validated 6-color theme input object to a compact JSON string for Appwrite storage.
 */
export function serializeProjectThemeConfig(input) {
  if (!input) return '';
  const parsed = parseProjectThemeConfig(input);
  if (!parsed) return '';
  return JSON.stringify(parsed);
}

/**
 * Computes perceptual dark-mode theme tokens from an extracted dominant RGB color.
 * Preserves the exact hue of the thumbnail while tuning saturation/lightness so accents
 * remain vivid, harmonious, and WCAG-readable on dark surfaces.
 */
export function buildProjectThemeFromRgb(r, g, b) {
  const { h, s } = rgbToHsl(r, g, b);

  let targetAccentL = 0.52;
  let targetBrightL = 0.7;

  if (h >= 200 && h <= 265) {
    targetAccentL = 0.58;
    targetBrightL = 0.73;
  } else if (h >= 340 || h <= 15) {
    targetAccentL = 0.56;
    targetBrightL = 0.72;
  } else if (h >= 100 && h <= 165) {
    targetAccentL = 0.45;
    targetBrightL = 0.65;
  } else if (h >= 40 && h <= 70) {
    targetAccentL = 0.52;
    targetBrightL = 0.68;
  }

  const accentSat = clamp(Math.max(s, 0.72), 0.7, 0.92);
  const brightSat = clamp(accentSat * 0.95, 0.68, 0.94);

  const primary = hslToRgb(h, accentSat, targetAccentL);
  const secondary = hslToRgb(h, brightSat, targetBrightL);
  const bgTint = hslToRgb(h, clamp(accentSat * 0.28, 0.12, 0.28), 0.045);
  const surfaceTint = hslToRgb(h, clamp(accentSat * 0.26, 0.12, 0.26), 0.08);

  return buildProjectTheme(
    {
      presetId: 'auto-thumbnail',
      primary: rgbToHex(primary.r, primary.g, primary.b),
      secondary: rgbToHex(secondary.r, secondary.g, secondary.b),
      accent: rgbToHex(primary.r, primary.g, primary.b),
      background: rgbToHex(bgTint.r, bgTint.g, bgTint.b),
      surface: rgbToHex(surfaceTint.r, surfaceTint.g, surfaceTint.b),
      text: '#f8fafc',
    },
    { isExtracted: true, isConfigured: false },
  );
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

  if (totalChromaticWeight < 1.5) return null;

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
 * Synchronously resolves a project's complete theme without flashing default orange.
 * Priority:
 * 1. Pre-resolved `project.theme` (if configured)
 * 2. Stored Appwrite `project.themeConfig` JSON
 * 3. Cached thumbnail extraction result
 * 4. Default obsidian-orange fallback
 */
export function resolveProjectTheme(project) {
  if (!project) return DEFAULT_PROJECT_THEME;

  if (project.theme && project.theme.isConfigured && project.theme.primaryRgb) {
    return project.theme;
  }

  const parsedConfig = parseProjectThemeConfig(project.themeConfig);
  if (parsedConfig) {
    return buildProjectTheme(parsedConfig, { isExtracted: false, isConfigured: true });
  }

  if (project.thumbnailUrl) {
    const cached = getCachedProjectThemeOrNull(project.thumbnailUrl);
    if (cached) return cached;
  }

  return DEFAULT_PROJECT_THEME;
}

/**
 * Maps a ProjectTheme object into inline CSS custom properties scoped strictly to the project container.
 */
export function projectThemeToCssVars(theme = DEFAULT_PROJECT_THEME) {
  const t = theme?.primaryRgb ? theme : buildProjectTheme(theme || DEFAULT_PROJECT_THEME_INPUT);
  return {
    '--pt-primary': t.primary,
    '--pt-primary-rgb': t.primaryRgb,
    '--pt-secondary': t.secondary,
    '--pt-secondary-rgb': t.secondaryRgb,
    '--pt-accent': t.accent,
    '--pt-accent-bright': t.accentBright,
    '--pt-accent-deep': t.accentDeep,
    '--pt-accent-rgb': t.accentRgb,
    '--pt-accent-bright-rgb': t.accentBrightRgb,
    '--pt-accent-deep-rgb': t.accentDeepRgb,
    '--pt-bg': t.background,
    '--pt-bg-rgb': t.backgroundRgb,
    '--pt-surface': t.surface,
    '--pt-surface-rgb': t.surfaceRgb,
    '--pt-surface-elevated': t.surfaceElevated,
    '--pt-text': t.text,
    '--pt-text-rgb': t.textRgb,
    '--pt-text-muted': t.textMuted,
    '--pt-border': t.border,
    '--pt-on-primary': t.onPrimary,
    '--pt-on-accent': t.onAccent,
  };
}

function readPersistedTheme(imageUrl) {
  if (typeof window === 'undefined' || !imageUrl) return null;
  try {
    const raw = window.sessionStorage.getItem(THEME_SESSION_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw);
    const hit = map?.[imageUrl];
    if (hit && typeof hit.accent === 'string' && typeof hit.primaryRgb === 'string') {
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
 * Extracts a ProjectTheme from an image URL (used by Admin "Auto-detect from Thumbnail"
 * and as a seamless fallback for legacy projects that have not saved an explicit `themeConfig`).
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

export function getCachedProjectThemeOrNull(imageUrl) {
  if (!imageUrl) return null;
  return themeCache.get(imageUrl) || readPersistedTheme(imageUrl) || null;
}

export function getCachedProjectTheme(imageUrl) {
  return getCachedProjectThemeOrNull(imageUrl) || DEFAULT_PROJECT_THEME;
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
