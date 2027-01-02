import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowDown, ArrowUp, Edit2, GripVertical, Loader2, Plus, Save, Trash2 } from 'lucide-react';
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
  AdminCard,
  AdminEditorHeader,
  AdminField,
  AdminLoadingState,
  AdminPageHeader,
  AdminToggle,
  ConfirmDialog,
  adminInputClass,
} from '@/components/admin/AdminUI';

const UNCATEGORIZED_SLUG = '__uncategorized__';

function reorderList(items, fromIndex, toIndex) {
  if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex || fromIndex >= items.length || toIndex >= items.length) {
    return items;
  }
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next.map((item, idx) => ({
    ...item,
    displayOrder: idx + 1,
  }));
}

function groupSkillsByCategory(categories, skills) {
  const knownSlugs = new Set();
  const groups = categories.map((cat) => {
    knownSlugs.add(cat.slug);
    return {
      slug: cat.slug,
      name: cat.name,
      isVisible: cat.isVisible,
      isUncategorized: false,
      skills: skills.filter((s) => s.categorySlug === cat.slug),
    };
  });

  const uncategorized = skills.filter((s) => !s.categorySlug || !knownSlugs.has(s.categorySlug));
  if (uncategorized.length > 0) {
    groups.push({
      slug: UNCATEGORIZED_SLUG,
      name: 'Uncategorized',
      isVisible: false,
      isUncategorized: true,
      skills: uncategorized,
    });
  }

  return groups;
}

function reorderCategorizedSkills(categories, skills, sourceId, targetCategorySlug, targetSkillId = null) {
  const groups = groupSkillsByCategory(categories, skills);
  const buckets = new Map(groups.map((g) => [g.slug, [...g.skills]]));

  let sourceBucketSlug = null;
  let sourceIndex = -1;
  for (const [slug, list] of buckets.entries()) {
    const idx = list.findIndex((s) => s.$id === sourceId);
    if (idx !== -1) {
      sourceBucketSlug = slug;
      sourceIndex = idx;
      break;
    }
  }

  if (sourceBucketSlug === null || !buckets.has(targetCategorySlug)) {
    return skills;
  }

  const sourceList = buckets.get(sourceBucketSlug);
  const targetList = buckets.get(targetCategorySlug);

  if (sourceBucketSlug === targetCategorySlug) {
    const targetIndex = targetSkillId ? targetList.findIndex((s) => s.$id === targetSkillId) : targetList.length - 1;
    if (targetIndex === -1 || targetIndex === sourceIndex) return skills;
    const [moved] = targetList.splice(sourceIndex, 1);
    targetList.splice(targetIndex, 0, moved);
  } else {
    const [moved] = sourceList.splice(sourceIndex, 1);
    const updatedMoved =
      targetCategorySlug === UNCATEGORIZED_SLUG
        ? moved
        : { ...moved, categorySlug: targetCategorySlug };
    const targetIndex = targetSkillId ? targetList.findIndex((s) => s.$id === targetSkillId) : targetList.length;
    const insertAt = targetIndex === -1 ? targetList.length : targetIndex;
    targetList.splice(insertAt, 0, updatedMoved);
  }

  const flattened = [];
  for (const g of groups) {
    for (const item of buckets.get(g.slug)) {
      flattened.push({
        ...item,
        displayOrder: flattened.length + 1,
      });
    }
  }
  return flattened;
}

async function persistSkillOrderAndCategories(previousSkills, nextSkills) {
  const prevById = new Map(
    previousSkills.map((item) => [
      item.$id,
      { displayOrder: Number(item.displayOrder ?? 0), categorySlug: item.categorySlug || '' },
    ]),
  );

  const changed = nextSkills.filter((item) => {
    const prev = prevById.get(item.$id);
    return !prev || prev.displayOrder !== item.displayOrder || prev.categorySlug !== (item.categorySlug || '');
  });
  if (changed.length === 0) return;

  const BATCH_SIZE = 5;
  for (let i = 0; i < changed.length; i += BATCH_SIZE) {
    const chunk = changed.slice(i, i + BATCH_SIZE);
    await Promise.all(
      chunk.map((item) => {
        const prev = prevById.get(item.$id);
        const payload = { displayOrder: item.displayOrder };
        if (!prev || prev.categorySlug !== (item.categorySlug || '')) {
          payload.categorySlug = item.categorySlug;
        }
        return portfolioService.updateAdminDocument('skills', item.$id, payload);
      }),
    );
  }
}

