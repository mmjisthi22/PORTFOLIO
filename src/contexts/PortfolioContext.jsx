import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { portfolioService } from '@/services/appwrite/portfolioService';
import { getSafeErrorMessage } from '@/utils/security';

const PortfolioContext = createContext(null);

const EMPTY_BUNDLE = {
  isPreviewMode: false,
  profile: null,
  hero: null,
  about: null,
  skillCategories: [],
  skills: [],
  projects: [],
  experience: [],
  education: [],
  certifications: [],
  blogCategories: [],
  blogPosts: [],
  socialLinks: [],
  siteSettings: {
    siteName: 'MJ Portfolio',
    enableBlog: true,
    showAboutSection: true,
    showSkillsSection: true,
    showProjectsSection: true,
    showExperienceSection: true,
    showEducationSection: true,
    showCertificationsSection: true,
    showContactSection: true,
    enableCustomCursor: true,
  },
  seoMetadata: [],
};

export function PortfolioProvider({ children }) {
  const initialCacheRef = useRef(undefined);
  if (initialCacheRef.current === undefined) {
    initialCacheRef.current = portfolioService.getCachedPublicBundleSync();
  }

  const [data, setData] = useState(() => initialCacheRef.current?.data || EMPTY_BUNDLE);
  const [isLoading, setIsLoading] = useState(() => !initialCacheRef.current);
  const [error, setError] = useState(null);

  const loadPortfolio = useCallback(async ({ forceRefresh = false, silent = false } = {}) => {
    if (!silent) {
      setIsLoading(true);
    }
    setError(null);
    try {
      const bundle = await portfolioService.fetchPublicBundle({ forceRefresh });
      setData(bundle);
    } catch (err) {
      if (!silent) {
        setError(getSafeErrorMessage(err, 'Unable to load portfolio content right now.'));
      }
    } finally {
      if (!silent) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const cached = initialCacheRef.current;
    if (cached?.isFresh) {
      return;
    }
    loadPortfolio({ silent: Boolean(cached) });
  }, [loadPortfolio]);

  const refresh = useCallback(() => loadPortfolio({ forceRefresh: true }), [loadPortfolio]);

  const value = useMemo(
    () => ({
      ...data,
      isLoading,
      error,
      refresh,
    }),
    [data, isLoading, error, refresh],
  );

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePortfolio() {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error('usePortfolio must be used inside PortfolioProvider');
  }
  return ctx;
}
