import DOMPurify from 'dompurify';

const SAFE_COLOR_RE = /^(?:#[0-9a-f]{3,8}|rgba?\(\s*\d{1,3}%?\s*,\s*\d{1,3}%?\s*,\s*\d{1,3}%?(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)|hsla?\(\s*\d{1,3}(?:deg)?\s*,\s*\d{1,3}%\s*,\s*\d{1,3}%(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)|transparent|inherit|currentColor)$/i;
const SAFE_ALIGN_RE = /^(?:left|center|right|justify)$/i;
const SAFE_FONT_SIZE_RE = /^(?:1[0-9]|2[0-9]|3[0-6]|0?\.\d+|\d(?:\.\d+)?)(?:px|rem|em|%)$/i;
const SAFE_WIDTH_RE = /^(?:\d{1,4}(?:\.\d+)?(?:px|%)|auto)$/i;

const STYLE_WHITELIST = {
  color: SAFE_COLOR_RE,
  'background-color': SAFE_COLOR_RE,
  'text-align': SAFE_ALIGN_RE,
  'font-size': SAFE_FONT_SIZE_RE,
  width: SAFE_WIDTH_RE,
  'max-width': SAFE_WIDTH_RE,
};

let hookInstalled = false;

function sanitizeStyleAttribute(rawStyle) {
  if (!rawStyle || typeof rawStyle !== 'string') return '';
  const cleaned = [];
  for (const part of rawStyle.split(';')) {
    const colonIdx = part.indexOf(':');
    if (colonIdx <= 0) continue;
    const prop = part.slice(0, colonIdx).trim().toLowerCase();
    const val = part.slice(colonIdx + 1).trim();
    const validator = STYLE_WHITELIST[prop];
    if (validator && validator.test(val) && !/url\(|expression\(|javascript:/i.test(val)) {
      cleaned.push(`${prop}: ${val}`);
    }
  }
  return cleaned.join('; ');
}

function ensureDomPurifyHooks() {
  if (hookInstalled || typeof DOMPurify?.addHook !== 'function') return;
  hookInstalled = true;

  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.hasAttribute && node.hasAttribute('style')) {
      const safeStyle = sanitizeStyleAttribute(node.getAttribute('style'));
      if (safeStyle) {
        node.setAttribute('style', safeStyle);
      } else {
        node.removeAttribute('style');
      }
    }

    if (node.tagName === 'A' && node.hasAttribute('href')) {
      const href = (node.getAttribute('href') || '').trim();
      if (/^https?:\/\//i.test(href)) {
        node.setAttribute('target', '_blank');
        node.setAttribute('rel', 'noopener noreferrer');
      }
    }

    if (node.tagName === 'IMG') {
      node.setAttribute('loading', 'lazy');
      node.setAttribute('decoding', 'async');
    }
  });
}

function escapeHtmlPlain(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Returns true if the input string already contains rich HTML markup.
 */
export function isRichHtmlContent(text) {
  if (!text || typeof text !== 'string') return false;
  return /<(?:p|h[1-6]|ul|ol|li|blockquote|pre|code|div|figure|img|strong|em|u|s|hr|br|a|span|mark)\b/i.test(text);
}

/**
 * Converts legacy plain-text descriptions into paragraph HTML cleanly while preserving rich HTML as-is.
 */
export function normalizeRichContentInput(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (isRichHtmlContent(trimmed)) return trimmed;

  return trimmed
    .split(/\r?\n\s*\r?\n/)
    .map((block) => `<p>${escapeHtmlPlain(block.trim()).replace(/\r?\n/g, '<br />')}</p>`)
    .join('');
}

/**
 * Sanitizes rich-text HTML (Project case studies & Blog articles) strictly before rendering.
 * Allows structured formatting, safe colors, alignment, font sizes, and responsive figures/images
 * while stripping scripts, iframes, event handlers, unsafe CSS, and javascript: URIs.
 */
export function sanitizeRichHtml(dirtyHtml) {
  if (!dirtyHtml || typeof dirtyHtml !== 'string') return '';
  ensureDomPurifyHooks();

  return DOMPurify.sanitize(dirtyHtml, {
    USE_PROFILES: { html: true },
    ADD_TAGS: ['figure', 'figcaption', 'mark'],
    ADD_ATTR: ['style', 'target', 'rel', 'data-align', 'data-width', 'data-caption', 'class'],
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'textarea', 'select'],
    FORBID_ATTR: [
      'onerror',
      'onload',
      'onclick',
      'onmouseover',
      'onfocus',
      'onblur',
      'onmouseenter',
      'onmouseleave',
      'srcdoc',
    ],
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|tel):|\/(?!\/))/i,
  });
}

/**
 * Normalizes legacy plain text or rich HTML and returns strictly sanitized HTML ready for rendering.
 */
export function renderSafeRichHtml(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return sanitizeRichHtml(normalizeRichContentInput(raw));
}
