import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ExternalLink, Github, Search, SlidersHorizontal, X } from 'lucide-react';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { SeoHead } from '@/components/common/SeoHead';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { PageEntrance } from '@/components/animations/PageTransition';
import { TechBadge } from '@/assets/icons/TechIcons';
import { buildSkillLookupMap, dedupeTechnologies, getSkillMeta } from '@/utils/skillLookup';
import { buildBreadcrumbSchema } from '@/services/seo/seoService';
import { sanitizeProjectUrl } from '@/utils/security';
import {
  extractProjectThemeFromImage,
  projectThemeToCssVars,
  resolveProjectTheme,
} from '@/utils/projectTheme';

const PAGE_SIZE = 8;

export default function ProjectsPage() {
  const { projects, skills, seoMetadata, isLoading } = usePortfolio();
  const skillMap = useMemo(() => buildSkillLookupMap(skills), [skills]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedTech, setSelectedTech] = useState('All');
  const [selectedType, setSelectedType] = useState('All');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const defaultSeo = seoMetadata.find((m) => m.pageKey === 'default');
  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Projects', path: '/projects' },
  ];

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(projects.map((p) => p.category).filter(Boolean)))],
    [projects],
  );

  const allTechs = useMemo(
    () => ['All', ...Array.from(new Set(projects.flatMap((p) => p.technologies || []).filter(Boolean))).sort()],
    [projects],
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((project) => {
      if (selectedCategory !== 'All' && project.category !== selectedCategory) return false;
      if (selectedType !== 'All' && project.projectType !== selectedType) return false;
      if (selectedTech !== 'All' && !(project.technologies || []).includes(selectedTech)) return false;
      if (q) {
        const haystack = [
          project.title,
          project.shortDescription,
          project.category,
          ...(project.technologies || []),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [projects, searchQuery, selectedCategory, selectedTech, selectedType]);

  const displayed = filtered.slice(0, visibleCount);
  const hasFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'All' ||
    selectedTech !== 'All' ||
    selectedType !== 'All';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedTech('All');
    setSelectedType('All');
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <div className="site-page">
      <SeoHead
        pageKey="projects"
        overrides={{ path: '/projects' }}
        schemas={[buildBreadcrumbSchema(breadcrumbs, defaultSeo?.canonicalDomain)]}
      />

      <PageEntrance className="site-container">
        <div data-page-enter>
          <Breadcrumbs items={breadcrumbs} />
        </div>

        {/* Header */}
        {(isLoading || projects.length > 0) && (
          <div data-page-enter className="flex flex-col justify-between gap-4 border-b border-white/[0.1] pb-8 lg:flex-row lg:items-end lg:gap-6">
            <div className="min-w-0">
              <p className="font-pixel text-xs uppercase tracking-[0.2em] text-[#ff5c00] sm:text-sm">
                Engineering Showcase
              </p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-5xl">
                Software <span className="text-[#ff5c00]">Projects</span>
              </h1>
              <p className="mt-3 max-w-2xl text-base leading-relaxed text-zinc-400">
                Individual and collaborative software builds. Filter by category, technology, or type.
              </p>
            </div>

            {projects.length > 0 && (
              <div className="shrink-0 font-['Sora'] text-sm text-zinc-400 sm:text-base">
                Showing <span className="font-semibold text-white">{filtered.length}</span> of{' '}
                <span className="text-zinc-300">{projects.length}</span> projects
              </div>
            )}
          </div>
        )}

        {/* Clean Search & Filter Bar (only rendered when projects exist) */}
        {projects.length > 0 && (
          <div data-page-enter className="mt-8 space-y-4 rounded-2xl border border-white/10 bg-[#101015] p-4 sm:p-6">
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-12 lg:gap-4">
              <div className="relative min-w-0 md:col-span-2 lg:col-span-5">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  placeholder="Search projects or technologies..."
                  aria-label="Search projects"
                  className="w-full rounded-xl border border-white/12 bg-[#15151c] py-3 pl-10 pr-4 text-sm text-white placeholder-zinc-500 focus:border-[#ff5c00] focus:outline-none sm:text-base"
                />
              </div>

              <div className="min-w-0 lg:col-span-3">
                <label htmlFor="tech-filter" className="sr-only">
                  Filter by technology
                </label>
                <div className="relative">
                  <SlidersHorizontal
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#ff5c00]"
                    aria-hidden="true"
                  />
                  <select
                    id="tech-filter"
                    value={selectedTech}
                    onChange={(e) => {
                      setSelectedTech(e.target.value);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    className="w-full appearance-none rounded-xl border border-white/12 bg-[#15151c] py-3 pl-10 pr-4 text-sm text-zinc-200 focus:border-[#ff5c00] focus:outline-none sm:text-base"
                  >
                    {allTechs.map((tech) => (
                      <option key={tech} value={tech} className="bg-[#111116]">
                        {tech === 'All' ? 'All Technologies' : tech}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex min-w-0 items-center gap-2 lg:col-span-4">
                {['All', 'Individual', 'Group'].map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setSelectedType(type);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    className={`flex-1 whitespace-nowrap rounded-xl px-2.5 py-3 text-xs font-medium transition-colors sm:text-sm ${
                      selectedType === type
                        ? 'bg-[#ff5c00] text-white'
                        : 'border border-white/12 bg-[#15151c] text-zinc-300 hover:text-white'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                      selectedCategory === cat
                        ? 'bg-white text-black'
                        : 'border border-white/12 bg-[#15151c] text-zinc-300 hover:border-white/30 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#ff8a47] hover:text-[#ff5c00]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  Reset filters
                </button>
              )}
            </div>
          </div>
        )}

        {/* Large Visual Project Cards Grid with Per-Project Theme Accents */}
        {isLoading ? (
          <div className="mt-10 grid gap-8 md:grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-[440px] animate-pulse rounded-2xl bg-white/[0.04]" />
            ))}
          </div>
        ) : displayed.length > 0 ? (
          <>
            <div data-page-enter className="mt-8 grid gap-7 sm:mt-10 sm:gap-8 md:grid-cols-2">
              {displayed.map((project) => {
                const githubHref = sanitizeProjectUrl(project.githubUrl, 'github');
                const demoHref = sanitizeProjectUrl(project.liveDemoUrl, 'demo');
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
                    className="project-card-themed group flex min-w-0 flex-col overflow-hidden rounded-2xl p-4 sm:p-5"
                  >
                    {/* Large Unobstructed 16:9 Project Thumbnail */}
                    <Link
                      to={`/projects/${project.slug}`}
                      aria-label={`View ${project.title} case study`}
                      className="project-card-thumb block overflow-hidden rounded-xl border border-white/10 bg-[#0b0b0f] transition-colors duration-200"
                    >
                      <img
                        src={project.thumbnailUrl}
                        alt={`${project.title} screenshot`}
                        loading="lazy"
                        className="aspect-[16/9] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </Link>

                    {/* Clean Concise Details Below Image */}
                    <div className="mt-5 flex flex-1 flex-col">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span
                          className="inline-flex items-center gap-1.5 font-semibold"
                          style={{ color: 'var(--pt-secondary)' }}
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: 'var(--pt-primary)' }}
                            aria-hidden="true"
                          />
                          <span>{project.category}</span>
                        </span>
                        {project.completionDate && (
                          <span className="text-zinc-500">{project.completionDate}</span>
                        )}
                      </div>

                      <Link to={`/projects/${project.slug}`}>
                        <h2 className="project-card-title mt-2 text-xl font-semibold text-white transition-colors sm:text-2xl">
                          {project.title}
                        </h2>
                      </Link>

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

                        {(githubHref || demoHref) && (
                          <div className="flex flex-wrap items-center gap-2">
                            {githubHref && (
                              <a
                                href={githubHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${project.title} GitHub repository`}
                                className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-[#16161d] px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/30 hover:text-white"
                              >
                                <Github className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>GitHub</span>
                              </a>
                            )}
                            {demoHref && (
                              <a
                                href={demoHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${project.title} Live Demo`}
                                className="project-card-demo-btn inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium"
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

            {visibleCount < filtered.length && (
              <div className="mt-12 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  className="btn-dark-pill rounded-full px-7 py-3.5 text-sm font-medium sm:text-base"
                >
                  Load More Projects ({filtered.length - visibleCount} remaining)
                </button>
              </div>
            )}
          </>
        ) : null}
      </PageEntrance>
    </div>
  );
}
