import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit2, Plus, Save, Share2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Query } from 'appwrite';
import { portfolioService } from '@/services/appwrite/portfolioService';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { socialLinkSchema } from '@/utils/validation';
import { getSafeErrorMessage } from '@/utils/security';
import { SocialIcon } from '@/components/common/SocialIcon';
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
  const [editorMode, setEditorMode] = useState(false);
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
    setEditorMode(true);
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
    setEditorMode(true);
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

  if (editorMode) {
    return (
      <div className="pb-10">
        <AdminEditorHeader
          title={editing ? `Edit: ${editing.label || editing.platform}` : 'Add Social Link'}
          subtitle="Configure public profile links displayed in the Hero, Contact section, and Footer."
          backLabel="Social Links"
          onBack={() => setEditorMode(false)}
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
                <span>{form.formState.isSubmitting ? 'Saving...' : 'Save Link'}</span>
              </button>
            </>
          }
        />

        <form onSubmit={form.handleSubmit(onSubmit)}>
          <AdminCard title="Profile Link Configuration">
            <div className="grid gap-5 sm:grid-cols-2">
              <AdminField label="Platform" htmlFor="s-plat" required error={form.formState.errors.platform?.message}>
                <input id="s-plat" className={adminInputClass} {...form.register('platform')} placeholder="GitHub" />
              </AdminField>
              <AdminField label="Display Label" htmlFor="s-lbl" required error={form.formState.errors.label?.message}>
                <input id="s-lbl" className={adminInputClass} {...form.register('label')} placeholder="GitHub" />
              </AdminField>
              <AdminField label="Icon" htmlFor="s-ico">
                <select id="s-ico" className={adminInputClass} {...form.register('iconKey')}>
                  {ICON_OPTIONS.map((opt) => (
                    <option key={opt} value={opt} className="bg-[#14141c]">{opt}</option>
                  ))}
                </select>
              </AdminField>
              <AdminField label="Display Order" htmlFor="s-ord">
                <input id="s-ord" type="number" className={adminInputClass} {...form.register('displayOrder')} />
              </AdminField>
            </div>

            <div className="mt-5 space-y-4">
              <AdminField label="Profile URL (https:// or mailto:)" htmlFor="s-url" required error={form.formState.errors.url?.message}>
                <input id="s-url" className={adminInputClass} {...form.register('url')} placeholder="https://github.com/username" />
              </AdminField>

              <AdminToggle
                id="s-vis"
                label="Visible on Public Site"
                description="Display this link across the Hero, Contact card, and Footer."
                checked={form.watch('isVisible')}
                onChange={(v) => form.setValue('isVisible', v)}
              />
            </div>
          </AdminCard>
        </form>
      </div>
    );
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Contact & Identity"
        title="Social Links"
        description="Manage GitHub, LinkedIn, Email, and networking profile links displayed across the portfolio."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff5c00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e65300]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Social Link</span>
          </button>
        }
      />

      {loading ? (
        <AdminLoadingState label="Loading social links..." />
      ) : items.length > 0 ? (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.$id}
              className="group flex flex-col justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#111117] p-4 transition-colors hover:border-white/20 sm:flex-row sm:items-center"
            >
              <button
                type="button"
                onClick={() => openEdit(item)}
                className="flex min-w-0 flex-1 items-center gap-3.5 overflow-hidden text-left"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ff5c00]/15 text-[#ff5c00]">
                  <SocialIcon iconKey={item.iconKey} platform={item.platform} className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-white transition-colors group-hover:text-[#ff8a47]">
                      {item.label || item.platform}
                    </p>
                    <AdminBadge variant={item.isVisible ? 'green' : 'amber'}>
                      {item.isVisible ? 'Visible' : 'Hidden'}
                    </AdminBadge>
                  </div>
                  <p className="truncate text-xs text-zinc-400">{item.url}</p>
                </div>
              </button>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#181822] px-3 py-2 text-xs font-medium text-white hover:border-[#ff5c00]"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(item)}
                  aria-label={`Delete ${item.label || item.platform}`}
                  className="inline-flex items-center rounded-lg border border-red-500/25 bg-red-950/30 p-2 text-red-300 hover:bg-red-950/60"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <AdminEmptyState
          icon={Share2}
          title="No social links configured"
          description="Add GitHub, LinkedIn, or other developer profiles."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff5c00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e65300]"
            >
              <Plus className="h-4 w-4" />
              <span>Add Social Link</span>
            </button>
          }
        />
      )}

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
