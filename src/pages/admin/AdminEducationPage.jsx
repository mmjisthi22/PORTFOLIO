import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Query } from 'appwrite';
import { portfolioService } from '@/services/appwrite/portfolioService';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { educationSchema } from '@/utils/validation';
import { getSafeErrorMessage, parseListInput } from '@/utils/security';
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

const EMPTY = {
  institution: '',
  degree: '',
  studyPeriod: '',
  relevantSubjectsText: '',
  achievementsText: '',
  description: '',
  displayOrder: 0,
  isPublished: true,
};

export default function AdminEducationPage() {
  const { refresh } = usePortfolio();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const form = useForm({ resolver: zodResolver(educationSchema), defaultValues: EMPTY });

  const load = async () => {
    setLoading(true);
    try {
      const { documents } = await portfolioService.listAdminCollection('education', [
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
    form.reset({ ...EMPTY, displayOrder: items.length + 1 });
    setModalOpen(true);
  };

  const openEdit = (doc) => {
    setEditing(doc);
    form.reset({
      institution: doc.institution || '',
      degree: doc.degree || '',
      studyPeriod: doc.studyPeriod || '',
      relevantSubjectsText: (doc.relevantSubjects || []).join(', '),
      achievementsText: (doc.achievements || []).join('\n'),
      description: doc.description || '',
      displayOrder: doc.displayOrder ?? 0,
      isPublished: Boolean(doc.isPublished),
    });
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    const payload = {
      institution: values.institution,
      degree: values.degree,
      studyPeriod: values.studyPeriod,
      relevantSubjects: parseListInput(values.relevantSubjectsText, ','),
      achievements: parseListInput(values.achievementsText, '\n'),
      description: values.description,
      displayOrder: values.displayOrder,
      isPublished: values.isPublished,
    };

    try {
      if (editing) {
        await portfolioService.updateAdminDocument('education', editing.$id, payload);
        toast.success('Education record updated');
      } else {
        await portfolioService.createAdminDocument('education', payload);
        toast.success('Education record added');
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
      await portfolioService.deleteAdminDocument('education', deleteTarget.$id);
      toast.success('Education record deleted');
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
        title="Education Records"
        description="Manage degrees, universities, study periods, relevant subjects, and academic highlights."
        actions={
          <button type="button" onClick={openCreate} className="btn-orange-pill inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold">
            <Plus className="h-4 w-4" /> Add Education
          </button>
        }
      />

      {loading ? (
        <AdminLoadingState label="Loading education records..." />
      ) : items.length > 0 ? (
        <div className="space-y-3">
          {items.map((edu) => (
            <div key={edu.$id} className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#101015] p-4 sm:flex-row sm:items-center sm:p-5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-white">{edu.degree}</h2>
                  <AdminBadge variant={edu.isPublished ? 'green' : 'default'}>
                    {edu.isPublished ? 'Published' : 'Hidden'}
                  </AdminBadge>
                </div>
                <p className="mt-1 text-xs text-zinc-400">
                  {edu.institution} · {edu.studyPeriod}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button type="button" onClick={() => openEdit(edu)} className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#17171f] px-3 py-2 text-xs text-zinc-200 hover:border-[#ff5c00]">
                  <Edit2 className="h-3.5 w-3.5" /> Edit
                </button>
                <button type="button" onClick={() => setDeleteTarget(edu)} className="inline-flex items-center gap-1 rounded-xl border border-red-500/25 bg-red-950/30 px-3 py-2 text-xs text-red-300">
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <AdminModal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Education' : 'Add Education'}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <AdminField label="Degree / Program" htmlFor="ed-deg" required error={form.formState.errors.degree?.message}>
            <input id="ed-deg" className={adminInputClass} {...form.register('degree')} />
          </AdminField>
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label="University / Institution" htmlFor="ed-inst" required error={form.formState.errors.institution?.message}>
              <input id="ed-inst" className={adminInputClass} {...form.register('institution')} />
            </AdminField>
            <AdminField label="Study Period" htmlFor="ed-per" required error={form.formState.errors.studyPeriod?.message}>
              <input id="ed-per" className={adminInputClass} {...form.register('studyPeriod')} placeholder="2023 — Present" />
            </AdminField>
          </div>
          <AdminField label="Description" htmlFor="ed-desc">
            <textarea id="ed-desc" rows={3} className={adminInputClass} {...form.register('description')} />
          </AdminField>
          <AdminField label="Relevant Subjects (comma-separated)" htmlFor="ed-subj">
            <input id="ed-subj" className={adminInputClass} {...form.register('relevantSubjectsText')} />
          </AdminField>
          <AdminField label="Academic Achievements (one per line)" htmlFor="ed-ach">
            <textarea id="ed-ach" rows={3} className={adminInputClass} {...form.register('achievementsText')} />
          </AdminField>
          <AdminField label="Display Order" htmlFor="ed-ord">
            <input id="ed-ord" type="number" className={adminInputClass} {...form.register('displayOrder')} />
          </AdminField>
          <AdminToggle id="ed-pub" label="Published" checked={form.watch('isPublished')} onChange={(v) => form.setValue('isPublished', v)} />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-white/10 px-4 py-2 text-xs text-zinc-300">Cancel</button>
            <button type="submit" disabled={form.formState.isSubmitting} className="btn-orange-pill rounded-xl px-5 py-2 text-xs font-semibold">Save</button>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Education Record?"
        message={`Permanently delete "${deleteTarget?.degree} — ${deleteTarget?.institution}"?`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
        busy={deleting}
      />
    </div>
  );
}

