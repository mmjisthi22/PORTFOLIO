import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { ScrollReveal } from '@/components/animations/ScrollReveal';
import { SectionBlock } from '@/components/common/SectionBlock';
import { formatFullDate } from '@/utils/formatters';

export function BlogPreviewSection() {
  const { blogPosts, blogCategories, siteSettings } = usePortfolio();

  // Only display when enabled in Admin Site Settings
  if (!siteSettings?.enableBlog || !blogPosts.length) return null;

  const getCategoryName = (slug) =>
    blogCategories.find((c) => c.slug === slug)?.name || slug || 'Engineering';

  return (
    <SectionBlock id="blog">
      <ScrollReveal staggerSelector=".blog-preview-card">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end lg:mb-10">
          <div className="border-l-2 border-[#ff5c00] pl-4">
            <p className="font-pixel text-xs uppercase tracking-[0.2em] text-zinc-400 sm:text-sm">
              Technical Writing
            </p>
            <h2 className="mt-2 text-3xl font-medium text-white sm:text-4xl lg:text-5xl">
              Articles &amp; <span className="text-[#ff5c00]">Notes</span>
            </h2>
          </div>

          <Link
            to="/blog"
            className="group inline-flex items-center gap-2 text-sm font-medium text-[#ff7a29] transition-colors hover:text-[#ff5c00] sm:text-base"
          >
            <span>View All Articles</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-6 sm:gap-8 md:grid-cols-2 lg:grid-cols-3">
          {blogPosts.slice(0, 3).map((post) => (
            <Link
              key={post.$id || post.slug}
              to={`/blog/${post.slug}`}
              className="blog-preview-card ui-card-interactive group flex min-w-0 flex-col rounded-3xl border border-white/[0.1] bg-[#101015]/95 p-5 transition-colors hover:border-[#ff5c00]/35 sm:p-6"
            >
              {/* Clean Unobstructed Featured Image */}
              <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#0d0d11]">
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
                  <span>{post.readingTimeMinutes || 3} min read</span>
                  {post.publishedAt && (
                    <>
                      <span aria-hidden="true">•</span>
                      <span>{formatFullDate(post.publishedAt)}</span>
                    </>
                  )}
                </div>

                <h3 className="mt-2.5 text-xl font-semibold leading-snug text-white transition-colors group-hover:text-[#ff7a29]">
                  {post.title}
                </h3>
                <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
                  {post.excerpt}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </ScrollReveal>
    </SectionBlock>
  );
}
