/**
 * Pure JavaScript (Node + Browser compatible) documented SVG placeholder generator.
 * Used ONLY when a project, certification, or article does not yet have an uploaded Appwrite image.
 */
export function createDocumentedPlaceholderSvg({
  title = 'Project Preview',
  subtitle = 'Software Engineering Showcase',
  badge = 'PROJECT',
  accent = '#FF5C00',
}) {
  const safeTitle = String(title).replace(/[<>&"']/g, '').slice(0, 36);
  const safeSubtitle = String(subtitle).replace(/[<>&"']/g, '').slice(0, 52);
  const safeBadge = String(badge).replace(/[<>&"']/g, '').slice(0, 24);

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720" fill="none">
      <defs>
        <radialGradient id="g1" cx="76%" cy="22%" r="62%">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.34" />
          <stop offset="55%" stop-color="#9A3412" stop-opacity="0.12" />
          <stop offset="100%" stop-color="#09090B" stop-opacity="0" />
        </radialGradient>
        <pattern id="dots" width="28" height="28" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.2" fill="rgba(255,255,255,0.09)" />
        </pattern>
      </defs>
      <rect width="1200" height="720" fill="#0B0B0F" />
      <rect width="1200" height="720" fill="url(#dots)" />
      <rect width="1200" height="720" fill="url(#g1)" />
      <rect x="44" y="44" width="1112" height="632" rx="28" fill="#111116" fill-opacity="0.72" stroke="rgba(255,255,255,0.1)" stroke-width="1.5" />
      <circle cx="96" cy="92" r="7" fill="#FF5C00" />
      <circle cx="122" cy="92" r="7" fill="rgba(255,255,255,0.2)" />
      <circle cx="148" cy="92" r="7" fill="rgba(255,255,255,0.12)" />
      <rect x="860" y="72" width="248" height="38" rx="19" fill="rgba(255,92,0,0.14)" stroke="rgba(255,92,0,0.4)" />
      <text x="984" y="96" text-anchor="middle" fill="#FF8A47" font-family="system-ui, sans-serif" font-size="14" font-weight="700" letter-spacing="2">${safeBadge}</text>
      <rect x="92" y="168" width="460" height="26" rx="8" fill="rgba(255,255,255,0.06)" />
      <rect x="92" y="214" width="320" height="16" rx="6" fill="rgba(255,255,255,0.04)" />
      <rect x="92" y="268" width="1016" height="1" fill="rgba(255,255,255,0.07)" />
      <text x="92" y="388" fill="#FAFAFA" font-family="system-ui, sans-serif" font-size="60" font-weight="800">${safeTitle}</text>
      <text x="92" y="446" fill="#A1A1AA" font-family="system-ui, sans-serif" font-size="25" font-weight="500">${safeSubtitle}</text>
      <rect x="92" y="514" width="310" height="114" rx="18" fill="#15151B" stroke="rgba(255,255,255,0.08)" />
      <rect x="434" y="514" width="310" height="114" rx="18" fill="#15151B" stroke="rgba(255,255,255,0.08)" />
      <rect x="776" y="514" width="332" height="114" rx="18" fill="#15151B" stroke="rgba(255,92,0,0.35)" />
      <rect x="122" y="548" width="120" height="12" rx="6" fill="rgba(255,92,0,0.65)" />
      <rect x="122" y="578" width="210" height="10" rx="5" fill="rgba(255,255,255,0.16)" />
      <rect x="464" y="548" width="140" height="12" rx="6" fill="rgba(255,255,255,0.26)" />
      <rect x="464" y="578" width="220" height="10" rx="5" fill="rgba(255,255,255,0.14)" />
      <rect x="806" y="548" width="160" height="12" rx="6" fill="rgba(255,92,0,0.85)" />
      <rect x="806" y="578" width="240" height="10" rx="5" fill="rgba(255,255,255,0.18)" />
    </svg>
  `.trim();

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

