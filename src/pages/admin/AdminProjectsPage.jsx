import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit2, Layers, Plus, Search, Star, Trash2, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import { Query } from 'appwrite';
import { portfolioService } from '@/services/appwrite/portfolioService';
import { storageService } from '@/services/appwrite/storageService';
import { APPWRITE_CONFIG } from '@/services/appwrite/config';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { projectSchema } from '@/utils/validation';
import { getSafeErrorMessage, parseListInput, slugify } from '@/utils/security';
import { TechBadge, TechLogo } from '@/assets/icons/TechIcons';
import {
  aggregateProjectTechnologies,
  buildSkillLookupMap,
  dedupeTechnologies,
  getSkillMeta,
  normalizeTechName,
} from '@/utils/skillLookup';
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
import { SkillTechPicker } from '@/components/admin/SkillTechPicker';

const EMPTY_FORM = {
  title: '',
  slug: '',
  shortDescription: '',
  fullDescription: '',
  category: 'Full-Stack Web',
  projectType: 'Individual',
  technologiesText: '',
  responsibilitiesText: '',
  keyFeaturesText: '',
  technicalChallenges: '',
  solutionsImplemented: '',
  githubUrl: '',
  liveDemoUrl: '',
  completionDate: '',
  isFeatured: false,
  isPublished: true,
  displayPriority: 10,
  seoTitle: '',
  seoDescription: '',
};

