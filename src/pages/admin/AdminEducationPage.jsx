import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit2, GraduationCap, Plus, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Query } from 'appwrite';
import { portfolioService } from '@/services/appwrite/portfolioService';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { educationSchema } from '@/utils/validation';
import { getSafeErrorMessage, parseListInput } from '@/utils/security';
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
  const [editorMode, setEditorMode] = useState(false);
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
    setEditorMode(true);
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
    setEditorMode(true);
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

  if (editorMode) {
    return (
      <div className="pb-10">
        <AdminEditorHeader
          title={editing ? `Edit: ${editing.degree}` : 'Add Education Record'}
          subtitle="Manage university degree, study period, coursework, and academic achievements."
          backLabel="Education"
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
          <AdminCard title="Program & Institution">
            <div className="grid gap-5 sm:grid-cols-2">
              <AdminField label="Degree / Program" htmlFor="ed-deg" required error={form.formState.errors.degree?.message}>
                <input id="ed-deg" className={adminInputClass} {...form.register('degree')} />
              </AdminField>
              <AdminField label="University / Institution" htmlFor="ed-inst" required error={form.formState.errors.institution?.message}>
                <input id="ed-inst" className={adminInputClass} {...form.register('institution')} />
              </AdminField>
              <AdminField label="Study Period" htmlFor="ed-per" required error={form.formState.errors.studyPeriod?.message}>
                <input id="ed-per" className={adminInputClass} {...form.register('studyPeriod')} placeholder="2023 — Present" />
              </AdminField>
              <AdminField label="Display Order" htmlFor="ed-ord">
                <input id="ed-ord" type="number" className={adminInputClass} {...form.register('displayOrder')} />
              </AdminField>
            </div>

            <div className="mt-5 space-y-4">
              <AdminField label="Description" htmlFor="ed-desc">
                <textarea id="ed-desc" rows={3} className={adminInputClass} {...form.register('description')} />
              </AdminField>
              <AdminToggle
                id="ed-pub"
                label="Published on Portfolio"
                description="Show this degree in the public Education section."
                checked={form.watch('isPublished')}
                onChange={(v) => form.setValue('isPublished', v)}
              />
            </div>
          </AdminCard>

          <AdminCard title="Coursework & Academic Highlights">
            <div className="space-y-5">
              <AdminField label="Relevant Subjects (comma-separated)" htmlFor="ed-subj">
                <input id="ed-subj" className={adminInputClass} {...form.register('relevantSubjectsText')} placeholder="Data Structures, Software Architecture, Distributed Systems" />
              </AdminField>
              <AdminField label="Academic Achievements (one per line)" htmlFor="ed-ach">
                <textarea id="ed-ach" rows={4} className={adminInputClass} {...form.register('achievementsText')} />
              </AdminField>
            </div>
          </AdminCard>
        </form>
      </div>
    );
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Content Management"
        title="Education"
        description="Manage degrees, universities, study periods, relevant subjects, and academic highlights."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff5c00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e65300]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Education</span>
          </button>
        }
      />

      {loading ? (
        <AdminLoadingState label="Loading education records..." />
      ) : items.length > 0 ? (
        <div className="space-y-3.5">
          {items.map((edu) => (
            <div
              key={edu.$id}
              className="group flex flex-col justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#111117] p-5 transition-colors hover:border-white/20 sm:flex-row sm:items-center"
            >
              <button type="button" onClick={() => openEdit(edu)} className="min-w-0 flex-1 text-left">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-white transition-colors group-hover:text-[#ff8a47]">
                    {edu.degree}
                  </h2>
                  <AdminBadge variant={edu.isPublished ? 'green' : 'amber'}>
                    {edu.isPublished ? 'Published' : 'Hidden'}
                  </AdminBadge>
                </div>
                <p className="mt-1 text-xs text-zinc-400">
                  {edu.institution} · {edu.studyPeriod}
                </p>
                {edu.description && (
                  <p className="mt-2 line-clamp-2 text-xs text-zinc-500">{edu.description}</p>
                )}
              </button>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(edu)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#181822] px-3 py-2 text-xs font-medium text-white hover:border-[#ff5c00]"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(edu)}
                  aria-label={`Delete ${edu.degree}`}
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
          icon={GraduationCap}
          title="No education records yet"
          description="Add your university degree, coursework, and academic achievements."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff5c00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e65300]"
            >
              <Plus className="h-4 w-4" />
              <span>Add Education</span>
            </button>
          }
        />
      )}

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
