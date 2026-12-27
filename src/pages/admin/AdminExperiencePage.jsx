import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Query } from 'appwrite';
import { portfolioService } from '@/services/appwrite/portfolioService';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { experienceSchema } from '@/utils/validation';
import { getSafeErrorMessage, parseListInput } from '@/utils/security';
import { TechBadge } from '@/assets/icons/TechIcons';
import { buildSkillLookupMap, dedupeTechnologies, getSkillMeta } from '@/utils/skillLookup';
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
import { SkillTechPicker } from '@/components/admin/SkillTechPicker';

const EMPTY = {
  organization: '',
  jobTitle: '',
  employmentType: 'Internship',
  location: '',
  startDate: '',
  endDate: '',
  isCurrent: false,
  responsibilitiesText: '',
  technologiesText: '',
  displayOrder: 0,
  isPublished: true,
};

export default function AdminExperiencePage() {
  const { refresh } = usePortfolio();
  const [items, setItems] = useState([]);
  const [skills, setSkills] = useState([]);
  const [skillCategories, setSkillCategories] = useState([]);
  const [selectedTechnologies, setSelectedTechnologies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const form = useForm({ resolver: zodResolver(experienceSchema), defaultValues: EMPTY });

  const load = async () => {
    setLoading(true);
    try {
      const [expRes, skillsRes, catsRes] = await Promise.all([
        portfolioService.listAdminCollection('experience', [
          Query.orderAsc('displayOrder'),
          Query.limit(50),
        ]),
        portfolioService
          .listAdminCollection('skills', [Query.orderAsc('displayOrder'), Query.limit(150)])
          .catch(() => ({ documents: [] })),
        portfolioService
          .listAdminCollection('skillCategories', [Query.orderAsc('displayOrder'), Query.limit(100)])
          .catch(() => ({ documents: [] })),
      ]);
      setItems(expRes.documents);
      setSkills(skillsRes.documents);
      setSkillCategories(catsRes.documents);
    } catch (err) {
      toast.error(getSafeErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const skillMap = useMemo(() => buildSkillLookupMap(skills), [skills]);

  const openCreate = () => {
    setEditing(null);
    setSelectedTechnologies([]);
    form.reset({ ...EMPTY, displayOrder: items.length + 1 });
    setModalOpen(true);
  };

  const openEdit = (doc) => {
    const initialTechs = dedupeTechnologies(doc.technologies || []);
    setEditing(doc);
    setSelectedTechnologies(initialTechs);
    form.reset({
      organization: doc.organization || '',
      jobTitle: doc.jobTitle || '',
      employmentType: doc.employmentType || '',
      location: doc.location || '',
      startDate: doc.startDate || '',
      endDate: doc.endDate || '',
      isCurrent: Boolean(doc.isCurrent),
      responsibilitiesText: (doc.responsibilities || []).join('\n'),
      technologiesText: initialTechs.join(', '),
      displayOrder: doc.displayOrder ?? 0,
      isPublished: Boolean(doc.isPublished),
    });
    setModalOpen(true);
  };

  const handleTechnologiesChange = (nextList) => {
    const cleaned = dedupeTechnologies(nextList);
    setSelectedTechnologies(cleaned);
    form.setValue('technologiesText', cleaned.join(', '), { shouldDirty: true });
  };

  const onSubmit = async (values) => {
    const payload = {
      organization: values.organization,
      jobTitle: values.jobTitle,
      employmentType: values.employmentType,
      location: values.location,
      startDate: values.startDate,
      endDate: values.isCurrent ? '' : values.endDate,
      isCurrent: values.isCurrent,
      responsibilities: parseListInput(values.responsibilitiesText, '\n'),
      technologies: dedupeTechnologies(selectedTechnologies),
      displayOrder: values.displayOrder,
      isPublished: values.isPublished,
    };

    try {
      if (editing) {
        await portfolioService.updateAdminDocument('experience', editing.$id, payload);
        toast.success('Experience updated');
      } else {
        await portfolioService.createAdminDocument('experience', payload);
        toast.success('Experience added');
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
      await portfolioService.deleteAdminDocument('experience', deleteTarget.$id);
      toast.success('Experience deleted');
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
        title="Professional Experience"
        description="Manage internships, software engineering positions, and collaborative project roles."
        actions={
          <button type="button" onClick={openCreate} className="btn-orange-pill inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold">
            <Plus className="h-4 w-4" />
            Add Experience
          </button>
        }
      />

      {loading ? (
        <AdminLoadingState label="Loading experience entries..." />
      ) : items.length > 0 ? (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.$id} className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#101015] p-4 sm:flex-row sm:items-center sm:p-5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-white">{item.jobTitle}</h2>
                  {item.isCurrent && <AdminBadge variant="orange">Current</AdminBadge>}
                  <AdminBadge variant={item.isPublished ? 'green' : 'default'}>
                    {item.isPublished ? 'Published' : 'Hidden'}
                  </AdminBadge>
                </div>
                <p className="mt-1 text-xs text-zinc-400">
                  {item.organization} · {item.employmentType} · {item.location}
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-500">
                  {item.startDate} — {item.isCurrent ? 'Present' : item.endDate}
                </p>
                {item.technologies?.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {dedupeTechnologies(item.technologies).map((tech) => {
                      const meta = getSkillMeta(skillMap, tech);
                      return (
                        <TechBadge
                          key={tech}
                          name={tech}
                          iconKey={meta?.iconKey}
                          iconUrl={meta?.iconUrl}
                          categorySlug={meta?.categorySlug}
                        />
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button type="button" onClick={() => openEdit(item)} className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-[#17171f] px-3 py-2 text-xs text-zinc-200 hover:border-[#ff5c00]">
                  <Edit2 className="h-3.5 w-3.5" /> Edit
                </button>
                <button type="button" onClick={() => setDeleteTarget(item)} className="inline-flex items-center gap-1 rounded-xl border border-red-500/25 bg-red-950/30 px-3 py-2 text-xs text-red-300">
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <AdminModal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Experience' : 'Add Experience'}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label="Job Title" htmlFor="ex-title" required error={form.formState.errors.jobTitle?.message}>
              <input id="ex-title" className={adminInputClass} {...form.register('jobTitle')} />
            </AdminField>
            <AdminField label="Organization" htmlFor="ex-org" required error={form.formState.errors.organization?.message}>
              <input id="ex-org" className={adminInputClass} {...form.register('organization')} />
            </AdminField>
            <AdminField label="Employment Type" htmlFor="ex-type">
              <input id="ex-type" className={adminInputClass} {...form.register('employmentType')} placeholder="Internship / Full-Time / Part-Time" />
            </AdminField>
            <AdminField label="Location" htmlFor="ex-loc">
              <input id="ex-loc" className={adminInputClass} {...form.register('location')} placeholder="Colombo / Remote" />
            </AdminField>
            <AdminField label="Start Date (YYYY-MM)" htmlFor="ex-start" required error={form.formState.errors.startDate?.message}>
              <input id="ex-start" className={adminInputClass} {...form.register('startDate')} placeholder="2025-01" />
            </AdminField>
            <AdminField label="End Date (YYYY-MM)" htmlFor="ex-end">
              <input id="ex-end" disabled={form.watch('isCurrent')} className={adminInputClass} {...form.register('endDate')} placeholder="2025-12" />
            </AdminField>
            <AdminField label="Display Order" htmlFor="ex-ord">
              <input id="ex-ord" type="number" className={adminInputClass} {...form.register('displayOrder')} />
            </AdminField>
          </div>

          <AdminToggle id="ex-curr" label="Currently Working Here" checked={form.watch('isCurrent')} onChange={(v) => form.setValue('isCurrent', v)} />

          <AdminField label="Responsibilities (one per line)" htmlFor="ex-resp">
            <textarea id="ex-resp" rows={4} className={adminInputClass} {...form.register('responsibilitiesText')} />
          </AdminField>

          <SkillTechPicker
            id="ex-tech"
            label="Technologies Used"
            skills={skills}
            categories={skillCategories}
            value={selectedTechnologies}
            onChange={handleTechnologiesChange}
            hint="Pick technologies from your Skills library or add custom tools."
          />

          <AdminToggle id="ex-pub" label="Published" checked={form.watch('isPublished')} onChange={(v) => form.setValue('isPublished', v)} />

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-white/10 px-4 py-2 text-xs text-zinc-300">Cancel</button>
            <button type="submit" disabled={form.formState.isSubmitting} className="btn-orange-pill rounded-xl px-5 py-2 text-xs font-semibold">
              {form.formState.isSubmitting ? 'Saving...' : 'Save Entry'}
            </button>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Experience Entry?"
        message={`Permanently delete "${deleteTarget?.jobTitle} at ${deleteTarget?.organization}"?`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
        busy={deleting}
      />
    </div>
  );
}