async function persistDisplayOrders(collectionKey, previousItems, nextItems) {
  const prevOrderById = new Map(previousItems.map((item) => [item.$id, Number(item.displayOrder ?? 0)]));
  const changed = nextItems.filter((item) => prevOrderById.get(item.$id) !== item.displayOrder);
  if (changed.length === 0) return;

  // Persist in small batches to avoid hitting Appwrite rate limits on large reorders
  const BATCH_SIZE = 5;
  for (let i = 0; i < changed.length; i += BATCH_SIZE) {
    const chunk = changed.slice(i, i + BATCH_SIZE);
    await Promise.all(
      chunk.map((item) =>
        portfolioService.updateAdminDocument(collectionKey, item.$id, {
          displayOrder: item.displayOrder,
        }),
      ),
    );
  }
}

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

  // Drag-and-drop reordering state
  const [draggedItem, setDraggedItem] = useState(null); // { type: 'skills' | 'categories', id: string }
  const [dragOverId, setDragOverId] = useState(null);
  const [dragOverCategorySlug, setDragOverCategorySlug] = useState(null);
  const [savingOrder, setSavingOrder] = useState(false);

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

  const skillGroups = useMemo(
    () => groupSkillsByCategory(categories, skills),
    [categories, skills],
  );

  const openSkillCreate = (defaultCategorySlug = '') => {
    setEditingSkill(null);
    skillForm.reset({
      name: '',
      iconKey: '',
      iconUrl: '',
      categorySlug: defaultCategorySlug || categories[0]?.slug || '',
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

  const handleReorderCategoryList = async (fromIndex, toIndex) => {
    if (savingOrder || fromIndex === toIndex) return;
    if (fromIndex < 0 || toIndex < 0 || fromIndex >= categories.length || toIndex >= categories.length) {
      return;
    }

    const previousList = categories;
    const nextList = reorderList(categories, fromIndex, toIndex);
    setCategories(nextList);
    setSavingOrder(true);

    try {
      await persistDisplayOrders('skillCategories', previousList, nextList);
      toast.success('Category order updated');
      await refresh();
    } catch (err) {
      setCategories(previousList);
      toast.error(getSafeErrorMessage(err, 'Failed to update category order'));
    } finally {
      setSavingOrder(false);
    }
  };

  const handleMoveSkill = async (sourceId, targetCategorySlug, targetSkillId = null) => {
    if (savingOrder) return;
    const previousSkills = skills;
    const nextSkills = reorderCategorizedSkills(categories, skills, sourceId, targetCategorySlug, targetSkillId);
    if (nextSkills === previousSkills) return;

    const movedBefore = previousSkills.find((s) => s.$id === sourceId);
    const movedAfter = nextSkills.find((s) => s.$id === sourceId);
    const categoryChanged = movedBefore && movedAfter && movedBefore.categorySlug !== movedAfter.categorySlug;

    setSkills(nextSkills);
    setSavingOrder(true);

    try {
      await persistSkillOrderAndCategories(previousSkills, nextSkills);
      toast.success(categoryChanged ? 'Skill moved to category & order updated' : 'Skill order updated');
      await refresh();
    } catch (err) {
      setSkills(previousSkills);
      toast.error(getSafeErrorMessage(err, 'Failed to update skill order'));
    } finally {
      setSavingOrder(false);
    }
  };

  const handleDragStart = (type, id) => (e) => {
    if (savingOrder) {
      e.preventDefault();
      return;
    }
    setDraggedItem({ type, id });
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', id);
    }
  };

  const handleDragOver = (type, id) => (e) => {
    if (savingOrder) return;
    if (draggedItem && draggedItem.type !== type) return;
    e.preventDefault();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'move';
    }
    if (dragOverId !== id) {
      setDragOverId(id);
    }
  };

  const handleDragLeave = (id) => (e) => {
    if (!e.currentTarget.contains(e.relatedTarget) && dragOverId === id) {
      setDragOverId(null);
    }
  };

  const handleDropOnSkill = (targetCategorySlug, targetSkillId) => (e) => {
    e.preventDefault();
    e.stopPropagation();
    const sourceId = draggedItem?.type === 'skills' ? draggedItem.id : e.dataTransfer?.getData('text/plain');
    setDraggedItem(null);
    setDragOverId(null);
    setDragOverCategorySlug(null);

    if (!sourceId || sourceId === targetSkillId) return;
    handleMoveSkill(sourceId, targetCategorySlug, targetSkillId);
  };

  const handleDragOverCategoryZone = (categorySlug) => (e) => {
    if (savingOrder) return;
    if (draggedItem && draggedItem.type !== 'skills') return;
    e.preventDefault();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'move';
    }
    if (dragOverCategorySlug !== categorySlug) {
      setDragOverCategorySlug(categorySlug);
    }
  };

  const handleDragLeaveCategoryZone = (categorySlug) => (e) => {
    if (!e.currentTarget.contains(e.relatedTarget) && dragOverCategorySlug === categorySlug) {
      setDragOverCategorySlug(null);
    }
  };

  const handleDropOnCategoryZone = (targetCategorySlug) => (e) => {
    e.preventDefault();
    const sourceId = draggedItem?.type === 'skills' ? draggedItem.id : e.dataTransfer?.getData('text/plain');
    setDraggedItem(null);
    setDragOverId(null);
    setDragOverCategorySlug(null);

    if (!sourceId) return;
    handleMoveSkill(sourceId, targetCategorySlug, null);
  };

  const handleDropOnCategoryItem = (targetId) => (e) => {
    e.preventDefault();
    const sourceId = draggedItem?.type === 'categories' ? draggedItem.id : e.dataTransfer?.getData('text/plain');
    setDraggedItem(null);
    setDragOverId(null);

    if (!sourceId || sourceId === targetId) return;
    const fromIndex = categories.findIndex((item) => item.$id === sourceId);
    const toIndex = categories.findIndex((item) => item.$id === targetId);
    if (fromIndex !== -1 && toIndex !== -1 && fromIndex !== toIndex) {
      handleReorderCategoryList(fromIndex, toIndex);
    }
  };

  const handleDragEnd = () => {
    setDraggedItem(null);
    setDragOverId(null);
    setDragOverCategorySlug(null);
  };

  if (skillModal) {
    return (
      <div className="pb-10">
        <AdminEditorHeader
          title={editingSkill ? `Edit Skill: ${editingSkill.name}` : 'Add New Skill'}
          subtitle="Configure technology logo, category placement, and visibility."
          backLabel="Skills"
          onBack={() => setSkillModal(false)}
          actions={
            <>
              <button
                type="button"
                onClick={() => setSkillModal(false)}
                className="rounded-lg border border-white/10 bg-[#15151e] px-3.5 py-2 text-xs font-medium text-zinc-300 hover:border-white/25 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={skillForm.formState.isSubmitting}
                onClick={skillForm.handleSubmit(onSaveSkill)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff5c00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e65300] disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{skillForm.formState.isSubmitting ? 'Saving...' : 'Save Skill'}</span>
              </button>
            </>
          }
        />

        <form onSubmit={skillForm.handleSubmit(onSaveSkill)}>
          <AdminCard title="Skill Configuration">
            <div className="grid gap-5 sm:grid-cols-2">
              <AdminField label="Skill Name" htmlFor="sk-name" required error={skillForm.formState.errors.name?.message}>
                <input id="sk-name" className={adminInputClass} {...skillForm.register('name')} />
              </AdminField>

              <AdminField label="Category" htmlFor="sk-cat" required error={skillForm.formState.errors.categorySlug?.message}>
                <select id="sk-cat" className={adminInputClass} {...skillForm.register('categorySlug')}>
                  <option value="" className="bg-[#14141c]">Select category</option>
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug} className="bg-[#14141c]">
                      {c.name}
                    </option>
                  ))}
                </select>
              </AdminField>

              <AdminField label="Built-in Brand Logo" htmlFor="sk-icon">
                <select id="sk-icon" className={adminInputClass} {...skillForm.register('iconKey')}>
                  <option value="" className="bg-[#14141c]">Auto-match by name</option>
                  {AVAILABLE_TECH_ICON_KEYS.map((k) => (
                    <option key={k} value={k} className="bg-[#14141c]">
                      {k}
                    </option>
                  ))}
                </select>
              </AdminField>

              <AdminField
                label="Custom Icon Image URL (Optional)"
                htmlFor="sk-url"
                hint="Displayed on a white pill when provided"
                error={skillForm.formState.errors.iconUrl?.message}
              >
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

            <div className="mt-5">
              <AdminToggle
                id="sk-vis"
                label="Visible on Public Website"
                description="Show this technology in your public Skills section."
                checked={skillForm.watch('isVisible')}
                onChange={(v) => skillForm.setValue('isVisible', v)}
              />
            </div>
          </AdminCard>
        </form>
      </div>
    );
  }

  if (catModal) {
    return (
      <div className="pb-10">
        <AdminEditorHeader
          title={editingCat ? `Edit Category: ${editingCat.name}` : 'Add Skill Category'}
          subtitle="Categories group your skills into filterable sections on the portfolio."
          backLabel="Categories"
          onBack={() => setCatModal(false)}
          actions={
            <>
              <button
                type="button"
                onClick={() => setCatModal(false)}
                className="rounded-lg border border-white/10 bg-[#15151e] px-3.5 py-2 text-xs font-medium text-zinc-300 hover:border-white/25 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={catForm.formState.isSubmitting}
                onClick={catForm.handleSubmit(onSaveCat)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff5c00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e65300] disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{catForm.formState.isSubmitting ? 'Saving...' : 'Save Category'}</span>
              </button>
            </>
          }
        />

        <form onSubmit={catForm.handleSubmit(onSaveCat)}>
          <AdminCard title="Category Details">
            <div className="grid gap-5 sm:grid-cols-2">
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
                <input id="cat-slug" className={`${adminInputClass} font-mono`} {...catForm.register('slug')} />
              </AdminField>
              <AdminField label="Display Order" htmlFor="cat-ord">
                <input id="cat-ord" type="number" className={adminInputClass} {...catForm.register('displayOrder')} />
              </AdminField>
            </div>
            <div className="mt-5">
              <AdminToggle
                id="cat-vis"
                label="Visible on Public Website"
                checked={catForm.watch('isVisible')}
                onChange={(v) => catForm.setValue('isVisible', v)}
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
        eyebrow="Content Management"
        title="Skills & Technologies"
        description="Organize your technical stack into structured categories with brand logos and display ordering."
        actions={
          <button
            type="button"
            onClick={() => (tab === 'skills' ? openSkillCreate() : openCatCreate())}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff5c00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e65300]"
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
        skillGroups.length > 0 ? (
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-[#121218] px-3.5 py-2.5 text-xs text-zinc-400">
              <div className="flex items-center gap-2">
                <GripVertical className="h-4 w-4 shrink-0 text-[#ff5c00]" />
                <span>
                  Drag and drop skills to reorder within a category or move them between categories — changes save automatically.
                </span>
              </div>
              {savingOrder && (
                <span className="inline-flex items-center gap-1.5 font-medium text-[#ff9a52]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Saving order...
                </span>
              )}
            </div>

            <div className="space-y-5" aria-label="Categorized skills">
              {skillGroups.map((group) => {
                const isCategoryDropTarget =
                  dragOverCategorySlug === group.slug && draggedItem?.type === 'skills';

                return (
                  <section
                    key={group.slug}
                    aria-label={`${group.name} skills`}
                    data-category-section={group.slug}
                    onDragOver={handleDragOverCategoryZone(group.slug)}
                    onDragLeave={handleDragLeaveCategoryZone(group.slug)}
                    onDrop={handleDropOnCategoryZone(group.slug)}
                    className={`rounded-2xl border p-4 transition-colors sm:p-5 ${
                      isCategoryDropTarget
                        ? 'border-[#ff5c00] bg-[#ff5c00]/[0.06]'
                        : 'border-white/[0.08] bg-[#0e0e13]'
                    }`}
                  >
                    <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-bold text-white">{group.name}</h2>
                        <AdminBadge variant="orange">
                          {group.skills.length} {group.skills.length === 1 ? 'skill' : 'skills'}
                        </AdminBadge>
                        {!group.isVisible && !group.isUncategorized && <AdminBadge>Hidden category</AdminBadge>}
                      </div>
                      {!group.isUncategorized && (
                        <button
                          type="button"
                          onClick={() => openSkillCreate(group.slug)}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#17171f] px-2.5 py-1 text-[11px] font-medium text-zinc-300 transition-colors hover:border-[#ff5c00] hover:text-white"
                        >
                          <Plus className="h-3 w-3" />
                          Add to {group.name}
                        </button>
                      )}
                    </div>

                    {group.skills.length > 0 ? (
                      <div
                        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
                        aria-label={`Sortable ${group.name} skills`}
                      >
                        {group.skills.map((sk, index) => {
                          const usage = projectUsageMap.get(normalizeTechName(sk.name));
                          const isDragging = draggedItem?.type === 'skills' && draggedItem.id === sk.$id;
                          const isDragOver =
                            dragOverId === sk.$id && draggedItem?.type === 'skills' && draggedItem.id !== sk.$id;

                          return (
                            <div
                              key={sk.$id}
                              draggable={!savingOrder}
                              onDragStart={handleDragStart('skills', sk.$id)}
                              onDragOver={handleDragOver('skills', sk.$id)}
                              onDragLeave={handleDragLeave(sk.$id)}
                              onDrop={handleDropOnSkill(group.slug, sk.$id)}
                              onDragEnd={handleDragEnd}
                              data-skill-id={sk.$id}
                              className={`flex min-w-0 items-center justify-between gap-2.5 rounded-2xl border p-3.5 transition-all ${
                                savingOrder ? 'cursor-wait opacity-80' : 'cursor-grab active:cursor-grabbing'
                              } ${
                                isDragging
                                  ? 'scale-[0.98] border-dashed border-[#ff5c00]/60 bg-[#14141c] opacity-45'
                                  : isDragOver
                                    ? 'scale-[1.01] border-[#ff5c00] bg-[#ff5c00]/10 ring-1 ring-[#ff5c00]/50'
                                    : 'border-white/[0.08] bg-[#13131a] hover:border-white/15'
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-2.5 overflow-hidden">
                                <div className="flex shrink-0 flex-col items-center gap-1 text-zinc-500">
                                  <GripVertical className="h-4 w-4 text-zinc-500" aria-hidden="true" />
                                  <span
                                    className="rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-zinc-400"
                                    title={`Order #${index + 1} in ${group.name}`}
                                  >
                                    #{index + 1}
                                  </span>
                                </div>
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1b1b24]">
                                  <TechLogo
                                    name={sk.name}
                                    iconKey={sk.iconKey}
                                    iconUrl={sk.iconUrl}
                                    categorySlug={sk.categorySlug}
                                    className="h-6 w-6"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-white">{sk.name}</p>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                                    {sk.proficiencyLabel && (
                                      <span className="truncate text-[11px] text-zinc-400">{sk.proficiencyLabel}</span>
                                    )}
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
                              <div className="flex shrink-0 items-center gap-0.5">
                                <div className="flex flex-col">
                                  <button
                                    type="button"
                                    disabled={savingOrder || index === 0}
                                    onClick={() => handleMoveSkill(sk.$id, group.slug, group.skills[index - 1]?.$id)}
                                    aria-label={`Move ${sk.name} up`}
                                    title="Move earlier"
                                    className="rounded p-1 text-zinc-500 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-25"
                                  >
                                    <ArrowUp className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={savingOrder || index === group.skills.length - 1}
                                    onClick={() => handleMoveSkill(sk.$id, group.slug, group.skills[index + 1]?.$id)}
                                    aria-label={`Move ${sk.name} down`}
                                    title="Move later"
                                    className="rounded p-1 text-zinc-500 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-25"
                                  >
                                    <ArrowDown className="h-3 w-3" />
                                  </button>
                                </div>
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
                    ) : (
                      <div className="rounded-xl border border-dashed border-white/10 bg-[#121218] px-4 py-6 text-center text-xs text-zinc-500">
                        Drop a skill card here to assign it to {group.name}.
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          </div>
        ) : null
      ) : categories.length > 0 ? (
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-[#121218] px-3.5 py-2.5 text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <GripVertical className="h-4 w-4 shrink-0 text-[#ff5c00]" />
              <span>Drag and drop categories to arrange their tab order — changes save automatically.</span>
            </div>
            {savingOrder && (
              <span className="inline-flex items-center gap-1.5 font-medium text-[#ff9a52]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Saving order...
              </span>
            )}
          </div>

          <div className="space-y-3" aria-label="Sortable categories list">
            {categories.map((cat, index) => {
              const isDragging = draggedItem?.type === 'categories' && draggedItem.id === cat.$id;
              const isDragOver = dragOverId === cat.$id && draggedItem?.type === 'categories' && draggedItem.id !== cat.$id;

              return (
                <div
                  key={cat.$id}
                  draggable={!savingOrder}
                  onDragStart={handleDragStart('categories', cat.$id)}
                  onDragOver={handleDragOver('categories', cat.$id)}
                  onDragLeave={handleDragLeave(cat.$id)}
                  onDrop={handleDropOnCategoryItem(cat.$id)}
                  onDragEnd={handleDragEnd}
                  data-category-id={cat.$id}
                  className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-all sm:flex-row sm:items-center sm:px-5 ${
                    savingOrder ? 'cursor-wait opacity-80' : 'cursor-grab active:cursor-grabbing'
                  } ${
                    isDragging
                      ? 'scale-[0.99] border-dashed border-[#ff5c00]/60 bg-[#14141c] opacity-45'
                      : isDragOver
                        ? 'border-[#ff5c00] bg-[#ff5c00]/10 ring-1 ring-[#ff5c00]/50'
                        : 'border-white/[0.08] bg-[#101015] hover:border-white/15'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex shrink-0 items-center gap-1.5 text-zinc-500">
                      <GripVertical className="h-4 w-4 text-zinc-500" aria-hidden="true" />
                      <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-zinc-400">
                        #{index + 1}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-bold text-white">{cat.name}</p>
                        <AdminBadge variant={cat.isVisible ? 'green' : 'default'}>
                          {cat.isVisible ? 'Visible' : 'Hidden'}
                        </AdminBadge>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-zinc-500">
                        Slug: {cat.slug} · Order: {index + 1}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={savingOrder || index === 0}
                        onClick={() => handleReorderCategoryList(index, index - 1)}
                        aria-label={`Move ${cat.name} up`}
                        title="Move earlier"
                        className="rounded-lg border border-white/10 bg-[#17171f] p-1.5 text-zinc-400 hover:border-[#ff5c00] hover:text-white disabled:cursor-not-allowed disabled:opacity-25"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={savingOrder || index === categories.length - 1}
                        onClick={() => handleReorderCategoryList(index, index + 1)}
                        aria-label={`Move ${cat.name} down`}
                        title="Move later"
                        className="rounded-lg border border-white/10 bg-[#17171f] p-1.5 text-zinc-400 hover:border-[#ff5c00] hover:text-white disabled:cursor-not-allowed disabled:opacity-25"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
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
              );
            })}
          </div>
        </div>
      ) : null}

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

