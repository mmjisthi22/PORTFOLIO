import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Github,
  Images,
  Layers,
  Lightbulb,
  Maximize2,
  Share2,
  UserCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { portfolioService } from '@/services/appwrite/portfolioService';
import { SeoHead } from '@/components/common/SeoHead';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { RichTextContent } from '@/components/common/RichTextContent';
import { PageEntrance } from '@/components/animations/PageTransition';
import { TechBadge } from '@/assets/icons/TechIcons';
import { buildSkillLookupMap, dedupeTechnologies, getSkillMeta } from '@/utils/skillLookup';
import { gsap, prefersReducedMotion } from '@/components/animations/gsapConfig';
import { MOTION_EASE, getResponsiveMotionProfile } from '@/components/animations/motionSystem';
import { buildBreadcrumbSchema, buildProjectSchema } from '@/services/seo/seoService';
import { formatMonthYear, padIndex } from '@/utils/formatters';
import { sanitizeProjectUrl } from '@/utils/security';
import {
  DEFAULT_PROJECT_THEME,
  extractProjectThemeFromImage,
  getCachedProjectThemeOrNull,
  parseProjectThemeConfig,
  projectThemeToCssVars,
  resolveProjectTheme,
} from '@/utils/projectTheme';

function needsAsyncThemeResolution(proj) {
  if (!proj) return false;
  if (proj.theme?.isConfigured || parseProjectThemeConfig(proj.themeConfig)) return false;
  if (!proj.thumbnailUrl) return false;
  return !getCachedProjectThemeOrNull(proj.thumbnailUrl);
}

