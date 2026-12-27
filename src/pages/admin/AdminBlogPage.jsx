import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit2, Plus, Trash2 } from 'lucide-react';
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
  AdminField,
  AdminLoadingState,
  AdminModal,
  AdminPageHeader,
  AdminToggle,
  ConfirmDialog,
  adminInputClass,
} from '@/components/admin/AdminUI';
import { FileUploadField } from '@/components/admin/FileUploadField';

const EMPTY_POST = {
  title: '',
  slug: '',
  excerpt: '',
  content: '<h2>Heading</h2>\n<p>Write your technical article using clean HTML markup.</p>',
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
  const [modalOpen, setModalOpen] = useState(false);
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
    setModalOpen(true);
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
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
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
      isPublished: values.isPublished,
      seoTitle: values.seoTitle,
      seoDescription: values.seoDescription,
    };

    try {
      if (editing) {
        await portfolioService.updateAdminDocument('blogPosts', editing.$id, payload);
        toast.success('Article updated');
      } else {
        await portfolioService.createAdminDocument('blogPosts', payload);
        toast.success('Article created');
      }
      setModalOpen(false);
      await load();
      await refresh();
    } catch (err) {
      toast.error(getSafeErrorMessage(err));
    }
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

  return (
    <div>
      <AdminPageHeader
        title="Blog & Technical Articles"
        description="Write, publish, unpublish, and categorize technical articles with full SEO metadata."
        actions={
          <button type="button" onClick={openCreate} className="btn-orange-pill inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold">
            <Plus className="h-4 w-4" /> New Article
          </button>
        }
      />

      {/* Quick Category Bar */}
      <form onSubmit={handleAddCategory} className="mb-6 flex flex-wrap items-center gap-2.5 rounded-2xl border border-white/[0.08] bg-[#101015] p-4">
        <span className="text-xs font-semibold text-zinc-400">Categories:</span>
        {categories.map((c) => (
          <AdminBadge key={c.$id} variant="default">{c.name}</AdminBadge>
        ))}
        <div className="flex w-full items-center gap-2 sm:ml-auto sm:w-auto">
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="New category name"
            className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#15151c] px-3 py-1.5 text-xs text-white focus:border-[#ff5c00] focus:outline-none sm:w-48"
          />
          <button type="submit" className="shrink-0 rounded-lg bg-[#ff5c00]/20 px-3 py-1.5 text-xs font-semibold text-[#ff8a47] hover:bg-[#ff5c00] hover:text-white">
            Add
          </button>
        </div>
      </form>

      {loading ? (
        <AdminLoadingState label="Loading blog articles..." />
      ) : posts.length > 0 ? (
        <div className="space-y-3">
          {posts.map((post) => (
            <div key={post.$id} className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#101015] p-4 sm:flex-row sm:items-center sm:p-5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-white">{post.title}</h2>
                  <AdminBadge variant={post.isPublished ? 'green' : 'default'}>
                    {post.isPublished ? 'Published' : 'Draft'}
                  </AdminBadge>
                </div>
                <p className="mt-1 line-clamp-1 text-xs text-zinc-400">{post.excerpt}</p>
                <p className="mt-1 truncate text-[11px] text-zinc-500">
                  /blog/{post.slug} · {post.publishedAt} · {post.readingTimeMinutes || 3} min read
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button type="button" onClick={() => openEdit(post)} className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#17171f] px-3 py-2 text-xs text-zinc-200 hover:border-[#ff5c00]">
                  <Edit2 className="h-3.5 w-3.5" /> Edit
                </button>
                <button type="button" onClick={() => setDeleteTarget(post)} className="inline-flex items-center gap-1 rounded-xl border border-red-500/25 bg-red-950/30 px-3 py-2 text-xs text-red-300">
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <AdminModal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Article' : 'New Article'} maxWidth="max-w-3xl">
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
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
              <input id="b-slug" className={adminInputClass} {...form.register('slug')} />
            </AdminField>
            <AdminField label="Category" htmlFor="b-cat">
              <select id="b-cat" className={adminInputClass} {...form.register('categorySlug')}>
                <option value="" className="bg-[#111116]">Uncategorized</option>
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug} className="bg-[#111116]">{c.name}</option>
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

          <AdminField label="Excerpt / Summary" htmlFor="b-exc" required error={form.formState.errors.excerpt?.message}>
            <textarea id="b-exc" rows={2} className={adminInputClass} {...form.register('excerpt')} />
          </AdminField>

          <AdminField
            label="Rich Article Content (HTML — sanitized automatically via DOMPurify)"
            htmlFor="b-content"
            required
            error={form.formState.errors.content?.message}
            hint="Supports h2, h3, p, ul, ol, li, blockquote, pre, code, strong, em, and safe https:// links."
          >
            <textarea
              id="b-content"
              rows={9}
              className={`${adminInputClass} font-mono text-xs`}
              {...form.register('content', {
                onBlur: (e) => form.setValue('readingTimeMinutes', estimateReadingTime(e.target.value)),
              })}
            />
          </AdminField>

          <FileUploadField
            label="Featured Image"
            bucketId={APPWRITE_CONFIG.buckets.blogImages}
            fileId={featuredImageFileId}
            onUploaded={(fid) => setFeaturedImageFileId(fid)}
            onRemove={() => setFeaturedImageFileId('')}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label="SEO Title Override" htmlFor="b-seot">
              <input id="b-seot" className={adminInputClass} {...form.register('seoTitle')} />
            </AdminField>
            <AdminField label="SEO Meta Description" htmlFor="b-seod">
              <input id="b-seod" className={adminInputClass} {...form.register('seoDescription')} />
            </AdminField>
          </div>

          <AdminToggle id="b-pub" label="Publish Article" description="Make visible on /blog immediately." checked={form.watch('isPublished')} onChange={(v) => form.setValue('isPublished', v)} />

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-white/10 px-4 py-2 text-xs text-zinc-300">Cancel</button>
            <button type="submit" disabled={form.formState.isSubmitting} className="btn-orange-pill rounded-xl px-5 py-2 text-xs font-semibold">Save Article</button>
          </div>
        </form>
      </AdminModal>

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

