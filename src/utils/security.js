const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);

/**
 * Safely validates and normalizes user-configured URLs to block javascript: / data: XSS vectors.
 */
export function sanitizeUrl(rawUrl, { allowRelative = true } = {}) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  if (allowRelative && (trimmed.startsWith('/') || trimmed.startsWith('#'))) {
    // Reject protocol-relative //evil.com
    if (trimmed.startsWith('//')) return '';
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

const PLACEHOLDER_HOSTS = new Set([
  'yourdomain.com',
  'www.yourdomain.com',
  'example.com',
  'www.example.com',
  'example.org',
  'www.example.org',
  'placeholder.com',
  'www.placeholder.com',
]);

const CODE_HOST_DOMAINS = new Set([
  'github.com',
  'www.github.com',
  'gitlab.com',
  'www.gitlab.com',
  'bitbucket.org',
  'www.bitbucket.org',
]);

/**
 * Validates external project/social URLs and hides generic root placeholder links
 * (e.g. bare "https://github.com" with no repository path or "https://yourdomain.com").
 */
export function sanitizeProjectUrl(rawUrl, kind = 'demo') {
  const safe = sanitizeUrl(rawUrl, { allowRelative: false });
  if (!safe) return '';

  try {
    const parsed = new URL(safe);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }

    const host = parsed.hostname.toLowerCase();
    if (PLACEHOLDER_HOSTS.has(host)) {
      return '';
    }

    const segments = parsed.pathname.split('/').filter(Boolean);

    if (kind === 'github' && CODE_HOST_DOMAINS.has(host)) {
      // A real repository link must include both owner and repository name (e.g. /owner/repo)
      if (segments.length < 2) {
        return '';
      }
    } else if (kind === 'social' && CODE_HOST_DOMAINS.has(host)) {
      // A real profile link must include at least a username segment
      if (segments.length < 1) {
        return '';
      }
    }

    return parsed.toString();
  } catch {
    return '';
  }
}

/**
 * Converts a title into an SEO-friendly, URL-safe slug.
 */
export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 140);
}

/**
 * Estimates article reading time in minutes from plain or HTML content.
 */
export function estimateReadingTime(content) {
  const plain = String(content || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!plain) return 1;
  const words = plain.split(' ').filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 210));
}

/**
 * Maps internal/Appwrite exceptions into safe, user-friendly error messages without exposing internals.
 */
export function getSafeErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (!err) return fallback;
  const code = err.code || err.status;
  if (code === 401) return 'Authentication required or invalid credentials.';
  if (code === 403) return 'You do not have permission to perform this action.';
  if (code === 404) return 'The requested record could not be found.';
  if (code === 409) return 'A record with that unique value (e.g., slug) already exists.';
  if (code === 429) return 'Too many requests. Please wait a moment and try again.';

  if (typeof err.message === 'string' && err.message.length > 0 && err.message.length < 180) {
    // Strip accidental stack traces or internal hostnames
    if (/stack|internal|sql|token|secret|key/i.test(err.message)) {
      return fallback;
    }
    return err.message;
  }
  return fallback;
}

/**
 * Client-side submission cooldown helper (complements server-side rate limiting; never relied on alone).
 */
export function checkClientRateLimit(storageKey, maxCount = 3, windowMs = 15 * 60 * 1000) {
  try {
    const now = Date.now();
    const raw = window.localStorage.getItem(storageKey);
    const timestamps = raw ? JSON.parse(raw).filter((t) => now - t < windowMs) : [];
    if (timestamps.length >= maxCount) {
      const retryAfterSec = Math.ceil((windowMs - (now - timestamps[0])) / 1000);
      return { allowed: false, retryAfterSec };
    }
    return { allowed: true, retryAfterSec: 0 };
  } catch {
    return { allowed: true, retryAfterSec: 0 };
  }
}

export function recordClientRateLimitHit(storageKey, windowMs = 15 * 60 * 1000) {
  try {
    const now = Date.now();
    const raw = window.localStorage.getItem(storageKey);
    const timestamps = raw ? JSON.parse(raw).filter((t) => now - t < windowMs) : [];
    timestamps.push(now);
    window.localStorage.setItem(storageKey, JSON.stringify(timestamps));
  } catch {
    // Ignore storage quota / private-mode restrictions
  }
}

/**
 * Splits newline- or comma-separated strings cleanly for array fields in admin forms.
 */
export function parseListInput(value, separator = '\n') {
  if (Array.isArray(value)) {
    return value.map((v) => String(v).trim()).filter(Boolean);
  }
  return String(value || '')
    .split(separator)
    .map((v) => v.trim())
    .filter(Boolean);
}

