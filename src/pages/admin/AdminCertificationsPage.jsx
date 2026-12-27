import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit2, ExternalLink, Plus, Trash2 } from 'lucide-react';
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
  AdminField,
  AdminLoadingState,
  AdminModal,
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
  const [modalOpen, setModalOpen] = useState(false);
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
    setModalOpen(true);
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
    setModalOpen(true);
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
      setModalOpen(false);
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

  return (
    <div>
      <AdminPageHeader
        title="Certifications & Achievements"
        description="Manage professional certifications, technical courses, awards, competitions, and verification URLs."
        actions={
          <button type="button" onClick={openCreate} className="btn-orange-pill inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold">
            <Plus className="h-4 w-4" /> Add Record
          </button>
        }
      />

      {loading ? (
        <AdminLoadingState label="Loading certifications..." />
      ) : items.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((cert) => {
            const verifyUrl = sanitizeUrl(cert.verificationUrl, { allowRelative: false });
            return (
              <div key={cert.$id} className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#101015] p-4 sm:p-5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <AdminBadge variant="orange">{cert.category}</AdminBadge>
                    <AdminBadge variant={cert.isPublished ? 'green' : 'default'}>
                      {cert.isPublished ? 'Published' : 'Hidden'}
                    </AdminBadge>
                  </div>
                  <h2 className="mt-2.5 text-base font-bold text-white">{cert.title}</h2>
                  <p className="mt-1 text-xs text-zinc-400">
                    {cert.issuer} {cert.issueDate ? `· ${cert.issueDate}` : ''}
                  </p>
                  {verifyUrl && (
                    <a href={verifyUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs text-[#ff8a47] hover:underline">
                      Verification Link <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                <div className="flex justify-end gap-2 border-t border-white/[0.06] pt-3">
                  <button type="button" onClick={() => openEdit(cert)} className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#17171f] px-3 py-1.5 text-xs text-zinc-200 hover:border-[#ff5c00]">
                    <Edit2 className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button type="button" onClick={() => setDeleteTarget(cert)} className="inline-flex items-center gap-1 rounded-xl border border-red-500/25 bg-red-950/30 px-3 py-1.5 text-xs text-red-300">
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      <AdminModal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Certification' : 'Add Certification'}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <AdminField label="Title" htmlFor="c-title" required error={form.formState.errors.title?.message}>
            <input id="c-title" className={adminInputClass} {...form.register('title')} />
          </AdminField>
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label="Issuer / Organization" htmlFor="c-iss" required error={form.formState.errors.issuer?.message}>
              <input id="c-iss" className={adminInputClass} {...form.register('issuer')} />
            </AdminField>
            <AdminField label="Category" htmlFor="c-cat">
              <select id="c-cat" className={adminInputClass} {...form.register('category')}>
                {['Certification', 'Course', 'Award', 'Competition', 'Achievement'].map((opt) => (
                  <option key={opt} value={opt} className="bg-[#111116]">{opt}</option>
                ))}
              </select>
            </AdminField>
            <AdminField label="Issue Date (YYYY-MM)" htmlFor="c-date">
              <input id="c-date" className={adminInputClass} {...form.register('issueDate')} placeholder="2025-11" />
            </AdminField>
            <AdminField label="Credential ID" htmlFor="c-id">
              <input id="c-id" className={adminInputClass} {...form.register('credentialId')} />
            </AdminField>
          </div>
          <AdminField label="External Verification URL" htmlFor="c-url" error={form.formState.errors.verificationUrl?.message}>
            <input id="c-url" className={adminInputClass} {...form.register('verificationUrl')} placeholder="https://..." />
          </AdminField>
          <AdminField label="Description" htmlFor="c-desc">
            <textarea id="c-desc" rows={3} className={adminInputClass} {...form.register('description')} />
          </AdminField>
          <FileUploadField
            label="Certificate Image"
            bucketId={APPWRITE_CONFIG.buckets.certificationImages}
            fileId={imageFileId}
            accept="image/*,application/pdf"
            onUploaded={(fid) => setImageFileId(fid)}
            onRemove={() => setImageFileId('')}
          />
          <AdminField label="Display Order" htmlFor="c-ord">
            <input id="c-ord" type="number" className={adminInputClass} {...form.register('displayOrder')} />
          </AdminField>
          <AdminToggle id="c-pub" label="Published" checked={form.watch('isPublished')} onChange={(v) => form.setValue('isPublished', v)} />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-white/10 px-4 py-2 text-xs text-zinc-300">Cancel</button>
            <button type="submit" disabled={form.formState.isSubmitting} className="btn-orange-pill rounded-xl px-5 py-2 text-xs font-semibold">Save</button>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Record?"
        message={`Permanently delete "${deleteTarget?.title}"?`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
        busy={deleting}
      />
    </div>
  );
}

