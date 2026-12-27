import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Layers } from 'lucide-react';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { SeoHead } from '@/components/common/SeoHead';
import { PageEntrance } from '@/components/animations/PageTransition';

export default function NotFoundPage() {
  const { siteSettings } = usePortfolio();
  const brand = siteSettings?.siteName || 'Portfolio';

  return (
    <PageEntrance className="mx-auto flex min-h-[68svh] max-w-3xl flex-col items-center justify-center px-4 pt-24 pb-16 text-center sm:px-6 sm:pt-28 sm:pb-20 md:px-8">
      <SeoHead overrides={{ title: `404 — Page Not Found | ${brand}`, noIndex: true }} />

      <p data-page-enter className="font-pixel text-6xl font-normal tracking-tight text-[#ff5c00] sm:text-8xl">404</p>
      <h1 data-page-enter className="mt-4 text-2xl font-bold text-white sm:text-3xl">Page Not Found</h1>
      <p data-page-enter className="mt-3 max-w-md text-sm text-zinc-400">
        The route you requested doesn&apos;t exist or may have moved. Head back home or explore published projects.
      </p>

      <div data-page-enter className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link to="/" className="group btn-orange-pill inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold">
          <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true" />
          Back to Home
        </Link>
        <Link to="/projects" className="btn-dark-pill inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium">
          <Layers className="h-4 w-4 text-[#ff5c00]" aria-hidden="true" />
          View Projects
        </Link>
      </div>
    </PageEntrance>
  );
}

