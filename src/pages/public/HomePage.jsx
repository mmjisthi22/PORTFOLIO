import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { SeoHead } from '@/components/common/SeoHead';
import { buildPersonSchema, buildWebSiteSchema } from '@/services/seo/seoService';
import { HeroSection } from '@/components/sections/HeroSection';
import { AboutOverviewSection } from '@/components/sections/AboutOverviewSection';
import { SkillsSection } from '@/components/sections/SkillsSection';
import { ExperienceSection } from '@/components/sections/ExperienceSection';
import { FeaturedProjectsSection } from '@/components/sections/FeaturedProjectsSection';
import { EducationCertificationsSection } from '@/components/sections/EducationCertificationsSection';
import { BlogPreviewSection } from '@/components/sections/BlogPreviewSection';

const ContactSection = lazy(() =>
  import('@/components/sections/ContactSection').then((m) => ({ default: m.ContactSection })),
);

function DeferredContactSection() {
  const anchorRef = useRef(null);
  const [shouldLoad, setShouldLoad] = useState(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return true;
    return window.location.hash === '#contact';
  });

  useEffect(() => {
    if (shouldLoad || typeof IntersectionObserver === 'undefined') return undefined;
    const node = anchorRef.current;
    if (!node) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: '1200px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldLoad]);

  if (!shouldLoad) {
    return <section ref={anchorRef} id="contact" className="section-block min-h-[520px]" aria-hidden="true" />;
  }

  return (
    <Suspense fallback={<section id="contact" className="section-block min-h-[520px]" aria-hidden="true" />}>
      <ContactSection />
    </Suspense>
  );
}

export default function HomePage() {
  const { profile, socialLinks, siteSettings, seoMetadata, isLoading } = usePortfolio();

  const schemas = useMemo(() => {
    const defaultSeo = seoMetadata.find((m) => m.pageKey === 'default');
    return [
      buildPersonSchema({
        profile,
        socialLinks,
        canonicalDomain: defaultSeo?.canonicalDomain,
      }),
      buildWebSiteSchema({
        siteSettings,
        canonicalDomain: defaultSeo?.canonicalDomain,
      }),
    ];
  }, [profile, socialLinks, siteSettings, seoMetadata]);

  return (
    <>
      <SeoHead pageKey="home" overrides={{ path: '/' }} schemas={schemas} />

      <HeroSection />

      {isLoading ? (
        <div className="section-block" aria-busy="true">
          <div className="site-container space-y-6">
            <div className="h-64 animate-pulse rounded-3xl bg-white/[0.04]" />
            <div className="h-72 animate-pulse rounded-3xl bg-white/[0.04]" />
          </div>
        </div>
      ) : (
        <div className="section-stack">
          {siteSettings?.showAboutSection !== false && <AboutOverviewSection />}
          {siteSettings?.showSkillsSection !== false && <SkillsSection />}
          {siteSettings?.showExperienceSection !== false && <ExperienceSection />}
          {siteSettings?.showProjectsSection !== false && <FeaturedProjectsSection />}
          <EducationCertificationsSection />
          {siteSettings?.enableBlog && <BlogPreviewSection />}
          {siteSettings?.showContactSection !== false && <DeferredContactSection />}
        </div>
      )}
    </>
  );
}