export default function AdminProjectsPage() {
  const { refresh } = usePortfolio();
  const [items, setItems] = useState([]);
  const [skills, setSkills] = useState([]);
  const [skillCategories, setSkillCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedTechFilter, setSelectedTechFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [selectedTechnologies, setSelectedTechnologies] = useState([]);
  const [thumbnailFileId, setThumbnailFileId] = useState('');
  const [screenshotFileIds, setScreenshotFileIds] = useState([]);
  const [uploadingShot, setUploadingShot] = useState(false);

  const form = useForm({
    resolver: zodResolver(projectSchema),
    defaultValues: EMPTY_FORM,
  });

  const loadItems = async () => {
    setLoading(true);
    try {
      const [projRes, skillsRes, catsRes] = await Promise.all([
        portfolioService.listAdminCollection('projects', [
          Query.orderAsc('displayPriority'),
          Query.limit(100),
        ]),
        portfolioService
          .listAdminCollection('skills', [Query.orderAsc('displayOrder'), Query.limit(150)])
          .catch(() => ({ documents: [] })),
        portfolioService
          .listAdminCollection('skillCategories', [Query.orderAsc('displayOrder'), Query.limit(100)])
          .catch(() => ({ documents: [] })),
      ]);
      setItems(projRes.documents);
      setSkills(skillsRes.documents);
      setSkillCategories(catsRes.documents);
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Failed to load projects'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const skillMap = useMemo(() => buildSkillLookupMap(skills), [skills]);
  const allProjectTechnologies = useMemo(() => aggregateProjectTechnologies(items), [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((p) => {
      if (
        selectedTechFilter !== 'all' &&
        !(p.technologies || []).some((t) => normalizeTechName(t) === selectedTechFilter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.title?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q) ||
        (p.technologies || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [items, search, selectedTechFilter]);

  const openCreate = () => {
    setEditing(null);
    setSelectedTechnologies([]);
    setThumbnailFileId('');
    setScreenshotFileIds([]);
    form.reset(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (proj) => {
    const initialTechs = dedupeTechnologies(proj.technologies || []);
    setEditing(proj);
    setSelectedTechnologies(initialTechs);
    setThumbnailFileId(proj.thumbnailFileId || '');
    setScreenshotFileIds(Array.isArray(proj.screenshotFileIds) ? proj.screenshotFileIds : []);
    form.reset({
      title: proj.title || '',
      slug: proj.slug || '',
      shortDescription: proj.shortDescription || '',
      fullDescription: proj.fullDescription || '',
      category: proj.category || '',
      projectType: proj.projectType || 'Individual',
      technologiesText: initialTechs.join(', '),
      responsibilitiesText: (proj.responsibilities || []).join('\n'),
      keyFeaturesText: (proj.keyFeatures || []).join('\n'),
      technicalChallenges: proj.technicalChallenges || '',
      solutionsImplemented: proj.solutionsImplemented || '',
      githubUrl: proj.githubUrl || '',
      liveDemoUrl: proj.liveDemoUrl || '',
      completionDate: proj.completionDate || '',
      isFeatured: Boolean(proj.isFeatured),
      isPublished: Boolean(proj.isPublished),
      displayPriority: proj.displayPriority ?? 10,
      seoTitle: proj.seoTitle || '',
      seoDescription: proj.seoDescription || '',
    });
    setModalOpen(true);
  };

  const handleTechnologiesChange = (nextList) => {
    const cleaned = dedupeTechnologies(nextList);
    setSelectedTechnologies(cleaned);
    form.setValue('technologiesText', cleaned.join(', '), { shouldDirty: true });
  };

  const handleAddScreenshot = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploadingShot(true);
    try {
      const uploadedIds = [];
      for (const file of files) {
        const res = await storageService.uploadFile(APPWRITE_CONFIG.buckets.projectScreenshots, file);
        uploadedIds.push(res.fileId);
      }
      setScreenshotFileIds((prev) => [...prev, ...uploadedIds]);
      toast.success(`Uploaded ${uploadedIds.length} screenshot(s)`);
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Screenshot upload failed'));
    } finally {
      setUploadingShot(false);
      e.target.value = '';
    }
  };

  const handleRemoveScreenshot = async (fid) => {
    try {
      await storageService.deleteFile(APPWRITE_CONFIG.buckets.projectScreenshots, fid);
    } catch {
      // Ignore if file already missing
    }
    setScreenshotFileIds((prev) => prev.filter((id) => id !== fid));
  };

  const onSubmit = async (values) => {
    const payload = {
      title: values.title,
      slug: values.slug,
      shortDescription: values.shortDescription,
      fullDescription: values.fullDescription,
      thumbnailFileId,
      screenshotFileIds,
      technologies: dedupeTechnologies(selectedTechnologies),
      category: values.category,
      projectType: values.projectType,
      responsibilities: parseListInput(values.responsibilitiesText, '\n'),
      keyFeatures: parseListInput(values.keyFeaturesText, '\n'),
      technicalChallenges: values.technicalChallenges,
      solutionsImplemented: values.solutionsImplemented,
      githubUrl: values.githubUrl,
      liveDemoUrl: values.liveDemoUrl,
      completionDate: values.completionDate,
      isFeatured: values.isFeatured,
      isPublished: values.isPublished,
      displayPriority: values.displayPriority,
      seoTitle: values.seoTitle,
      seoDescription: values.seoDescription,
    };

    try {
      if (editing) {
        await portfolioService.updateAdminDocument('projects', editing.$id, payload);
        toast.success('Project updated');
      } else {
        await portfolioService.createAdminDocument('projects', payload);
        toast.success('Project created');
      }
      setModalOpen(false);
      await loadItems();
      await refresh();
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Failed to save project'));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.thumbnailFileId) {
        await storageService
          .deleteFile(APPWRITE_CONFIG.buckets.projectThumbnails, deleteTarget.thumbnailFileId)
          .catch(() => {});
      }
      for (const fid of deleteTarget.screenshotFileIds || []) {
        await storageService.deleteFile(APPWRITE_CONFIG.buckets.projectScreenshots, fid).catch(() => {});
      }
      await portfolioService.deleteAdminDocument('projects', deleteTarget.$id);
      toast.success('Project deleted');
      setDeleteTarget(null);
      await loadItems();
      await refresh();
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Unable to delete project'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <AdminPageHeader
        title="Projects Manager"
        description="Create, update, reorder, publish, and upload thumbnails & screenshots for portfolio projects."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="btn-orange-pill inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold"
          >
            <Plus className="h-4 w-4" />
            Add Project
          </button>
        }
      />

      {/* Search Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects by title, category, or technology..."
            className={`${adminInputClass} pl-10`}
          />
        </div>
        {(search.trim() !== '' || selectedTechFilter !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSelectedTechFilter('all');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#ff8a47] hover:text-[#ff5c00]"
          >
            <X className="h-3.5 w-3.5" />
            Reset filters ({filtered.length} of {items.length})
          </button>
        )}
      </div>

      {/* All Technologies Used Across Projects Overview & Quick Filter */}
      {!loading && allProjectTechnologies.length > 0 && (
        <section
          aria-label="All technologies used in projects"
          className="mb-6 rounded-2xl border border-white/[0.08] bg-[#101015] p-4 sm:p-5"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#ff5c00]" aria-hidden="true" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
                All Technologies Used in Projects ({allProjectTechnologies.length})
              </h2>
            </div>
            <span className="text-[11px] text-zinc-500">Click any technology to filter projects</span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedTechFilter('all')}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                selectedTechFilter === 'all'
                  ? 'border-[#ff5c00] bg-[#ff5c00] text-white'
                  : 'border-white/10 bg-[#15151d] text-zinc-300 hover:border-white/25 hover:text-white'
              }`}
            >
              <span>All Projects</span>
              <span className="rounded-full bg-black/25 px-1.5 py-0.5 text-[10px] leading-none">
                {items.length}
              </span>
            </button>

            {allProjectTechnologies.map((tech) => {
              const meta = getSkillMeta(skillMap, tech.name);
              const isActive = selectedTechFilter === tech.key;
              return (
                <button
                  key={tech.key}
                  type="button"
                  onClick={() => setSelectedTechFilter(isActive ? 'all' : tech.key)}
                  title={`Used in: ${tech.projects.join(', ')}`}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-all ${
                    isActive
                      ? 'border-[#ff5c00] bg-[#ff5c00]/20 text-white shadow-[0_0_16px_-6px_rgba(255,92,0,0.75)]'
                      : 'border-white/10 bg-[#15151d] text-zinc-200 hover:border-[#ff5c00]/45 hover:text-white'
                  }`}
                >
                  <TechLogo
                    name={tech.name}
                    iconKey={meta?.iconKey}
                    iconUrl={meta?.iconUrl}
                    categorySlug={meta?.categorySlug}
                    className="h-3.5 w-3.5 shrink-0"
                  />
                  <span>{tech.name}</span>
                  <span className="rounded-full bg-white/[0.08] px-1.5 py-0.5 text-[10px] leading-none text-zinc-300">
                    {tech.count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {loading ? (
        <AdminLoadingState label="Loading projects..." />
      ) : filtered.length > 0 ? (
        <div className="grid gap-4">
          {filtered.map((proj) => {
            const projTechs = dedupeTechnologies(proj.technologies || []);
            return (
              <div
                key={proj.$id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#101015] p-4 sm:flex-row sm:items-start sm:p-5"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:gap-4">
                  {proj.thumbnailFileId ? (
                    <img
                      src={storageService.getFileViewUrl(APPWRITE_CONFIG.buckets.projectThumbnails, proj.thumbnailFileId)}
                      alt={proj.title}
                      className="h-16 w-24 shrink-0 rounded-xl border border-white/10 object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-24 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#16161d] text-[10px] text-zinc-500">
                      No Image
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-white">{proj.title}</h2>
                      {proj.isFeatured && (
                        <AdminBadge variant="orange">
                          <Star className="mr-1 h-3 w-3 fill-current" />
                          Featured
                        </AdminBadge>
                      )}
                      <AdminBadge variant={proj.isPublished ? 'green' : 'default'}>
                        {proj.isPublished ? 'Published' : 'Draft'}
                      </AdminBadge>
                      <AdminBadge>Priority #{proj.displayPriority ?? 0}</AdminBadge>
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs text-zinc-400">{proj.shortDescription}</p>
                    <p className="mt-1.5 truncate text-[11px] text-zinc-500">
                      {proj.category} · {proj.projectType} · /projects/{proj.slug}
                    </p>

                    {projTechs.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5" aria-label={`${proj.title} technologies`}>
                        {projTechs.map((tech) => {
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
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(proj)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#17171f] px-3 py-2 text-xs font-medium text-zinc-200 hover:border-[#ff5c00]"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(proj)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/25 bg-red-950/30 px-3 py-2 text-xs font-medium text-red-300 hover:bg-red-950/60"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}

      {/* Project Form Modal */}
      <AdminModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Project: ${editing.title}` : 'Create New Project'}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label="Project Title" htmlFor="p-title" required error={form.formState.errors.title?.message}>
              <input
                id="p-title"
                className={adminInputClass}
                {...form.register('title', {
                  onChange: (e) => {
                    if (!editing) {
                      form.setValue('slug', slugify(e.target.value));
                    }
                  },
                })}
              />
            </AdminField>

            <AdminField label="URL Slug" htmlFor="p-slug" required error={form.formState.errors.slug?.message}>
              <input id="p-slug" className={adminInputClass} {...form.register('slug')} />
            </AdminField>

            <AdminField label="Category" htmlFor="p-category" required error={form.formState.errors.category?.message}>
              <input id="p-category" className={adminInputClass} {...form.register('category')} placeholder="AI & EdTech" />
            </AdminField>

            <AdminField label="Project Type" htmlFor="p-type">
              <select id="p-type" className={adminInputClass} {...form.register('projectType')}>
                <option value="Individual" className="bg-[#111116]">Individual</option>
                <option value="Group" className="bg-[#111116]">Group</option>
              </select>
            </AdminField>

            <AdminField label="Completion Date (YYYY-MM)" htmlFor="p-date">
              <input id="p-date" className={adminInputClass} {...form.register('completionDate')} placeholder="2026-01" />
            </AdminField>

            <AdminField label="Display Priority (lower = first)" htmlFor="p-priority">
              <input id="p-priority" type="number" className={adminInputClass} {...form.register('displayPriority')} />
            </AdminField>
          </div>

          <AdminField label="Short Description" htmlFor="p-short" required error={form.formState.errors.shortDescription?.message}>
            <textarea id="p-short" rows={2} className={adminInputClass} {...form.register('shortDescription')} />
          </AdminField>

          <AdminField label="Full Description / Case Study Narrative" htmlFor="p-full">
            <textarea id="p-full" rows={4} className={adminInputClass} {...form.register('fullDescription')} />
          </AdminField>

          <SkillTechPicker
            id="p-techs"
            label="Technology Stack"
            skills={skills}
            categories={skillCategories}
            value={selectedTechnologies}
            onChange={handleTechnologiesChange}
            hint="Click skills from your Skills manager to add/remove them, or enter a custom technology."
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label="Key Features (one per line)" htmlFor="p-features">
              <textarea id="p-features" rows={4} className={adminInputClass} {...form.register('keyFeaturesText')} />
            </AdminField>
            <AdminField label="My Responsibilities (one per line)" htmlFor="p-resp">
              <textarea id="p-resp" rows={4} className={adminInputClass} {...form.register('responsibilitiesText')} />
            </AdminField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label="Technical Challenges" htmlFor="p-chal">
              <textarea id="p-chal" rows={3} className={adminInputClass} {...form.register('technicalChallenges')} />
            </AdminField>
            <AdminField label="Solutions Implemented" htmlFor="p-sol">
              <textarea id="p-sol" rows={3} className={adminInputClass} {...form.register('solutionsImplemented')} />
            </AdminField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label="GitHub Repository URL" htmlFor="p-gh" error={form.formState.errors.githubUrl?.message}>
              <input id="p-gh" className={adminInputClass} {...form.register('githubUrl')} placeholder="https://github.com/..." />
            </AdminField>
            <AdminField label="Live Demo URL" htmlFor="p-demo" error={form.formState.errors.liveDemoUrl?.message}>
              <input id="p-demo" className={adminInputClass} {...form.register('liveDemoUrl')} placeholder="https://..." />
            </AdminField>
          </div>

          <FileUploadField
            label="Project Thumbnail"
            bucketId={APPWRITE_CONFIG.buckets.projectThumbnails}
            fileId={thumbnailFileId}
            onUploaded={(fid) => setThumbnailFileId(fid)}
            onRemove={() => setThumbnailFileId('')}
          />

          {/* Multi-Screenshot Uploader */}
          <div>
            <p className="mb-1.5 text-xs font-medium text-zinc-300">Project Screenshots ({screenshotFileIds.length})</p>
            <div className="rounded-xl border border-white/10 bg-[#14141b] p-3.5">
              <div className="flex flex-wrap gap-3">
                {screenshotFileIds.map((fid) => (
                  <div key={fid} className="relative">
                    <img
                      src={storageService.getFileViewUrl(APPWRITE_CONFIG.buckets.projectScreenshots, fid)}
                      alt="Project screenshot"
                      className="h-16 w-24 rounded-lg border border-white/10 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveScreenshot(fid)}
                      aria-label="Remove screenshot"
                      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                <label className="flex h-16 cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-white/20 px-4 text-xs text-zinc-300 hover:border-[#ff5c00]">
                  <Upload className="h-3.5 w-3.5 text-[#ff5c00]" />
                  <span>{uploadingShot ? 'Uploading...' : 'Add Screenshots'}</span>
                  <input type="file" multiple accept="image/*" onChange={handleAddScreenshot} className="hidden" />
                </label>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <AdminField label="SEO Title Override" htmlFor="p-seo-t">
              <input id="p-seo-t" className={adminInputClass} {...form.register('seoTitle')} />
            </AdminField>
            <AdminField label="SEO Meta Description Override" htmlFor="p-seo-d">
              <input id="p-seo-d" className={adminInputClass} {...form.register('seoDescription')} />
            </AdminField>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <AdminToggle
              id="p-featured"
              label="Featured Project"
              description="Appears in the homepage studio carousel."
              checked={form.watch('isFeatured')}
              onChange={(v) => form.setValue('isFeatured', v)}
            />
            <AdminToggle
              id="p-published"
              label="Published"
              description="Visible on the public website."
              checked={form.watch('isPublished')}
              onChange={(v) => form.setValue('isPublished', v)}
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-white/10 bg-[#181820] px-4 py-2 text-xs font-medium text-zinc-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={form.formState.isSubmitting}
              className="btn-orange-pill rounded-xl px-6 py-2 text-xs font-semibold disabled:opacity-60"
            >
              {form.formState.isSubmitting ? 'Saving...' : editing ? 'Update Project' : 'Create Project'}
            </button>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Project?"
        message={`This will permanently delete "${deleteTarget?.title}" and its uploaded images from Appwrite.`}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
        busy={deleting}
      />
    </div>
  );
}

