import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, ExternalLink, Github } from 'lucide-react';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { ScrollReveal } from '@/components/animations/ScrollReveal';
import { SectionBlock } from '@/components/common/SectionBlock';
import { TechBadge } from '@/assets/icons/TechIcons';
import { buildSkillLookupMap, dedupeTechnologies, getSkillMeta } from '@/utils/skillLookup';
import { padIndex } from '@/utils/formatters';
import { sanitizeProjectUrl } from '@/utils/security';
import {
  extractProjectThemeFromImage,
  projectThemeToCssVars,
  resolveProjectTheme,
} from '@/utils/projectTheme';
import { gsap, prefersReducedMotion } from '@/components/animations/gsapConfig';

export function FeaturedProjectsSection() {
  const { projects, skills } = usePortfolio();
  const skillMap = useMemo(() => buildSkillLookupMap(skills), [skills]);
  const featured = useMemo(() => {
    const marked = projects.filter((p) => p.isFeatured);
    return marked.length > 0 ? marked : projects.slice(0, 6);
  }, [projects]);

  const [activeIndex, setActiveIndex] = useState(0);
  const stageRef = useRef(null);

  const safeIndex = featured.length > 0 ? activeIndex % featured.length : 0;
  const activeProject = featured[safeIndex];
  const nextProject = featured.length > 1 ? featured[(safeIndex + 1) % featured.length] : null;

  const goPrev = () => {
    if (featured.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + featured.length) % featured.length);
  };

  const goNext = () => {
    if (featured.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % featured.length);
  };

  useEffect(() => {
    if (!stageRef.current || prefersReducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.project-stage-animate',
        { opacity: 0, y: 10 },
        {
          opacity: 1,
          y: 0,
          duration: 0.38,
          stagger: 0.04,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        },
      );
    }, stageRef);
    return () => ctx.revert();
  }, [safeIndex]);

  if (!featured.length || !activeProject) {
    return null;
  }

  const githubHref = sanitizeProjectUrl(activeProject.githubUrl, 'github');
  const demoHref = sanitizeProjectUrl(activeProject.liveDemoUrl, 'demo');
  const activeTheme = resolveProjectTheme(activeProject);
  const activeThemeVars = projectThemeToCssVars(activeTheme);

  return (
    <SectionBlock id="projects">
      <ScrollReveal>
        {/* Interactive Studio Showcase Frame */}
        <div
          ref={stageRef}
          style={activeThemeVars}
          className="editorial-frame surface-studio-grid p-6 sm:p-8 lg:p-10 xl:p-12"
        >
          {/* Top Bar: Left Eyebrow + Title | Right Concise Description */}
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start lg:gap-6">
            <div className="min-w-0">
              <p className="font-pixel text-xs uppercase tracking-[0.2em] text-zinc-300 sm:text-sm">
                FEATURED WORK
              </p>
              <h2 className="project-stage-animate mt-2 font-['Sora'] text-2xl font-normal tracking-tight text-white sm:text-4xl lg:text-5xl">
                {activeProject.title}
              </h2>
            </div>

            <p className="project-stage-animate max-w-md text-sm leading-relaxed text-zinc-300 sm:text-base">
              {activeProject.shortDescription}
            </p>
          </div>

          {/* Main Image-First Showcase Stage (Zero text overlaid inside screenshots!) */}
          <div className="mt-8 grid gap-6 lg:mt-10 lg:grid-cols-12 lg:items-end xl:gap-8">
            {/* Left Bottom Info Column */}
            <div className="project-stage-animate order-2 flex min-w-0 flex-col justify-end gap-4 lg:order-1 lg:col-span-3">
              {activeProject.completionDate && (
                <p className="text-sm font-medium text-zinc-400">{activeProject.completionDate}</p>
              )}

              <p className="text-xl font-medium leading-snug text-white sm:text-2xl">
                {activeProject.category}
              </p>

              {/* Project Type + All Recognizable Technology Badges */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-white/15 bg-black/40 px-3 py-1 text-xs font-medium text-zinc-300">
                  {activeProject.projectType || 'Individual'}
                </span>
                {dedupeTechnologies(activeProject.technologies || []).map((tech) => {
                  const meta = getSkillMeta(skillMap, tech);
                  return (
                    <TechBadge
                      key={tech}
                      name={tech}
                      iconKey={meta?.iconKey}
                      iconUrl={meta?.iconUrl}
                      categorySlug={meta?.categorySlug}
                      className="bg-black/45"
                    />
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <Link
                  to={`/projects/${activeProject.slug}`}
                  className="group btn-orange-pill inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-medium"
                >
                  <span>Case Study</span>
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </Link>

                {githubHref && (
                  <a
                    href={githubHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${activeProject.title} GitHub repository`}
                    className="btn-dark-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-medium text-zinc-200"
                  >
                    <Github className="h-4 w-4" aria-hidden="true" />
                    <span>GitHub</span>
                  </a>
                )}

                {demoHref && (
                  <a
                    href={demoHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${activeProject.title} live demonstration`}
                    className="btn-dark-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-medium text-zinc-200"
                  >
                    <ExternalLink className="h-4 w-4 text-[#ff5c00]" aria-hidden="true" />
                    <span>Live Demo</span>
                  </a>
                )}
              </div>
            </div>

            {/* Center LARGE Unobstructed Project Screenshot */}
            <div className="project-stage-animate order-1 min-w-0 lg:order-2 lg:col-span-6">
              <Link
                to={`/projects/${activeProject.slug}`}
                aria-label={`View ${activeProject.title} case study`}
                className="group block overflow-hidden rounded-2xl border border-white/15 bg-[#08080b]"
              >
                <img
                  src={activeProject.thumbnailUrl}
                  alt={`${activeProject.title} project screenshot`}
                  decoding="async"
                  className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                />
              </Link>
            </div>

            {/* Right Adjacent Preview Card + Vibrant Orange Edge Strip + Slide Counter (< 01/04 >) */}
            <div className="order-3 flex min-w-0 flex-col justify-between gap-6 lg:col-span-3">
              {nextProject && (
                <button
                  type="button"
                  onClick={goNext}
                  aria-label={`Preview next project: ${nextProject.title}`}
                  className="group hidden items-stretch gap-3 text-left lg:flex"
                >
                  <div className="flex-1 overflow-hidden rounded-2xl border border-white/15 bg-[#0b0b0f] transition-colors group-hover:border-[#ff5c00]/60">
                    <img
                      src={nextProject.thumbnailUrl}
                      alt={`${nextProject.title} thumbnail`}
                      loading="lazy"
                      className="aspect-[4/3] w-full object-cover opacity-80 transition-opacity group-hover:opacity-100"
                    />
                  </div>
                  {/* Signature Vibrant Orange Vertical Accent Edge Strip from Reference Image 5 */}
                  <div
                    className="w-4 shrink-0 rounded-l-2xl bg-gradient-to-b from-[#ff8a3d] via-[#ff5c00] to-[#c2410c]"
                    aria-hidden="true"
                  />
                </button>
              )}

              {/* Slide Counter (< 01/04 >) sized safely for 1024px through 1920px */}
              <div className="flex items-center justify-between gap-2 sm:justify-start sm:gap-4 lg:justify-between lg:gap-2 xl:gap-3">
                <button
                  type="button"
                  onClick={goPrev}
                  disabled={featured.length <= 1}
                  aria-label="Previous featured project"
                  className="ui-press flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#ff8a3d] to-[#ff5c00] text-white hover:scale-105 disabled:opacity-40 xl:h-10 xl:w-10"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>

                <div className="font-pixel whitespace-nowrap text-2xl font-normal tabular-nums tracking-tight text-white sm:text-3xl lg:text-2xl xl:text-4xl">
                  <span>{padIndex(safeIndex + 1)}</span>
                  <span className="mx-1 font-['Sora'] text-lg font-light text-zinc-500 sm:text-xl lg:text-lg xl:text-2xl">/</span>
                  <span>{padIndex(featured.length)}</span>
                </div>

                <button
                  type="button"
                  onClick={goNext}
                  disabled={featured.length <= 1}
                  aria-label="Next featured project"
                  className="ui-press flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#ff8a3d] to-[#ff5c00] text-white hover:scale-105 disabled:opacity-40 xl:h-10 xl:w-10"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </ScrollReveal>

      {/* Spacious Image-First 2-Column Selected Projects Grid (Large clean screenshots, zero overlays inside images) */}
      <ScrollReveal staggerSelector=".project-card-clean" className="mt-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 sm:mb-8">
          <h3 className="text-2xl font-medium text-white sm:text-3xl">Selected Projects</h3>
          <Link
            to="/projects"
            className="group inline-flex items-center gap-2 text-sm font-medium text-[#ff7a29] transition-colors hover:text-[#ff5c00] sm:text-base"
          >
            <span>Explore All Projects ({projects.length})</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-6 sm:gap-8 md:grid-cols-2">
          {projects.slice(0, 4).map((project) => {
            const cardGithubHref = sanitizeProjectUrl(project.githubUrl, 'github');
            const cardDemoHref = sanitizeProjectUrl(project.liveDemoUrl, 'demo');
            const cardTheme = resolveProjectTheme(project);
            const cardVars = projectThemeToCssVars(cardTheme);

            return (
              <article
                key={project.$id || project.slug}
                style={cardVars}
                onMouseEnter={() => {
                  if (!cardTheme.isConfigured && project.thumbnailUrl) {
                    extractProjectThemeFromImage(project.thumbnailUrl);
                  }
                }}
                className="project-card-clean project-card-themed group flex min-w-0 flex-col rounded-2xl p-4 sm:p-5"
              >
                {/* Clean Large Unobstructed 16:9 Project Showcase Card */}
                <Link
                  to={`/projects/${project.slug}`}
                  aria-label={`View ${project.title} case study`}
                  className="project-card-thumb block overflow-hidden rounded-xl border border-white/10 bg-[#0c0c10] transition-colors duration-200"
                >
                  <img
                    src={project.thumbnailUrl}
                    alt={`${project.title} screenshot`}
                    loading="lazy"
                    className="aspect-[16/9] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </Link>

                {/* Clean Text & Tech Icons Below Image */}
                <div className="mt-5 flex flex-1 flex-col">
                  <div className="flex items-center justify-between gap-3">
                    <Link to={`/projects/${project.slug}`} className="min-w-0">
                      <h4 className="project-card-title font-['Sora'] text-xl font-semibold text-white transition-colors sm:text-2xl">
                        {project.title}
                      </h4>
                    </Link>
                    <span
                      className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold"
                      style={{ color: 'var(--pt-secondary)' }}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: 'var(--pt-primary)' }}
                        aria-hidden="true"
                      />
                      <span>{project.category}</span>
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-zinc-400">
                    {project.shortDescription}
                  </p>
                  <div className="mt-4 mb-5 flex flex-wrap gap-1.5">
                    {dedupeTechnologies(project.technologies || []).map((tech) => {
                      const meta = getSkillMeta(skillMap, tech);
                      return (
                        <TechBadge
                          key={tech}
                          name={tech}
                          iconKey={meta?.iconKey}
                          iconUrl={meta?.iconUrl}
                          categorySlug={meta?.categorySlug}
                        />
                      );
                    })}
                  </div>

                  {/* Functional Action Bar: Case Study + Available External Links */}
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
                    <Link
                      to={`/projects/${project.slug}`}
                      className="group/link inline-flex items-center gap-1.5 text-sm font-semibold text-white transition-colors"
                    >
                      <span>Case Study</span>
                      <ArrowUpRight
                        className="h-4 w-4 transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
                        style={{ color: 'var(--pt-primary)' }}
                        aria-hidden="true"
                      />
                    </Link>

                    {(cardGithubHref || cardDemoHref) && (
                      <div className="flex flex-wrap items-center gap-2">
                        {cardGithubHref && (
                          <a
                            href={cardGithubHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${project.title} GitHub repository`}
                            className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-[#16161d] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/30 hover:text-white"
                          >
                            <Github className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>GitHub</span>
                          </a>
                        )}
                        {cardDemoHref && (
                          <a
                            href={cardDemoHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${project.title} live demo`}
                            className="project-card-demo-btn inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium"
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Live Demo</span>
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </ScrollReveal>
    </SectionBlock>
  );
}
