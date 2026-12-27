import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Clock, Search, Tag, X } from 'lucide-react';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { SeoHead } from '@/components/common/SeoHead';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { PageEntrance } from '@/components/animations/PageTransition';
import { buildBreadcrumbSchema } from '@/services/seo/seoService';
import { formatFullDate } from '@/utils/formatters';

export default function BlogPage() {
  const { blogPosts, blogCategories, siteSettings, seoMetadata, isLoading } = usePortfolio();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedTag, setSelectedTag] = useState('all');

  const defaultSeo = seoMetadata.find((m) => m.pageKey === 'default');
  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Blog', path: '/blog' },
  ];

  const allTags = useMemo(
    () => Array.from(new Set(blogPosts.flatMap((p) => p.tags || []))).sort(),
    [blogPosts],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return blogPosts.filter((post) => {
      if (selectedCategory !== 'all' && post.categorySlug !== selectedCategory) return false;
      if (selectedTag !== 'all' && !(post.tags || []).includes(selectedTag)) return false;
      if (q) {
        const hay = [post.title, post.excerpt, ...(post.tags || [])].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [blogPosts, search, selectedCategory, selectedTag]);

  const hasFilters = search.trim() !== '' || selectedCategory !== 'all' || selectedTag !== 'all';

  const resetFilters = () => {
    setSearch('');
    setSelectedCategory('all');
    setSelectedTag('all');
  };

  if (!siteSettings?.enableBlog || (!isLoading && blogPosts.length === 0)) {
    return (
      <div className="site-page">
        <SeoHead pageKey="blog" overrides={{ path: '/blog', noIndex: true }} />
      </div>
    );
  }

  const getCategoryName = (slug) =>
    blogCategories.find((c) => c.slug === slug)?.name || slug || 'Engineering';

  return (
    <div className="site-page">
      <SeoHead
        pageKey="blog"
        overrides={{ path: '/blog' }}
        schemas={[buildBreadcrumbSchema(breadcrumbs, defaultSeo?.canonicalDomain)]}
      />

      <PageEntrance className="site-container">
        <div data-page-enter>
          <Breadcrumbs items={breadcrumbs} />
        </div>

        <div data-page-enter className="border-b border-white/[0.1] pb-8">
          <p className="font-pixel text-xs uppercase tracking-[0.2em] text-[#ff5c00] sm:text-sm">Technical Articles</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-5xl">
            Engineering <span className="text-[#ff5c00]">Blog</span>
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-zinc-400">
            Notes, tutorials, and architectural write-ups on full-stack software engineering, security, and interactive
            web interfaces.
          </p>
        </div>

        {/* Search & Filters */}
        <div data-page-enter className="mt-8 space-y-4 rounded-2xl border border-white/10 bg-[#101015] p-4 sm:p-6">
          <div className="grid gap-4 md:grid-cols-12">
            <div className="relative min-w-0 md:col-span-6">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search articles or tags..."
                aria-label="Search technical articles"
                className="w-full rounded-xl border border-white/12 bg-[#15151c] py-3 pl-10 pr-4 text-sm text-white placeholder-zinc-500 focus:border-[#ff5c00] focus:outline-none sm:text-base"
              />
            </div>

            <div className="flex min-w-0 flex-wrap items-center gap-2 md:col-span-6">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
                  selectedCategory === 'all'
                    ? 'bg-[#ff5c00] text-white'
                    : 'border border-white/10 bg-[#15151c] text-zinc-400 hover:text-white'
                }`}
              >
                All Categories
              </button>
              {blogCategories.map((cat) => (
                <button
                  key={cat.$id || cat.slug}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
                    selectedCategory === cat.slug
                      ? 'bg-[#ff5c00] text-white'
                      : 'border border-white/10 bg-[#15151c] text-zinc-400 hover:text-white'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {allTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3.5">
              <Tag className="h-3.5 w-3.5 text-[#ff5c00]" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setSelectedTag('all')}
                className={`rounded-md px-2.5 py-1 text-[11px] ${
                  selectedTag === 'all' ? 'bg-white text-black font-semibold' : 'bg-[#17171f] text-zinc-400 hover:text-white'
                }`}
              >
                All Tags
              </button>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(tag)}
                  className={`rounded-md px-2.5 py-1 text-[11px] ${
                    selectedTag === tag ? 'bg-white text-black font-semibold' : 'bg-[#17171f] text-zinc-400 hover:text-white'
                  }`}
                >
                  #{tag}
                </button>
              ))}
              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-[#ff8a47] hover:text-[#ff5c00]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset filters
                </button>
              )}
            </div>
          )}
        </div>

        {/* Articles Grid — Image-First Unobstructed Cards (Zero empty-state placeholders) */}
        {isLoading ? (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-80 animate-pulse rounded-2xl bg-white/[0.04]" />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div data-page-enter className="mt-8 grid gap-6 sm:mt-10 sm:gap-8 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((post) => (
              <Link
                key={post.$id || post.slug}
                to={`/blog/${post.slug}`}
                className="ui-card-interactive group flex min-w-0 flex-col rounded-3xl border border-white/[0.1] bg-[#101015]/95 p-5 transition-colors hover:border-[#ff5c00]/35 sm:p-6"
              >
                <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#0c0c10] transition-colors duration-200 group-hover:border-[#ff5c00]/40">
                  <img
                    src={post.featuredImageUrl}
                    alt={post.title}
                    loading="lazy"
                    className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>

                <div className="mt-5 flex flex-1 flex-col">
                  <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-400">
                    <span className="font-medium text-[#ff8a47]">{getCategoryName(post.categorySlug)}</span>
                    <span aria-hidden="true">•</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#ff5c00]" aria-hidden="true" />
                      {post.readingTimeMinutes || 3} min read
                    </span>
                    {post.publishedAt && (
                      <>
                        <span aria-hidden="true">•</span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-[#ff5c00]" aria-hidden="true" />
                          {formatFullDate(post.publishedAt)}
                        </span>
                      </>
                    )}
                  </div>

                  <h2 className="mt-2.5 text-xl font-semibold leading-snug text-white group-hover:text-[#ff7a29]">
                    {post.title}
                  </h2>
                  <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
                    {post.excerpt}
                  </p>

                  {post.tags?.length > 0 && (
                    <div className="mt-4 mb-5 flex flex-wrap gap-2">
                      {post.tags.slice(0, 4).map((tag) => (
                        <span key={tag} className="rounded-full bg-white/[0.05] px-2.5 py-0.5 text-xs text-zinc-400">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}

                  <span className="mt-auto inline-flex items-center gap-1.5 border-t border-white/[0.08] pt-4 text-sm font-semibold text-zinc-200 group-hover:text-[#ff5c00]">
                    <span>Read Full Article</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : null}
      </PageEntrance>
    </div>
  );
}

