import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Query } from 'appwrite';
import { portfolioService } from '@/services/appwrite/portfolioService';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { skillCategorySchema, skillSchema } from '@/utils/validation';
import { getSafeErrorMessage, slugify } from '@/utils/security';
import { TechLogo } from '@/assets/icons/TechIcons';
import { AVAILABLE_TECH_ICON_KEYS } from '@/assets/icons/techIconResolver';
import { aggregateProjectTechnologies, normalizeTechName } from '@/utils/skillLookup';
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

export default function AdminSkillsPage() {
  const { refresh } = usePortfolio();
  const [tab, setTab] = useState('skills'); // 'skills' | 'categories'
  const [categories, setCategories] = useState([]);
  const [skills, setSkills] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const [skillModal, setSkillModal] = useState(false);
  const [editingSkill, setEditingSkill] = useState(null);
  const [catModal, setCatModal] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null); // { type, doc }
  const [deleting, setDeleting] = useState(false);

  const skillForm = useForm({
    resolver: zodResolver(skillSchema),
    defaultValues: {
      name: '',
      iconKey: '',
      iconUrl: '',
      categorySlug: '',
      proficiencyLabel: '',
      yearsOfExperience: '',
      displayOrder: 0,
      isVisible: true,
    },
  });

  const catForm = useForm({
    resolver: zodResolver(skillCategorySchema),
    defaultValues: { name: '', slug: '', displayOrder: 0, isVisible: true },
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [catRes, skillRes, projRes] = await Promise.all([
        portfolioService.listAdminCollection('skillCategories', [Query.orderAsc('displayOrder'), Query.limit(100)]),
        portfolioService.listAdminCollection('skills', [Query.orderAsc('displayOrder'), Query.limit(150)]),
        portfolioService
          .listAdminCollection('projects', [Query.limit(100)])
          .catch(() => ({ documents: [] })),
      ]);
      setCategories(catRes.documents);
      setSkills(skillRes.documents);
      setProjects(projRes.documents);
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Failed to load skills'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const projectUsageMap = useMemo(() => {
    const map = new Map();
    for (const entry of aggregateProjectTechnologies(projects)) {
      map.set(entry.key, entry);
    }
    return map;
  }, [projects]);

  const openSkillCreate = () => {
    setEditingSkill(null);
    skillForm.reset({
      name: '',
      iconKey: '',
      iconUrl: '',
      categorySlug: categories[0]?.slug || '',
      proficiencyLabel: '',
      yearsOfExperience: '',
      displayOrder: skills.length + 1,
      isVisible: true,
    });
    setSkillModal(true);
  };

  const openSkillEdit = (sk) => {
    setEditingSkill(sk);
    skillForm.reset({
      name: sk.name || '',
      iconKey: sk.iconKey || '',
      iconUrl: sk.iconUrl || '',
      categorySlug: sk.categorySlug || '',
      proficiencyLabel: sk.proficiencyLabel || '',
      yearsOfExperience: sk.yearsOfExperience ?? '',
      displayOrder: sk.displayOrder ?? 0,
      isVisible: Boolean(sk.isVisible),
    });
    setSkillModal(true);
  };

  const openCatCreate = () => {
    setEditingCat(null);
    catForm.reset({ name: '', slug: '', displayOrder: categories.length + 1, isVisible: true });
    setCatModal(true);
  };

  const openCatEdit = (cat) => {
    setEditingCat(cat);
    catForm.reset({
      name: cat.name || '',
      slug: cat.slug || '',
      displayOrder: cat.displayOrder ?? 0,
      isVisible: Boolean(cat.isVisible),
    });
    setCatModal(true);
  };

  const onSaveSkill = async (values) => {
    try {
      const payload = {
        ...values,
        yearsOfExperience: values.yearsOfExperience === null ? null : Number(values.yearsOfExperience),
      };
      if (editingSkill) {
        await portfolioService.updateAdminDocument('skills', editingSkill.$id, payload);
        toast.success('Skill updated');
      } else {
        await portfolioService.createAdminDocument('skills', payload);
        toast.success('Skill added');
      }
      setSkillModal(false);
      await loadAll();
      await refresh();
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Unable to save skill'));
    }
  };

  const onSaveCat = async (values) => {
    try {
      if (editingCat) {
        await portfolioService.updateAdminDocument('skillCategories', editingCat.$id, values);
        toast.success('Category updated');
      } else {
        await portfolioService.createAdminDocument('skillCategories', values);
        toast.success('Category created');
      }
      setCatModal(false);
      await loadAll();
      await refresh();
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Unable to save category'));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await portfolioService.deleteAdminDocument(
        deleteTarget.type === 'skill' ? 'skills' : 'skillCategories',
        deleteTarget.doc.$id,
      );
      toast.success('Deleted successfully');
      setDeleteTarget(null);
      await loadAll();
      await refresh();
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Delete failed'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Skills & Categories"
        description="Organize your technical stack into structured categories with brand logos and display ordering."
        actions={
          <button
            type="button"
            onClick={tab === 'skills' ? openSkillCreate : openCatCreate}
            className="btn-orange-pill inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold"
          >
            <Plus className="h-4 w-4" />
            {tab === 'skills' ? 'Add Skill' : 'Add Category'}
          </button>
        }
      />

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {[
          { id: 'skills', label: `Skills (${skills.length})` },
          { id: 'categories', label: `Categories (${categories.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
              tab === t.id
                ? 'bg-[#ff5c00] text-white'
                : 'border border-white/10 bg-[#14141b] text-zinc-400 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <AdminLoadingState label="Loading skills and categories..." />
      ) : tab === 'skills' ? (
        skills.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {skills.map((sk) => {
              const usage = projectUsageMap.get(normalizeTechName(sk.name));
              return (
                <div
                  key={sk.$id}
                  className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#101015] p-4"
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#17171f]">
                      <TechLogo name={sk.name} iconKey={sk.iconKey} iconUrl={sk.iconUrl} categorySlug={sk.categorySlug} className="h-6 w-6" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">{sk.name}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-[11px] text-zinc-500">{sk.categorySlug}</span>
                        {usage && (
                          <span
                            title={`Used in: ${usage.projects.join(', ')}`}
                            className="inline-flex items-center rounded-full border border-[#ff5c00]/35 bg-[#ff5c00]/12 px-2 py-0.5 text-[10px] font-medium text-[#ff9a52]"
                          >
                            {usage.count} {usage.count === 1 ? 'project' : 'projects'}
                          </span>
                        )}
                        {!sk.isVisible && <AdminBadge>Hidden</AdminBadge>}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openSkillEdit(sk)}
                      aria-label={`Edit ${sk.name}`}
                      className="rounded-lg p-2 text-zinc-400 hover:bg-white/10 hover:text-white"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ type: 'skill', doc: sk })}
                      aria-label={`Delete ${sk.name}`}
                      className="rounded-lg p-2 text-red-400 hover:bg-red-950/50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : null
      ) : categories.length > 0 ? (
        <div className="space-y-3">
          {categories.map((cat) => (
            <div
              key={cat.$id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#101015] p-4 sm:flex-row sm:items-center sm:px-5"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-bold text-white">{cat.name}</p>
                  <AdminBadge variant={cat.isVisible ? 'green' : 'default'}>
                    {cat.isVisible ? 'Visible' : 'Hidden'}
                  </AdminBadge>
                </div>
                <p className="mt-0.5 truncate text-xs text-zinc-500">
                  Slug: {cat.slug} · Order: {cat.displayOrder}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => openCatEdit(cat)}
                  className="rounded-xl border border-white/10 bg-[#17171f] px-3 py-1.5 text-xs text-zinc-200 hover:border-[#ff5c00]"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget({ type: 'category', doc: cat })}
                  className="rounded-xl border border-red-500/25 bg-red-950/30 px-3 py-1.5 text-xs text-red-300"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {/* Skill Modal */}
      <AdminModal open={skillModal} onClose={() => setSkillModal(false)} title={editingSkill ? 'Edit Skill' : 'Add Skill'}>
        <form onSubmit={skillForm.handleSubmit(onSaveSkill)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label="Skill Name" htmlFor="sk-name" required error={skillForm.formState.errors.name?.message}>
              <input id="sk-name" className={adminInputClass} {...skillForm.register('name')} />
            </AdminField>

            <AdminField label="Category" htmlFor="sk-cat" required error={skillForm.formState.errors.categorySlug?.message}>
              <select id="sk-cat" className={adminInputClass} {...skillForm.register('categorySlug')}>
                <option value="" className="bg-[#111116]">Select category</option>
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug} className="bg-[#111116]">
                    {c.name}
                  </option>
                ))}
              </select>
            </AdminField>

            <AdminField label="Built-in Brand Logo" htmlFor="sk-icon">
              <select id="sk-icon" className={adminInputClass} {...skillForm.register('iconKey')}>
                <option value="" className="bg-[#111116]">Auto-match by name</option>
                {AVAILABLE_TECH_ICON_KEYS.map((k) => (
                  <option key={k} value={k} className="bg-[#111116]">
                    {k}
                  </option>
                ))}
              </select>
            </AdminField>

            <AdminField label="Custom Icon URL (Optional)" htmlFor="sk-url" error={skillForm.formState.errors.iconUrl?.message}>
              <input id="sk-url" className={adminInputClass} {...skillForm.register('iconUrl')} placeholder="https://..." />
            </AdminField>

            <AdminField label="Proficiency Label (Optional)" htmlFor="sk-prof" hint="Leave empty if not applicable">
              <input id="sk-prof" className={adminInputClass} {...skillForm.register('proficiencyLabel')} placeholder="e.g. Core Stack" />
            </AdminField>

            <AdminField label="Years of Experience (Optional)" htmlFor="sk-yrs">
              <input id="sk-yrs" type="number" step="0.5" className={adminInputClass} {...skillForm.register('yearsOfExperience')} />
            </AdminField>

            <AdminField label="Display Order" htmlFor="sk-ord">
              <input id="sk-ord" type="number" className={adminInputClass} {...skillForm.register('displayOrder')} />
            </AdminField>
          </div>

          <AdminToggle
            id="sk-vis"
            label="Visible on Public Website"
            checked={skillForm.watch('isVisible')}
            onChange={(v) => skillForm.setValue('isVisible', v)}
          />

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setSkillModal(false)} className="rounded-xl border border-white/10 px-4 py-2 text-xs text-zinc-300">
              Cancel
            </button>
            <button type="submit" disabled={skillForm.formState.isSubmitting} className="btn-orange-pill rounded-xl px-5 py-2 text-xs font-semibold">
              {skillForm.formState.isSubmitting ? 'Saving...' : 'Save Skill'}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Category Modal */}
      <AdminModal open={catModal} onClose={() => setCatModal(false)} title={editingCat ? 'Edit Category' : 'Add Category'}>
        <form onSubmit={catForm.handleSubmit(onSaveCat)} className="space-y-4">
          <AdminField label="Category Name" htmlFor="cat-name" required error={catForm.formState.errors.name?.message}>
            <input
              id="cat-name"
              className={adminInputClass}
              {...catForm.register('name', {
                onChange: (e) => {
                  if (!editingCat) catForm.setValue('slug', slugify(e.target.value));
                },
              })}
            />
          </AdminField>
          <AdminField label="Slug" htmlFor="cat-slug" required error={catForm.formState.errors.slug?.message}>
            <input id="cat-slug" className={adminInputClass} {...catForm.register('slug')} />
          </AdminField>
          <AdminField label="Display Order" htmlFor="cat-ord">
            <input id="cat-ord" type="number" className={adminInputClass} {...catForm.register('displayOrder')} />
          </AdminField>
          <AdminToggle
            id="cat-vis"
            label="Visible on Public Website"
            checked={catForm.watch('isVisible')}
            onChange={(v) => catForm.setValue('isVisible', v)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCatModal(false)} className="rounded-xl border border-white/10 px-4 py-2 text-xs text-zinc-300">
              Cancel
            </button>
            <button type="submit" disabled={catForm.formState.isSubmitting} className="btn-orange-pill rounded-xl px-5 py-2 text-xs font-semibold">
              Save Category
            </button>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Confirm Deletion"
        message={`Permanently delete "${deleteTarget?.doc?.name}"?`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
        busy={deleting}
      />
    </div>
  );
}