export default function ProjectDetailPage() {
  const { slug } = useParams();
  const { projects, skills, profile, seoMetadata, siteSettings, isLoading: portfolioLoading } = usePortfolio();
  const skillMap = useMemo(() => buildSkillLookupMap(skills), [skills]);

  const matchedProject = useMemo(
    () => projects.find((p) => p.slug === slug) || null,
    [projects, slug],
  );

  const [project, setProject] = useState(matchedProject);
  const [loading, setLoading] = useState(!matchedProject);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  // Resolve stored project theme synchronously before first render (eliminates orange flash!)
  const [projectTheme, setProjectTheme] = useState(() => resolveProjectTheme(matchedProject));
  const [themeReady, setThemeReady] = useState(() => !needsAsyncThemeResolution(matchedProject));

  const lightboxRef = useRef(null);
  const lightboxImgRef = useRef(null);

  useEffect(() => {
    let active = true;
    setActiveMediaIndex(0);
    setLightboxIndex(null);

    if (matchedProject) {
      setProject(matchedProject);
      setProjectTheme(resolveProjectTheme(matchedProject));
      setThemeReady(!needsAsyncThemeResolution(matchedProject));
      setLoading(false);
      return undefined;
    }

    if (portfolioLoading) {
      setLoading(true);
      return undefined;
    }

    setLoading(true);
    portfolioService
      .fetchProjectBySlug(slug)
      .then((res) => {
        if (!active) return;
        setProject(res);
        setProjectTheme(resolveProjectTheme(res));
        setThemeReady(!needsAsyncThemeResolution(res));
      })
      .catch(() => {
        if (!active) return;
        setProject(null);
        setThemeReady(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, matchedProject, portfolioLoading]);

  // Only perform fallback thumbnail extraction if a legacy project has NO saved `themeConfig` in Appwrite.
  // Hold a neutral skeleton until resolved (max 650ms safety timeout) so default orange NEVER flashes first!
  useEffect(() => {
    if (!project) {
      setProjectTheme(DEFAULT_PROJECT_THEME);
      setThemeReady(true);
      return undefined;
    }

    const configured = resolveProjectTheme(project);
    if (configured.isConfigured || !project.thumbnailUrl) {
      setProjectTheme(configured);
      setThemeReady(true);
      return undefined;
    }

    const cached = getCachedProjectThemeOrNull(project.thumbnailUrl);
    if (cached) {
      setProjectTheme(cached);
      setThemeReady(true);
      return undefined;
    }

    let active = true;
    setThemeReady(false);

    const safetyTimer = setTimeout(() => {
      if (active) setThemeReady(true);
    }, 650);

    extractProjectThemeFromImage(project.thumbnailUrl)
      .then((extracted) => {
        if (!active) return;
        setProjectTheme(extracted);
        setThemeReady(true);
      })
      .catch(() => {
        if (!active) return;
        setProjectTheme(DEFAULT_PROJECT_THEME);
        setThemeReady(true);
      })
      .finally(() => {
        clearTimeout(safetyTimer);
      });

    return () => {
      active = false;
      clearTimeout(safetyTimer);
    };
  }, [project]);

  // Unified gallery list starting with the primary thumbnail followed by all unique screenshots
  const mediaItems = useMemo(() => {
    if (!project) return [];
    const seen = new Set();
    const list = [];

    if (project.thumbnailUrl) {
      seen.add(project.thumbnailUrl);
      list.push({
        url: project.thumbnailUrl,
        alt: `${project.title} main showcase`,
        label: 'Overview',
      });
    }

    const shots = Array.isArray(project.screenshotUrls) ? project.screenshotUrls : [];
    shots.forEach((url, idx) => {
      if (url && !seen.has(url)) {
        seen.add(url);
        list.push({
          url,
          alt: `${project.title} screenshot ${idx + 1}`,
          label: `Screen ${padIndex(idx + 1)}`,
        });
      }
    });

    return list;
  }, [project]);

  const safeMediaIndex = mediaItems.length > 0 ? activeMediaIndex % mediaItems.length : 0;
  const activeMedia = mediaItems[safeMediaIndex] || null;
  const isLightboxOpen = lightboxIndex !== null && Boolean(mediaItems[lightboxIndex]);

  useEffect(() => {
    if (!isLightboxOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    const prevActive = document.activeElement;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (mediaItems.length > 1 && e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % mediaItems.length));
      }
      if (mediaItems.length > 1 && e.key === 'ArrowLeft') {
        setLightboxIndex((prev) => (prev === null ? null : (prev - 1 + mediaItems.length) % mediaItems.length));
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const closeBtn = lightboxRef.current?.querySelector('button[aria-label="Close expanded screenshot"]');
    closeBtn?.focus?.();

    let ctx = null;
    if (!prefersReducedMotion() && lightboxRef.current && lightboxImgRef.current) {
      const motion = getResponsiveMotionProfile();
      ctx = gsap.context(() => {
        gsap.fromTo(lightboxRef.current, { opacity: 0 }, { opacity: 1, duration: motion.modalIn * 0.8, ease: 'power2.out' });
        gsap.fromTo(
          lightboxImgRef.current,
          { opacity: 0, scale: 0.94, y: 12 },
          { opacity: 1, scale: 1, y: 0, duration: motion.modalIn, ease: MOTION_EASE.modalIn, clearProps: 'transform,opacity' },
        );
      });
    }

    return () => {
      ctx?.revert();
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      if (prevActive && typeof prevActive.focus === 'function') {
        prevActive.focus();
      }
    };
  }, [isLightboxOpen, mediaItems.length]);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Project link copied to clipboard');
    } catch {
      toast.error('Unable to copy link');
    }
  };

  const goPrevMedia = () => {
    if (mediaItems.length <= 1) return;
    setActiveMediaIndex((prev) => (prev - 1 + mediaItems.length) % mediaItems.length);
  };

  const goNextMedia = () => {
    if (mediaItems.length <= 1) return;
    setActiveMediaIndex((prev) => (prev + 1) % mediaItems.length);
  };

  // Hold neutral obsidian skeleton while fetching OR resolving an uncached legacy theme (prevents orange flash)
  if (loading || (project && !themeReady)) {
    return (
      <div className="site-container site-page" aria-busy="true">
        <div className="space-y-6">
          <div className="h-6 w-48 animate-pulse rounded-lg bg-white/[0.04]" />
          <div className="h-[460px] animate-pulse rounded-3xl bg-white/[0.04]" />
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="h-64 animate-pulse rounded-3xl bg-white/[0.04] lg:col-span-8" />
            <div className="h-64 animate-pulse rounded-3xl bg-white/[0.04] lg:col-span-4" />
          </div>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="mx-auto max-w-3xl px-4 pt-32 pb-20 text-center sm:px-6">
        <SeoHead overrides={{ title: `Project Not Found | ${siteSettings?.siteName || 'Portfolio'}`, noIndex: true }} />
        <h1 className="text-3xl font-bold text-white">Project Not Found</h1>
        <p className="mt-3 text-sm text-zinc-400">
          The project you are looking for may have been unpublished or moved.
        </p>
        <Link to="/projects" className="btn-orange-pill mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold">
          <ArrowLeft className="h-4 w-4" />
          Back to All Projects
        </Link>
      </div>
    );
  }

  const defaultSeo = seoMetadata.find((m) => m.pageKey === 'default');
  const domain = (defaultSeo?.canonicalDomain || window.location.origin).replace(/\/+$/, '');
  const canonicalPath = `/projects/${project.slug}`;
  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Projects', path: '/projects' },
    { name: project.title, path: canonicalPath },
  ];

  const schemas = [
    buildProjectSchema({ project, profile, canonicalUrl: `${domain}${canonicalPath}` }),
    buildBreadcrumbSchema(breadcrumbs, domain),
  ];

  const githubHref = sanitizeProjectUrl(project.githubUrl, 'github');
  const demoHref = sanitizeProjectUrl(project.liveDemoUrl, 'demo');
  const related = projects.filter((p) => p.slug !== project.slug).slice(0, 3);
  const themeStyle = projectThemeToCssVars(projectTheme);
  const screenshotCount = Math.max(0, mediaItems.length - (project.thumbnailUrl ? 1 : 0));

  const hasMainSections = Boolean(
    project.fullDescription ||
      project.keyFeatures?.length > 0 ||
      project.responsibilities?.length > 0 ||
      project.technicalChallenges ||
      project.solutionsImplemented,
  );

  return (
    <article
      className="project-detail-themed site-page"
      style={themeStyle}
      data-project-accent={projectTheme.accent}
      data-project-primary={projectTheme.primary}
      data-project-hue={projectTheme.hue}
      data-project-theme-source={projectTheme.isConfigured ? 'configured' : projectTheme.isExtracted ? 'extracted' : 'default'}
    >
      <SeoHead
        overrides={{
          title: project.seoTitle || `${project.title} — Case Study | ${profile?.fullName || 'MJ'}`,
          description: project.seoDescription || project.shortDescription,
          path: canonicalPath,
          image: project.thumbnailUrl?.startsWith('http') ? project.thumbnailUrl : undefined,
        }}
        schemas={schemas}
      />

      <PageEntrance className="site-container">
        <div data-page-enter>
          <Breadcrumbs items={breadcrumbs} />
        </div>

        {/* Top Showcase Frame: Title, Introduction, Actions & Screenshots Gallery */}
        <div data-page-enter className="project-editorial-frame p-6 sm:p-8 lg:p-10">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span
              className="rounded-full px-3 py-1 font-semibold"
              style={{
                border: '1px solid rgba(var(--pt-primary-rgb), 0.45)',
                backgroundColor: 'rgba(var(--pt-primary-rgb), 0.14)',
                color: 'var(--pt-secondary)',
              }}
            >
              {project.category}
            </span>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1"
              style={{
                border: '1px solid var(--pt-border)',
                backgroundColor: 'var(--pt-surface-elevated)',
                color: 'var(--pt-text-muted)',
              }}
            >
              {project.projectType === 'Group' ? (
                <Users className="h-3.5 w-3.5" style={{ color: 'var(--pt-primary)' }} aria-hidden="true" />
              ) : (
                <UserCheck className="h-3.5 w-3.5" style={{ color: 'var(--pt-primary)' }} aria-hidden="true" />
              )}
              <span>{project.projectType || 'Individual'} Project</span>
            </span>
            {project.completionDate && (
              <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--pt-text-muted)' }}>
                <Calendar className="h-3.5 w-3.5" style={{ color: 'var(--pt-primary)' }} aria-hidden="true" />
                <span>{formatMonthYear(project.completionDate)}</span>
              </span>
            )}
          </div>

          <h1
            className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl"
            style={{ color: 'var(--pt-text)' }}
          >
            {project.title}
          </h1>

          <p
            className="mt-4 max-w-3xl text-base leading-relaxed sm:text-lg"
            style={{ color: 'var(--pt-text-muted)' }}
          >
            {project.shortDescription}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {demoHref && (
              <a
                href={demoHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-project-accent inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span>Live Demo</span>
              </a>
            )}
            {githubHref && (
              <a
                href={githubHref}
                target="_blank"
                rel="noopener noreferrer"
                className={`${
                  demoHref ? 'btn-project-dark' : 'btn-project-accent'
                } inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold`}
              >
                <Github className="h-4 w-4" aria-hidden="true" />
                <span>GitHub Repository</span>
              </a>
            )}
            <button
              type="button"
              onClick={handleShare}
              className="btn-project-dark inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium"
            >
              <Share2 className="h-4 w-4" style={{ color: 'var(--pt-secondary)' }} aria-hidden="true" />
              <span>Share</span>
            </button>
          </div>

          {/* Interactive Top Visual Showcase & Project Screenshots Gallery */}
          {activeMedia && (
            <div className="mt-8 space-y-4" data-testid="project-top-gallery">
              <div
                className="group relative overflow-hidden rounded-2xl bg-[#0b0b0f]"
                style={{
                  border: '1px solid rgba(var(--pt-accent-rgb), 0.3)',
                  boxShadow: '0 22px 48px -24px rgba(var(--pt-primary-rgb), 0.32)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setLightboxIndex(safeMediaIndex)}
                  aria-label={`Expand ${activeMedia.alt}`}
                  className="block w-full text-left focus-visible:outline-none"
                >
                  <img
                    src={activeMedia.url}
                    alt={activeMedia.alt}
                    decoding="async"
                    className="aspect-[16/9] w-full object-cover transition-transform duration-500 group-hover:scale-[1.015]"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => setLightboxIndex(safeMediaIndex)}
                  aria-label="Open full-screen gallery view"
                  className="ui-press absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/70 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md transition-colors hover:border-[var(--pt-accent)] sm:right-4 sm:top-4"
                >
                  <Maximize2 className="h-3.5 w-3.5" style={{ color: 'var(--pt-secondary)' }} aria-hidden="true" />
                  <span className="hidden sm:inline">Expand</span>
                </button>

                {mediaItems.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={goPrevMedia}
                      aria-label="Previous project image"
                      className="ui-press absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/70 text-white backdrop-blur-md hover:border-[var(--pt-accent)] sm:left-4 sm:h-10 sm:w-10"
                    >
                      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={goNextMedia}
                      aria-label="Next project image"
                      className="ui-press absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/70 text-white backdrop-blur-md hover:border-[var(--pt-accent)] sm:right-4 sm:h-10 sm:w-10"
                    >
                      <ChevronRight className="h-5 w-5" aria-hidden="true" />
                    </button>
                    <div
                      className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/75 px-3 py-1 font-pixel text-[11px] tabular-nums text-white backdrop-blur-md sm:bottom-4 sm:right-4"
                      style={{ border: '1px solid rgba(var(--pt-accent-rgb), 0.4)' }}
                    >
                      {padIndex(safeMediaIndex + 1)} / {padIndex(mediaItems.length)}
                    </div>
                  </>
                )}
              </div>

              {mediaItems.length > 1 && (
                <div>
                  <div className="mb-2.5 flex items-center justify-between gap-2 text-xs">
                    <span
                      className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-widest"
                      style={{ color: 'var(--pt-secondary)' }}
                    >
                      <Images className="h-3.5 w-3.5" style={{ color: 'var(--pt-primary)' }} aria-hidden="true" />
                      <span>
                        Project Screenshots{screenshotCount > 0 ? ` (${screenshotCount})` : ''}
                      </span>
                    </span>
                    <span style={{ color: 'var(--pt-text-muted)' }}>Select to preview or expand</span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                    {mediaItems.map((item, idx) => {
                      const isActive = idx === safeMediaIndex;
                      return (
                        <button
                          key={item.url}
                          type="button"
                          onClick={() => setActiveMediaIndex(idx)}
                          onDoubleClick={() => setLightboxIndex(idx)}
                          aria-label={`View ${item.alt}`}
                          aria-pressed={isActive}
                          className="group relative overflow-hidden rounded-xl bg-[#0b0b0f] text-left transition-all duration-200"
                          style={{
                            border: isActive
                              ? '2px solid var(--pt-primary)'
                              : '1px solid var(--pt-border)',
                            boxShadow: isActive
                              ? '0 0 0 2px rgba(var(--pt-primary-rgb), 0.25), 0 10px 24px -12px rgba(var(--pt-primary-rgb), 0.5)'
                              : 'none',
                          }}
                        >
                          <img
                            src={item.url}
                            alt={item.alt}
                            loading="lazy"
                            className={`aspect-video w-full object-cover transition-all duration-300 ${
                              isActive ? 'opacity-100' : 'opacity-70 group-hover:scale-[1.03] group-hover:opacity-100'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Flexible Content Grid */}
        <div data-page-enter className="mt-8 grid gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Left Detailed Case Study (adapts cleanly when sections exist) */}
          {hasMainSections && (
            <div className="min-w-0 space-y-6 lg:col-span-8">
              {project.fullDescription && (
                <section className="project-surface-card rounded-3xl p-6 sm:p-8">
                  <h2 className="flex items-center gap-2.5 text-xl font-bold" style={{ color: 'var(--pt-text)' }}>
                    <span
                      className="h-5 w-1 shrink-0 rounded-full"
                      style={{ backgroundColor: 'var(--pt-primary)' }}
                      aria-hidden="true"
                    />
                    <span>Project Overview</span>
                  </h2>
                  <RichTextContent content={project.fullDescription} variant="project" className="mt-4" />
                </section>
              )}

              {project.keyFeatures?.length > 0 && (
                <section className="project-surface-card rounded-3xl p-6 sm:p-8">
                  <h2 className="flex items-center gap-2 text-xl font-bold" style={{ color: 'var(--pt-text)' }}>
                    <Layers className="h-5 w-5" style={{ color: 'var(--pt-primary)' }} aria-hidden="true" />
                    <span>Key Features</span>
                  </h2>
                  <ul className="mt-4 space-y-3 text-sm sm:text-base" style={{ color: 'var(--pt-text-muted)' }}>
                    {project.keyFeatures.map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0"
                          style={{ color: 'var(--pt-primary)' }}
                          aria-hidden="true"
                        />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {project.responsibilities?.length > 0 && (
                <section className="project-surface-card rounded-3xl p-6 sm:p-8">
                  <h2 className="flex items-center gap-2.5 text-xl font-bold" style={{ color: 'var(--pt-text)' }}>
                    <span
                      className="h-5 w-1 shrink-0 rounded-full"
                      style={{ backgroundColor: 'var(--pt-primary)' }}
                      aria-hidden="true"
                    />
                    <span>My Responsibilities</span>
                  </h2>
                  <ul className="mt-4 space-y-2.5 text-sm sm:text-base" style={{ color: 'var(--pt-text-muted)' }}>
                    {project.responsibilities.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: 'var(--pt-primary)' }}
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {(project.technicalChallenges || project.solutionsImplemented) && (
                <section
                  className={`grid gap-6 ${
                    project.technicalChallenges && project.solutionsImplemented ? 'sm:grid-cols-2' : ''
                  }`}
                >
                  {project.technicalChallenges && (
                    <div className="project-surface-card min-w-0 rounded-3xl p-6">
                      <h2 className="flex items-center gap-2 text-base font-bold" style={{ color: 'var(--pt-text)' }}>
                        <Wrench className="h-4 w-4" style={{ color: 'var(--pt-primary)' }} aria-hidden="true" />
                        <span>Technical Challenges</span>
                      </h2>
                      <p className="mt-3 whitespace-pre-line text-sm leading-relaxed" style={{ color: 'var(--pt-text-muted)' }}>
                        {project.technicalChallenges}
                      </p>
                    </div>
                  )}

                  {project.solutionsImplemented && (
                    <div className="project-surface-highlight min-w-0 rounded-3xl p-6">
                      <h2 className="flex items-center gap-2 text-base font-bold" style={{ color: 'var(--pt-text)' }}>
                        <Lightbulb className="h-4 w-4" style={{ color: 'var(--pt-secondary)' }} aria-hidden="true" />
                        <span>Solutions Implemented</span>
                      </h2>
                      <p className="mt-3 whitespace-pre-line text-sm leading-relaxed" style={{ color: 'var(--pt-text)' }}>
                        {project.solutionsImplemented}
                      </p>
                    </div>
                  )}
                </section>
              )}
            </div>
          )}

          {/* Right Sidebar: Tech Stack, Links & Contact CTA */}
          <aside className={`min-w-0 space-y-6 ${hasMainSections ? 'lg:col-span-4' : 'lg:col-span-12'}`}>
            {project.technologies?.length > 0 && (
              <div className="project-surface-card rounded-3xl p-6">
                <h2
                  className="text-xs font-semibold uppercase tracking-widest"
                  style={{ color: 'var(--pt-secondary)' }}
                >
                  Technology Stack
                </h2>
                <div className="mt-4 flex flex-wrap gap-2">
                  {dedupeTechnologies(project.technologies).map((tech) => {
                    const meta = getSkillMeta(skillMap, tech);
                    return (
                      <TechBadge
                        key={tech}
                        name={tech}
                        iconKey={meta?.iconKey}
                        iconUrl={meta?.iconUrl}
                        categorySlug={meta?.categorySlug}
                        size="md"
                        className="project-tech-chip rounded-xl"
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {(githubHref || demoHref) && (
              <div className="project-surface-card rounded-3xl p-6">
                <h2
                  className="text-xs font-semibold uppercase tracking-widest"
                  style={{ color: 'var(--pt-secondary)' }}
                >
                  Project Links
                </h2>
                <div className="mt-4 flex flex-col gap-2.5">
                  {demoHref && (
                    <a
                      href={demoHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-project-accent inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Open Live Demo</span>
                    </a>
                  )}
                  {githubHref && (
                    <a
                      href={githubHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${
                        demoHref ? 'btn-project-dark' : 'btn-project-accent'
                      } inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold`}
                    >
                      <Github className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>View GitHub Repository</span>
                    </a>
                  )}
                </div>
              </div>
            )}

            <div className="project-surface-highlight rounded-3xl p-6">
              <h2
                className="text-xs font-semibold uppercase tracking-widest"
                style={{ color: 'var(--pt-secondary)' }}
              >
                Interested in this build?
              </h2>
              <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--pt-text-muted)' }}>
                Want to discuss the architecture, tech decisions, or collaborate on a similar system?
              </p>
              <Link
                to="/contact"
                className="btn-project-accent mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold"
              >
                <span>Discuss This Project</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>

        {/* Related Projects */}
        {related.length > 0 && (
          <section
            className="mt-12 pt-10 sm:mt-16 sm:pt-12"
            style={{ borderTop: '1px solid var(--pt-border)' }}
          >
            <div className="mb-6 flex items-center justify-between gap-4">
              <h2 className="text-2xl font-bold" style={{ color: 'var(--pt-text)' }}>
                More Projects
              </h2>
              <Link
                to="/projects"
                className="text-sm font-semibold transition-colors"
                style={{ color: 'var(--pt-secondary)' }}
              >
                View All →
              </Link>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {related.map((item) => {
                const relTheme = resolveProjectTheme(item);
                return (
                  <Link
                    key={item.$id || item.slug}
                    to={`/projects/${item.slug}`}
                    onMouseEnter={() => {
                      if (!relTheme.isConfigured && item.thumbnailUrl) {
                        extractProjectThemeFromImage(item.thumbnailUrl);
                      }
                    }}
                    className="project-related-card group flex min-w-0 flex-col rounded-2xl p-4"
                  >
                    <div
                      className="overflow-hidden rounded-xl bg-[#0b0b0f]"
                      style={{ border: '1px solid var(--pt-border)' }}
                    >
                      <img
                        src={item.thumbnailUrl}
                        alt={item.title}
                        loading="lazy"
                        className="aspect-[16/9] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="mt-4 px-0.5">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: relTheme.primary }}
                          aria-hidden="true"
                        />
                        <p className="text-xs font-medium" style={{ color: 'var(--pt-secondary)' }}>
                          {item.category}
                        </p>
                      </div>
                      <h3
                        className="project-related-title mt-1.5 font-bold transition-colors"
                        style={{ color: 'var(--pt-text)' }}
                      >
                        {item.title}
                      </h3>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </PageEntrance>

      {/* Lightbox Modal for Expanded Screenshots */}
      {isLightboxOpen && (
        <div
          ref={lightboxRef}
          role="dialog"
          aria-modal="true"
          aria-label="Expanded project screenshot"
          onClick={() => setLightboxIndex(null)}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/88 p-4 backdrop-blur-md"
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close expanded screenshot"
            className="ui-press fixed right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white hover:border-[var(--pt-accent)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          {mediaItems.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((prev) => (prev === null ? null : (prev - 1 + mediaItems.length) % mediaItems.length));
                }}
                aria-label="Previous expanded screenshot"
                className="ui-press fixed left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white hover:border-[var(--pt-accent)] sm:left-6 sm:h-11 sm:w-11"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % mediaItems.length));
                }}
                aria-label="Next expanded screenshot"
                className="ui-press fixed right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/65 text-white hover:border-[var(--pt-accent)] sm:right-6 sm:h-11 sm:w-11"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </>
          )}

          <div
            onClick={(e) => e.stopPropagation()}
            className="flex max-w-full flex-col items-center gap-3 lg:max-w-5xl"
          >
            <img
              ref={lightboxImgRef}
              src={mediaItems[lightboxIndex].url}
              alt={mediaItems[lightboxIndex].alt}
              className="max-h-[82svh] w-auto max-w-full rounded-2xl object-contain"
              style={{
                border: '1px solid rgba(var(--pt-accent-rgb), 0.42)',
                boxShadow: '0 24px 60px -16px rgba(var(--pt-primary-rgb), 0.35)',
              }}
            />
            {mediaItems.length > 1 && (
              <span
                className="rounded-full bg-black/75 px-3.5 py-1 font-pixel text-xs text-white"
                style={{ border: '1px solid rgba(var(--pt-accent-rgb), 0.4)' }}
              >
                {padIndex(lightboxIndex + 1)} / {padIndex(mediaItems.length)}
              </span>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
