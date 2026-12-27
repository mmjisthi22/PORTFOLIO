import React from 'react';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { SeoHead } from '@/components/common/SeoHead';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { PageEntrance } from '@/components/animations/PageTransition';
import { ContactSection } from '@/components/sections/ContactSection';
import { buildBreadcrumbSchema } from '@/services/seo/seoService';

export default function ContactPage() {
  const { seoMetadata } = usePortfolio();
  const defaultSeo = seoMetadata.find((m) => m.pageKey === 'default');
  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Contact', path: '/contact' },
  ];

  return (
    <PageEntrance className="pt-24 sm:pt-28">
      <SeoHead
        pageKey="contact"
        overrides={{ path: '/contact' }}
        schemas={[buildBreadcrumbSchema(breadcrumbs, defaultSeo?.canonicalDomain)]}
      />

      <div data-page-enter className="site-container">
        <Breadcrumbs items={breadcrumbs} />
      </div>

      <div data-page-enter>
        <ContactSection standalone />
      </div>
    </PageEntrance>
  );
}

