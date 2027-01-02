import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { BookOpen, Edit2, ExternalLink, Plus, Save, Send, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Query } from 'appwrite';
import { portfolioService } from '@/services/appwrite/portfolioService';
import { storageService } from '@/services/appwrite/storageService';
import { APPWRITE_CONFIG } from '@/services/appwrite/config';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { blogPostSchema } from '@/utils/validation';
import { estimateReadingTime, getSafeErrorMessage, parseListInput, slugify } from '@/utils/security';
import {
  AdminBadge,
  AdminCard,
  AdminEditorHeader,
  AdminEmptyState,
  AdminField,
  AdminLoadingState,
  AdminPageHeader,
  AdminToggle,
  ConfirmDialog,
  adminInputClass,
} from '@/components/admin/AdminUI';
import { FileUploadField } from '@/components/admin/FileUploadField';
import { RichTextEditor } from '@/components/admin/RichTextEditor';

const EMPTY_POST = {
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  categorySlug: '',
  tagsText: '',
  readingTimeMinutes: 3,
  publishedAt: new Date().toISOString().slice(0, 10),
  isPublished: false,
  seoTitle: '',
  seoDescription: '',
};

export default function AdminBlogPage() {
  const { refresh } = usePortfolio();
  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editorMode, setEditorMode] = useState(false);
  const [editing, setEditing] = useState(null);
  const [featuredImageFileId, setFeaturedImageFileId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  const form = useForm({ resolver: zodResolver(blogPostSchema), defaultValues: EMPTY_POST });

  const load = async () => {
    setLoading(true);
    try {
      const [postRes, catRes] = await Promise.all([
        portfolioService.listAdminCollection('blogPosts', [Query.orderDesc('$createdAt'), Query.limit(100)]),
        portfolioService.listAdminCollection('blogCategories', [Query.limit(50)]),
      ]);
      setPosts(postRes.documents);
      setCategories(catRes.documents);
    } catch (err) {
      toast.error(getSafeErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setFeaturedImageFileId('');
    form.reset({
      ...EMPTY_POST,
      categorySlug: categories[0]?.slug || '',
      publishedAt: new Date().toISOString().slice(0, 10),
    });
    setEditorMode(true);
  };

  const openEdit = (post) => {
    setEditing(post);
    setFeaturedImageFileId(post.featuredImageFileId || '');
    form.reset({
      title: post.title || '',
      slug: post.slug || '',
      excerpt: post.excerpt || '',
      content: post.content || '',
      categorySlug: post.categorySlug || '',
      tagsText: (post.tags || []).join(', '),
      readingTimeMinutes: post.readingTimeMinutes || 3,
      publishedAt: post.publishedAt || '',
      isPublished: Boolean(post.isPublished),
      seoTitle: post.seoTitle || '',
      seoDescription: post.seoDescription || '',
    });
    setEditorMode(true);
  };

  const submitPost = (publishFlag) => {
    form.setValue('isPublished', publishFlag, { shouldDirty: true });
    form.handleSubmit(async (values) => {
      const payload = {
        title: values.title,
        slug: values.slug,
        excerpt: values.excerpt,
        content: values.content,
        categorySlug: values.categorySlug,
        tags: parseListInput(values.tagsText, ','),
        featuredImageFileId,
        readingTimeMinutes: values.readingTimeMinutes || estimateReadingTime(values.content),
        publishedAt: values.publishedAt || new Date().toISOString().slice(0, 10),
        isPublished: publishFlag,
        seoTitle: values.seoTitle,
        seoDescription: values.seoDescription,
      };

      try {
        if (editing) {
          await portfolioService.updateAdminDocument('blogPosts', editing.$id, payload);
          toast.success(publishFlag ? 'Article published' : 'Draft saved');
        } else {
          await portfolioService.createAdminDocument('blogPosts', payload);
          toast.success(publishFlag ? 'Article published' : 'Draft created');
        }
        setEditorMode(false);
        await load();
        await refresh();
      } catch (err) {
        toast.error(getSafeErrorMessage(err));
      }
    })();
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    const name = newCatName.trim();
    if (name.length < 2) return;
    try {
      await portfolioService.createAdminDocument('blogCategories', { name, slug: slugify(name) });
      setNewCatName('');
      toast.success('Blog category created');
      await load();
      await refresh();
    } catch (err) {
      toast.error(getSafeErrorMessage(err));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.featuredImageFileId) {
        await storageService
          .deleteFile(APPWRITE_CONFIG.buckets.blogImages, deleteTarget.featuredImageFileId)
          .catch(() => {});
      }
      await portfolioService.deleteAdminDocument('blogPosts', deleteTarget.$id);
      toast.success('Article deleted');
      setDeleteTarget(null);
      await load();
      await refresh();
    } catch (err) {
      toast.error(getSafeErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  if (editorMode) {
    return (
      <div className="pb-10">
        <AdminEditorHeader
          title={editing ? form.watch('title') || 'Edit Article' : form.watch('title') || 'New Technical Article'}
          subtitle={`/blog/${form.watch('slug') || 'article-slug'}`}
          backLabel="Articles"
          onBack={() => setEditorMode(false)}
          badge={
            <AdminBadge variant={form.watch('isPublished') ? 'green' : 'amber'}>
              {form.watch('isPublished') ? 'Published' : 'Draft'}
            </AdminBadge>
          }
          actions={
            <>
              <button
                type="button"
                onClick={() => setEditorMode(false)}
                className="rounded-lg border border-white/10 bg-[#15151e] px-3.5 py-2 text-xs font-medium text-zinc-300 hover:border-white/25 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={form.formState.isSubmitting}
                onClick={() => submitPost(false)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1b1b26] px-3.5 py-2 text-xs font-semibold text-white hover:border-amber-500/50 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5 text-amber-400" />
                <span>Save Draft</span>
              </button>
              <button
                type="button"
                disabled={form.formState.isSubmitting}
                onClick={() => submitPost(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff5c00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e65300] disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Publish</span>
              </button>
            </>
          }
        />

        <div className="space-y-6">
          <AdminCard title="Article Metadata">
            <div className="grid gap-5 sm:grid-cols-2">
              <AdminField label="Article Title" htmlFor="b-title" required error={form.formState.errors.title?.message}>
                <input
                  id="b-title"
                  className={adminInputClass}
                  {...form.register('title', {
                    onChange: (e) => {
                      if (!editing) form.setValue('slug', slugify(e.target.value));
                    },
                  })}
                />
              </AdminField>
              <AdminField label="Slug" htmlFor="b-slug" required error={form.formState.errors.slug?.message}>
                <input id="b-slug" className={`${adminInputClass} font-mono`} {...form.register('slug')} />
              </AdminField>
              <AdminField label="Category" htmlFor="b-cat">
                <select id="b-cat" className={adminInputClass} {...form.register('categorySlug')}>
                  <option value="" className="bg-[#14141c]">Uncategorized</option>
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug} className="bg-[#14141c]">{c.name}</option>
                  ))}
                </select>
              </AdminField>
              <AdminField label="Published Date" htmlFor="b-date">
                <input id="b-date" type="date" className={adminInputClass} {...form.register('publishedAt')} />
              </AdminField>
              <AdminField label="Tags (comma-separated)" htmlFor="b-tags">
                <input id="b-tags" className={adminInputClass} {...form.register('tagsText')} placeholder="React, Security, Appwrite" />
              </AdminField>
              <AdminField label="Reading Time (minutes)" htmlFor="b-read">
                <input id="b-read" type="number" className={adminInputClass} {...form.register('readingTimeMinutes')} />
              </AdminField>
            </div>

            <div className="mt-5">
              <AdminField label="Excerpt / Summary" htmlFor="b-exc" required error={form.formState.errors.excerpt?.message}>
                <textarea id="b-exc" rows={2} className={adminInputClass} {...form.register('excerpt')} />
              </AdminField>
            </div>
          </AdminCard>

          <AdminCard title="Article Content" subtitle="Write and format your technical article with rich text, code blocks, and live preview.">
            {form.formState.errors.content && (
              <p role="alert" className="mb-3 text-xs font-medium text-red-400">
                {form.formState.errors.content.message}
              </p>
            )}
            <RichTextEditor
              id="b-content"
              value={form.watch('content') || ''}
              onChange={(html) => {
                form.setValue('content', html, { shouldDirty: true });
                form.setValue('readingTimeMinutes', estimateReadingTime(html));
              }}
              imageBucketId={APPWRITE_CONFIG.buckets.blogImages}
              previewVariant="article"
            />
          </AdminCard>

          <AdminCard title="Cover Image & SEO">
            <div className="space-y-5">
              <FileUploadField
                label="Featured Image"
                bucketId={APPWRITE_CONFIG.buckets.blogImages}
                fileId={featuredImageFileId}
                previewSize="lg"
                onUploaded={(fid) => setFeaturedImageFileId(fid)}
                onRemove={() => setFeaturedImageFileId('')}
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <AdminField label="SEO Title Override" htmlFor="b-seot">
                  <input id="b-seot" className={adminInputClass} {...form.register('seoTitle')} />
                </AdminField>
                <AdminField label="SEO Meta Description" htmlFor="b-seod">
                  <input id="b-seod" className={adminInputClass} {...form.register('seoDescription')} />
                </AdminField>
              </div>
              <AdminToggle
                id="b-pub"
                label="Publish Article"
                description="Make visible on /blog immediately."
                checked={form.watch('isPublished')}
                onChange={(v) => form.setValue('isPublished', v)}
              />
            </div>
          </AdminCard>
        </div>
      </div>
    );
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Content Management"
        title="Blog & Technical Articles"
        description="Write, format, publish, and categorize technical articles with full SEO metadata."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff5c00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e65300]"
          >
            <Plus className="h-4 w-4" />
            <span>New Article</span>
          </button>
        }
      />

      {/* Quick Category Bar */}
      <form
        onSubmit={handleAddCategory}
        className="mb-6 flex flex-wrap items-center gap-2.5 rounded-xl border border-white/[0.08] bg-[#111117] p-4"
      >
        <span className="text-xs font-semibold text-zinc-400">Categories:</span>
        {categories.map((c) => (
          <AdminBadge key={c.$id}>{c.name}</AdminBadge>
        ))}
        <div className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto">
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="New category name"
            className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#16161e] px-3 py-1.5 text-xs text-white focus:border-[#ff5c00] focus:outline-none sm:w-48"
          />
          <button
            type="submit"
            className="shrink-0 rounded-lg bg-[#ff5c00]/20 px-3 py-1.5 text-xs font-semibold text-[#ff8a47] hover:bg-[#ff5c00] hover:text-white"
          >
            Add
          </button>
        </div>
      </form>

      {loading ? (
        <AdminLoadingState label="Loading blog articles..." />
      ) : posts.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-2">
          {posts.map((post) => {
            const coverUrl = post.featuredImageFileId
              ? storageService.getFileViewUrl(APPWRITE_CONFIG.buckets.blogImages, post.featuredImageFileId)
              : '';
            return (
              <article
                key={post.$id}
                className="group flex flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#111117] transition-colors hover:border-white/20"
              >
                {coverUrl && (
                  <button
                    type="button"
                    onClick={() => openEdit(post)}
                    className="aspect-[16/9] w-full overflow-hidden border-b border-white/[0.06] bg-[#0c0c11] text-left"
                  >
                    <img
                      src={coverUrl}
                      alt={post.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </button>
                )}
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <AdminBadge variant={post.isPublished ? 'green' : 'amber'}>
                      {post.isPublished ? 'Published' : 'Draft'}
                    </AdminBadge>
                    <span className="text-[11px] text-zinc-500">
                      {post.publishedAt} · {post.readingTimeMinutes || 3} min read
                    </span>
                  </div>
                  <button type="button" onClick={() => openEdit(post)} className="mt-2 text-left">
                    <h2 className="text-base font-semibold text-white transition-colors group-hover:text-[#ff8a47]">
                      {post.title}
                    </h2>
                  </button>
                  <p className="mt-1.5 line-clamp-2 text-xs text-zinc-400">{post.excerpt}</p>
                  <div className="mt-auto flex items-center gap-2 border-t border-white/[0.06] pt-4">
                    <button
                      type="button"
                      onClick={() => openEdit(post)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-[#181822] px-3 py-2 text-xs font-medium text-white hover:border-[#ff5c00]"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    {post.isPublished && post.slug && (
                      <a
                        href={`/blog/${post.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#15151e] px-3 py-2 text-xs text-zinc-300 hover:border-white/25 hover:text-white"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>View</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(post)}
                      aria-label={`Delete ${post.title}`}
                      className="inline-flex items-center rounded-lg border border-red-500/25 bg-red-950/30 p-2 text-red-300 hover:bg-red-950/60"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <AdminEmptyState
          icon={BookOpen}
          title="No articles yet"
          description="Write technical deep-dives and engineering notes with the rich-text editor."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff5c00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e65300]"
            >
              <Plus className="h-4 w-4" />
              <span>Write First Article</span>
            </button>
          }
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Article?"
        message={`Permanently delete "${deleteTarget?.title}"?`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
        busy={deleting}
      />
    </div>
  );
}
