import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Award, Edit2, ExternalLink, Plus, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Query } from 'appwrite';
import { portfolioService } from '@/services/appwrite/portfolioService';
import { storageService } from '@/services/appwrite/storageService';
import { APPWRITE_CONFIG } from '@/services/appwrite/config';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { certificationSchema } from '@/utils/validation';
import { getSafeErrorMessage, sanitizeUrl } from '@/utils/security';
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

const EMPTY = {
  title: '',
  issuer: '',
  category: 'Certification',
  issueDate: '',
  credentialId: '',
  verificationUrl: '',
  description: '',
  displayOrder: 0,
  isPublished: true,
};

export default function AdminCertificationsPage() {
  const { refresh } = usePortfolio();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editorMode, setEditorMode] = useState(false);
  const [editing, setEditing] = useState(null);
  const [imageFileId, setImageFileId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const form = useForm({ resolver: zodResolver(certificationSchema), defaultValues: EMPTY });

  const load = async () => {
    setLoading(true);
    try {
      const { documents } = await portfolioService.listAdminCollection('certifications', [
        Query.orderAsc('displayOrder'),
        Query.limit(50),
      ]);
      setItems(documents);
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
    setImageFileId('');
    form.reset({ ...EMPTY, displayOrder: items.length + 1 });
    setEditorMode(true);
  };

  const openEdit = (doc) => {
    setEditing(doc);
    setImageFileId(doc.imageFileId || '');
    form.reset({
      title: doc.title || '',
      issuer: doc.issuer || '',
      category: doc.category || 'Certification',
      issueDate: doc.issueDate || '',
      credentialId: doc.credentialId || '',
      verificationUrl: doc.verificationUrl || '',
      description: doc.description || '',
      displayOrder: doc.displayOrder ?? 0,
      isPublished: Boolean(doc.isPublished),
    });
    setEditorMode(true);
  };

  const onSubmit = async (values) => {
    const payload = { ...values, imageFileId };
    try {
      if (editing) {
        await portfolioService.updateAdminDocument('certifications', editing.$id, payload);
        toast.success('Certification updated');
      } else {
        await portfolioService.createAdminDocument('certifications', payload);
        toast.success('Certification added');
      }
      setEditorMode(false);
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
      if (deleteTarget.imageFileId) {
        await storageService
          .deleteFile(APPWRITE_CONFIG.buckets.certificationImages, deleteTarget.imageFileId)
          .catch(() => {});
      }
      await portfolioService.deleteAdminDocument('certifications', deleteTarget.$id);
      toast.success('Record deleted');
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
          title={editing ? `Edit: ${editing.title}` : 'Add Certification or Award'}
          subtitle="Manage credential metadata, verification URL, and certificate image."
          backLabel="Certifications"
          onBack={() => setEditorMode(false)}
          badge={
            <AdminBadge variant={form.watch('isPublished') ? 'green' : 'amber'}>
              {form.watch('isPublished') ? 'Published' : 'Hidden'}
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
                onClick={form.handleSubmit(onSubmit)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff5c00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e65300] disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{form.formState.isSubmitting ? 'Saving...' : 'Save Record'}</span>
              </button>
            </>
          }
        />

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <AdminCard title="Credential Information">
            <div className="grid gap-5 sm:grid-cols-2">
              <AdminField label="Title" htmlFor="c-title" required error={form.formState.errors.title?.message}>
                <input id="c-title" className={adminInputClass} {...form.register('title')} />
              </AdminField>
              <AdminField label="Issuer / Organization" htmlFor="c-iss" required error={form.formState.errors.issuer?.message}>
                <input id="c-iss" className={adminInputClass} {...form.register('issuer')} />
              </AdminField>
              <AdminField label="Category" htmlFor="c-cat">
                <select id="c-cat" className={adminInputClass} {...form.register('category')}>
                  {['Certification', 'Course', 'Award', 'Competition', 'Achievement'].map((opt) => (
                    <option key={opt} value={opt} className="bg-[#14141c]">{opt}</option>
                  ))}
                </select>
              </AdminField>
              <AdminField label="Issue Date (YYYY-MM)" htmlFor="c-date">
                <input id="c-date" className={adminInputClass} {...form.register('issueDate')} placeholder="2025-11" />
              </AdminField>
              <AdminField label="Credential ID" htmlFor="c-id">
                <input id="c-id" className={adminInputClass} {...form.register('credentialId')} />
              </AdminField>
              <AdminField label="Display Order" htmlFor="c-ord">
                <input id="c-ord" type="number" className={adminInputClass} {...form.register('displayOrder')} />
              </AdminField>
            </div>

            <div className="mt-5 space-y-4">
              <AdminField label="External Verification URL" htmlFor="c-url" error={form.formState.errors.verificationUrl?.message}>
                <input id="c-url" className={adminInputClass} {...form.register('verificationUrl')} placeholder="https://..." />
              </AdminField>

              <AdminField label="Description" htmlFor="c-desc">
                <textarea id="c-desc" rows={4} className={adminInputClass} {...form.register('description')} />
              </AdminField>

              <AdminToggle
                id="c-pub"
                label="Published on Portfolio"
                description="Show this certification in the public Credentials section."
                checked={form.watch('isPublished')}
                onChange={(v) => form.setValue('isPublished', v)}
              />
            </div>
          </AdminCard>

          <AdminCard title="Certificate Visual / Document" subtitle="Displayed cleanly on your public Certifications card.">
            <FileUploadField
              bucketId={APPWRITE_CONFIG.buckets.certificationImages}
              fileId={imageFileId}
              previewSize="lg"
              accept="image/*,application/pdf"
              onUploaded={(fid) => setImageFileId(fid)}
              onRemove={() => setImageFileId('')}
              hint="Upload PNG, JPG, WebP, AVIF, or PDF up to 5 MB."
            />
          </AdminCard>
        </form>
      </div>
    );
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Content Management"
        title="Certifications & Achievements"
        description="Manage professional certifications, technical courses, awards, competitions, and verification URLs."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff5c00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e65300]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Certification</span>
          </button>
        }
      />

      {loading ? (
        <AdminLoadingState label="Loading certifications..." />
      ) : items.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {items.map((cert) => {
            const verifyUrl = sanitizeUrl(cert.verificationUrl, { allowRelative: false });
            const imageUrl = cert.imageFileId
              ? storageService.getFileViewUrl(APPWRITE_CONFIG.buckets.certificationImages, cert.imageFileId)
              : '';
            return (
              <article
                key={cert.$id}
                className="group flex flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#111117] transition-colors hover:border-white/20"
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => openEdit(cert)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openEdit(cert);
                    }
                  }}
                  className="relative aspect-[16/10] cursor-pointer overflow-hidden border-b border-white/[0.06] bg-[#0d0d13]"
                >
                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt={cert.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-zinc-600">
                      <Award className="h-9 w-9 opacity-45" />
                    </div>
                  )}
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    <AdminBadge variant="orange">{cert.category}</AdminBadge>
                    <AdminBadge variant={cert.isPublished ? 'green' : 'amber'}>
                      {cert.isPublished ? 'Published' : 'Hidden'}
                    </AdminBadge>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <button type="button" onClick={() => openEdit(cert)} className="text-left">
                    <h2 className="text-base font-semibold text-white transition-colors group-hover:text-[#ff8a47]">
                      {cert.title}
                    </h2>
                  </button>
                  <p className="mt-1 text-xs text-zinc-400">
                    {cert.issuer} {cert.issueDate ? `· ${cert.issueDate}` : ''}
                  </p>
                  {cert.description && (
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-500">{cert.description}</p>
                  )}
                  {verifyUrl && (
                    <a
                      href={verifyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-[#ff8a47] hover:underline"
                    >
                      <span>Verify Credential</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}

                  <div className="mt-auto flex items-center gap-2 border-t border-white/[0.06] pt-3.5">
                    <button
                      type="button"
                      onClick={() => openEdit(cert)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-[#181822] px-3 py-2 text-xs font-medium text-white hover:border-[#ff5c00]"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(cert)}
                      aria-label={`Delete ${cert.title}`}
                      className="inline-flex items-center justify-center rounded-lg border border-red-500/25 bg-red-950/30 p-2 text-red-300 hover:bg-red-950/60"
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
          icon={Award}
          title="No certifications yet"
          description="Add your certificates, courses, awards, and credential verification links."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff5c00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e65300]"
            >
              <Plus className="h-4 w-4" />
              <span>Add First Certification</span>
            </button>
          }
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Certification?"
        message={`Permanently delete "${deleteTarget?.title}"?`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
        busy={deleting}
      />
    </div>
  );
}
