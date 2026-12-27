import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { AlertTriangle, RefreshCw, X } from 'lucide-react';
import { Navbar } from '@/components/navigation/Navbar';
import { Footer } from '@/components/layout/Footer';
import { CustomCursor } from '@/components/animations/CustomCursor';
import { SitePreloader } from '@/components/animations/SitePreloader';
import { usePortfolio } from '@/contexts/PortfolioContext';

export function PublicLayout({ children }) {
  const { isPreviewMode, isLoading, profile, error, refresh, siteSettings } = usePortfolio();
  const [bannerDismissed, setBannerDismissed] = useState(false);

  return (
    <div className="relative min-h-screen bg-[#09090b] text-[#fafafa]">
      <SitePreloader isAppReady={!isLoading} monogram={profile?.monogram || 'MJ'} />
      {/* Accessible Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-[#ff5c00] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <CustomCursor enabled={siteSettings?.enableCustomCursor !== false} />
      <Navbar />

      {/* Clear Developer Notice when running in Sample Preview Mode before Appwrite .env is configured */}
      {isPreviewMode && !bannerDismissed && (
        <div className="fixed inset-x-4 bottom-4 z-40 rounded-2xl border border-[#ff5c00]/35 bg-[#121217]/95 p-4 text-xs text-zinc-300 shadow-2xl backdrop-blur-md sm:left-auto sm:right-4 sm:max-w-sm">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#ff5c00]" aria-hidden="true" />
            <div className="flex-1">
              <p className="font-semibold text-white">Sample Preview Mode</p>
              <p className="mt-0.5 leading-relaxed text-zinc-400">
                Showing editable sample portfolio records. Configure <code className="text-[#ff8a47]">.env</code> with
                Appwrite credentials to serve live database content and unlock <code className="text-[#ff8a47]">/admin</code>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss preview notice"
              className="rounded-md p-1 text-zinc-500 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="site-container pt-24">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/30 bg-red-950/30 px-4 py-3 text-sm text-red-200">
            <span>{error}</span>
            <button
              type="button"
              onClick={refresh}
              className="inline-flex items-center gap-1.5 rounded-full bg-red-500/20 px-3 py-1 text-xs font-medium text-red-100 hover:bg-red-500/30"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        </div>
      )}

      <main id="main-content">
        {children ?? <Outlet />}
      </main>

      <Footer />
    </div>
  );
}

