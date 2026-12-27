import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { portfolioService } from '@/services/appwrite/portfolioService';
import { SeoHead } from '@/components/common/SeoHead';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { PageEntrance } from '@/components/animations/PageTransition';
import { buildArticleSchema, buildBreadcrumbSchema } from '@/services/seo/seoService';
import { formatFullDate } from '@/utils/formatters';
import { sanitizeRichHtml } from '@/utils/htmlSanitizer';

export default function BlogDetailPage() {
  const { slug } = useParams();
  const { blogPosts, blogCategories, profile, seoMetadata, siteSettings } = usePortfolio();
  const [post, setPost] = useState(() => blogPosts.find((p) => p.slug === slug) || null);
  const [loading, setLoading] = useState(!post);

  useEffect(() => {
    let active = true;
    const cached = blogPosts.find((p) => p.slug === slug);
    if (cached) {
      setPost(cached);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    portfolioService
      .fetchBlogPostBySlug(slug)
      .then((res) => {
        if (active) setPost(res);
      })
      .catch(() => {
        if (active) setPost(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, blogPosts]);

  if (!siteSettings?.enableBlog) {
    return (
      <div className="site-page">
        <SeoHead overrides={{ path: `/blog/${slug || ''}`, noIndex: true }} />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 pt-28 pb-16 sm:px-6 md:px-8">
        <div className="h-96 animate-pulse rounded-3xl bg-white/[0.04]" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="mx-auto max-w-3xl px-4 pt-32 pb-20 text-center sm:px-6">
        <SeoHead overrides={{ title: 'Article Not Found', noIndex: true }} />
        <h1 className="text-3xl font-bold text-white">Article Not Found</h1>
        <p className="mt-3 text-sm text-zinc-400">This article may have been moved or unpublished.</p>
        <Link to="/blog" className="btn-orange-pill mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold">
          <ArrowLeft className="h-4 w-4" />
          Back to Blog
        </Link>
      </div>
    );
  }

  const defaultSeo = seoMetadata.find((m) => m.pageKey === 'default');
  const domain = (defaultSeo?.canonicalDomain || window.location.origin).replace(/\/+$/, '');
  const canonicalPath = `/blog/${post.slug}`;
  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: 'Blog', path: '/blog' },
    { name: post.title, path: canonicalPath },
  ];

  const categoryName = blogCategories.find((c) => c.slug === post.categorySlug)?.name || post.categorySlug;
  const safeContent = sanitizeRichHtml(post.content);

  const schemas = [
    buildArticleSchema({
      post,
      profile,
      canonicalUrl: `${domain}${canonicalPath}`,
      ogImage: post.featuredImageUrl?.startsWith('http') ? post.featuredImageUrl : `${domain}/images/og-cover.png`,
    }),
    buildBreadcrumbSchema(breadcrumbs, domain),
  ];

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Article URL copied to clipboard');
    } catch {
      toast.error('Failed to copy URL');
    }
  };

  return (
    <article className="site-page">
      <SeoHead
        overrides={{
          title: post.seoTitle || `${post.title} | ${profile?.fullName || 'MJ'}`,
          description: post.seoDescription || post.excerpt,
          path: canonicalPath,
          type: 'article',
          image: post.featuredImageUrl?.startsWith('http') ? post.featuredImageUrl : undefined,
        }}
        schemas={schemas}
      />

      <PageEntrance className="mx-auto max-w-4xl px-4 sm:px-6 md:px-8 lg:px-10">
        <div data-page-enter>
          <Breadcrumbs items={breadcrumbs} />
        </div>

        <div data-page-enter className="editorial-frame p-6 sm:p-8 lg:p-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
              {categoryName && (
                <span className="rounded-full border border-[#ff5c00]/35 bg-[#ff5c00]/12 px-3 py-1 font-semibold text-[#ff8a47]">
                  {categoryName}
                </span>
              )}
              {post.publishedAt && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-[#ff5c00]" aria-hidden="true" />
                  {formatFullDate(post.publishedAt)}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-[#ff5c00]" aria-hidden="true" />
                {post.readingTimeMinutes || 3} min read
              </span>
            </div>

            <button
              type="button"
              onClick={handleShare}
              className="btn-dark-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium"
            >
              <Share2 className="h-3.5 w-3.5 text-[#ff5c00]" aria-hidden="true" />
              Share
            </button>
          </div>

          <h1 className="mt-5 text-2xl font-bold leading-tight text-white sm:text-4xl">{post.title}</h1>
          <p className="mt-4 text-base leading-relaxed text-zinc-300">{post.excerpt}</p>

          {post.featuredImageUrl && (
            <div className="mt-6 overflow-hidden rounded-2xl border border-white/10 sm:mt-8">
              <img src={post.featuredImageUrl} alt={post.title} className="aspect-[16/9] w-full object-cover" />
            </div>
          )}

          {/* Strictly DOMPurify-sanitized rich HTML content */}
          <div
            className="article-prose mt-8"
            dangerouslySetInnerHTML={{ __html: safeContent }}
          />

          {post.tags?.length > 0 && (
            <div className="mt-10 flex flex-wrap gap-2 border-t border-white/[0.08] pt-6">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-white/10 bg-[#17171f] px-3 py-1 text-xs text-zinc-300"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        <div data-page-enter className="mt-8">
          <Link
            to="/blog"
            className="group inline-flex items-center gap-2 text-sm font-semibold text-zinc-300 transition-colors hover:text-[#ff5c00]"
          >
            <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true" />
            Back to all articles
          </Link>
        </div>
      </PageEntrance>
    </article>
  );
}

