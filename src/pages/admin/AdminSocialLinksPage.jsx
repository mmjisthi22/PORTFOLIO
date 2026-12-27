import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Query } from 'appwrite';
import { portfolioService } from '@/services/appwrite/portfolioService';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { socialLinkSchema } from '@/utils/validation';
import { getSafeErrorMessage } from '@/utils/security';
import { SocialIcon } from '@/components/common/SocialIcon';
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

const ICON_OPTIONS = [
  'github',
  'linkedin',
  'mail',
  'twitter',
  'youtube',
  'instagram',
  'facebook',
  'dribbble',
  'medium',
  'dev',
  'codepen',
  'stackoverflow',
  'hackerrank',
  'leetcode',
  'discord',
  'whatsapp',
  'telegram',
  'phone',
  'website',
  'link',
];

export default function AdminSocialLinksPage() {
  const { refresh } = usePortfolio();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const form = useForm({
    resolver: zodResolver(socialLinkSchema),
    defaultValues: { platform: '', label: '', url: '', iconKey: 'github', displayOrder: 0, isVisible: true },
  });

  const load = async () => {
    setLoading(true);
    try {
      const { documents } = await portfolioService.listAdminCollection('socialLinks', [
        Query.orderAsc('displayOrder'),
        Query.limit(30),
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
    form.reset({ platform: '', label: '', url: '', iconKey: 'github', displayOrder: items.length + 1, isVisible: true });
    setModalOpen(true);
  };

  const openEdit = (doc) => {
    setEditing(doc);
    form.reset({
      platform: doc.platform || '',
      label: doc.label || '',
      url: doc.url || '',
      iconKey: doc.iconKey || 'link',
      displayOrder: doc.displayOrder ?? 0,
      isVisible: Boolean(doc.isVisible),
    });
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      if (editing) {
        await portfolioService.updateAdminDocument('socialLinks', editing.$id, values);
        toast.success('Social link updated');
      } else {
        await portfolioService.createAdminDocument('socialLinks', values);
        toast.success('Social link added');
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
      await portfolioService.deleteAdminDocument('socialLinks', deleteTarget.$id);
      toast.success('Social link deleted');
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
        title="Social Links"
        description="Manage GitHub, LinkedIn, Email, and networking profile links displayed across the portfolio."
        actions={
          <button type="button" onClick={openCreate} className="btn-orange-pill inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold">
            <Plus className="h-4 w-4" /> Add Social Link
          </button>
        }
      />

      {loading ? (
        <AdminLoadingState label="Loading social links..." />
      ) : items.length > 0 ? (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.$id} className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#101015] p-4 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-center gap-3.5 overflow-hidden">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ff5c00]/15 text-[#ff5c00]">
                  <SocialIcon iconKey={item.iconKey} platform={item.platform} className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-bold text-white">{item.label || item.platform}</p>
                    <AdminBadge variant={item.isVisible ? 'green' : 'default'}>
                      {item.isVisible ? 'Visible' : 'Hidden'}
                    </AdminBadge>
                  </div>
                  <p className="truncate text-xs text-zinc-400">{item.url}</p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button type="button" onClick={() => openEdit(item)} className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#17171f] px-3 py-1.5 text-xs text-zinc-200 hover:border-[#ff5c00]">
                  <Edit2 className="h-3.5 w-3.5" /> Edit
                </button>
                <button type="button" onClick={() => setDeleteTarget(item)} className="inline-flex items-center gap-1 rounded-xl border border-red-500/25 bg-red-950/30 px-3 py-1.5 text-xs text-red-300">
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <AdminModal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Social Link' : 'Add Social Link'}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label="Platform" htmlFor="s-plat" required error={form.formState.errors.platform?.message}>
              <input id="s-plat" className={adminInputClass} {...form.register('platform')} placeholder="GitHub" />
            </AdminField>
            <AdminField label="Display Label" htmlFor="s-lbl" required error={form.formState.errors.label?.message}>
              <input id="s-lbl" className={adminInputClass} {...form.register('label')} placeholder="GitHub" />
            </AdminField>
          </div>
          <AdminField label="Profile URL (https:// or mailto:)" htmlFor="s-url" required error={form.formState.errors.url?.message}>
            <input id="s-url" className={adminInputClass} {...form.register('url')} placeholder="https://github.com/username" />
          </AdminField>
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label="Icon" htmlFor="s-ico">
              <select id="s-ico" className={adminInputClass} {...form.register('iconKey')}>
                {ICON_OPTIONS.map((opt) => (
                  <option key={opt} value={opt} className="bg-[#111116]">{opt}</option>
                ))}
              </select>
            </AdminField>
            <AdminField label="Display Order" htmlFor="s-ord">
              <input id="s-ord" type="number" className={adminInputClass} {...form.register('displayOrder')} />
            </AdminField>
          </div>
          <AdminToggle id="s-vis" label="Visible on Public Site" checked={form.watch('isVisible')} onChange={(v) => form.setValue('isVisible', v)} />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-white/10 px-4 py-2 text-xs text-zinc-300">Cancel</button>
            <button type="submit" disabled={form.formState.isSubmitting} className="btn-orange-pill rounded-xl px-5 py-2 text-xs font-semibold">Save</button>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Social Link?"
        message={`Remove "${deleteTarget?.label || deleteTarget?.platform}"?`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
        busy={deleting}
      />
    </div>
  );
}

