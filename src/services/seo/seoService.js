import { APPWRITE_CONFIG } from '../appwrite/config';
import { sanitizeProjectUrl } from '@/utils/security';

function pickCanonicalDomain(...candidates) {
  for (const raw of candidates) {
    const val = String(raw || '').trim().replace(/\/+$/, '');
    if (!val) continue;
    // Ignore template placeholder domains when running live in a browser
    if (typeof window !== 'undefined' && /yourdomain\.com|example\.com/i.test(val)) {
      continue;
    }
    return val;
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }
  return APPWRITE_CONFIG.siteUrl;
}

/**
 * Resolves page-level SEO configuration combining Appwrite seo_metadata overrides,
 * default settings, and canonical site URLs.
 */
export function resolveSeoConfig({ seoMetadata = [], pageKey = 'default', overrides = {} }) {
  const defaultMeta = seoMetadata.find((m) => m.pageKey === 'default') || {};
  const pageMeta = seoMetadata.find((m) => m.pageKey === pageKey) || {};

  const canonicalDomain = pickCanonicalDomain(
    overrides.canonicalDomain,
    pageMeta.canonicalDomain,
    defaultMeta.canonicalDomain,
    APPWRITE_CONFIG.siteUrl,
  );

  const path = overrides.path || '/';
  const canonicalUrl = `${canonicalDomain}${path.startsWith('/') ? path : `/${path}`}`;

  const rawOg = overrides.image || pageMeta.ogImageUrl || defaultMeta.ogImageUrl || '/images/og-cover.png';
  const ogImage = rawOg.startsWith('http') ? rawOg : `${canonicalDomain}${rawOg.startsWith('/') ? rawOg : `/${rawOg}`}`;

  return {
    title: overrides.title || pageMeta.siteTitle || defaultMeta.siteTitle || 'MJ — Software Engineering Portfolio',
    description:
      overrides.description ||
      pageMeta.metaDescription ||
      defaultMeta.metaDescription ||
      'Software Engineering undergraduate portfolio showcasing projects, technical stack, experience, and contact details.',
    keywords: overrides.keywords || pageMeta.keywords || defaultMeta.keywords || '',
    canonicalUrl,
    ogImage,
    ogType: overrides.type || 'website',
    twitterHandle: pageMeta.twitterHandle || defaultMeta.twitterHandle || '',
    noIndex: Boolean(overrides.noIndex),
  };
}

export function buildPersonSchema({ profile, socialLinks = [], canonicalDomain }) {
  const domain = pickCanonicalDomain(canonicalDomain, APPWRITE_CONFIG.siteUrl);
  const sameAs = socialLinks
    .map((link) => sanitizeProjectUrl(link.url, 'social'))
    .filter((u) => u && (u.startsWith('http://') || u.startsWith('https://')));

  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile?.fullName || 'MJ',
    jobTitle: profile?.roleTitle || 'Software Engineering Undergraduate',
    description: profile?.shortBio || '',
    url: domain,
    sameAs,
  };
}

export function buildWebSiteSchema({ siteSettings, canonicalDomain }) {
  const domain = pickCanonicalDomain(canonicalDomain, APPWRITE_CONFIG.siteUrl);
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteSettings?.siteName || 'MJ Portfolio',
    description: siteSettings?.siteTagline || '',
    url: domain,
  };
}

export function buildProjectSchema({ project, profile, canonicalUrl }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: project.title,
    description: project.seoDescription || project.shortDescription,
    applicationCategory: project.category || 'DeveloperApplication',
    url: canonicalUrl,
    author: {
      '@type': 'Person',
      name: profile?.fullName || 'MJ',
    },
    codeRepository: sanitizeProjectUrl(project.githubUrl, 'github') || undefined,
    datePublished: project.completionDate || undefined,
    keywords: Array.isArray(project.technologies) ? project.technologies.join(', ') : undefined,
  };
}

export function buildArticleSchema({ post, profile, canonicalUrl, ogImage }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.seoDescription || post.excerpt,
    image: ogImage,
    url: canonicalUrl,
    datePublished: post.publishedAt || undefined,
    author: {
      '@type': 'Person',
      name: profile?.fullName || 'MJ',
    },
    keywords: Array.isArray(post.tags) ? post.tags.join(', ') : undefined,
  };
}

export function buildBreadcrumbSchema(items, canonicalDomain) {
  const domain = pickCanonicalDomain(canonicalDomain, APPWRITE_CONFIG.siteUrl);
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.path ? `${domain}${item.path}` : undefined,
    })),
  };
}

