import React, { useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { resolveSeoConfig } from '@/services/seo/seoService';

/**
 * Declarative SEO metadata and JSON-LD structured data component.
 * Cleans up static prerendered canonical/robots tags when routes override them (e.g. 404 or /admin).
 */
export function SeoHead({ pageKey = 'default', overrides = {}, schemas = [] }) {
  const { seoMetadata } = usePortfolio();
  const meta = resolveSeoConfig({ seoMetadata, pageKey, overrides });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    // Remove only static prerendered SEO tags injected at build time (never touch React/Helmet nodes)
    document.head.querySelectorAll('[data-prerender-seo="true"]').forEach((el) => el.remove());
  }, [meta.noIndex, meta.canonicalUrl]);

  return (
    <Helmet prioritizeSeoTags>
      <title>{meta.title}</title>
      <meta name="description" content={meta.description} />
      {meta.keywords ? <meta name="keywords" content={meta.keywords} /> : null}
      <meta name="robots" content={meta.noIndex ? 'noindex, nofollow' : 'index, follow'} />
      {!meta.noIndex ? <link rel="canonical" href={meta.canonicalUrl} /> : null}

      {/* Open Graph */}
      <meta property="og:type" content={meta.ogType} />
      <meta property="og:title" content={meta.title} />
      <meta property="og:description" content={meta.description} />
      <meta property="og:url" content={meta.canonicalUrl} />
      <meta property="og:image" content={meta.ogImage} />

      {/* Twitter / X Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={meta.title} />
      <meta name="twitter:description" content={meta.description} />
      <meta name="twitter:image" content={meta.ogImage} />
      {meta.twitterHandle ? <meta name="twitter:creator" content={meta.twitterHandle} /> : null}

      {/* JSON-LD Structured Data */}
      {schemas.filter(Boolean).map((schema, idx) => (
        <script key={idx} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
}
