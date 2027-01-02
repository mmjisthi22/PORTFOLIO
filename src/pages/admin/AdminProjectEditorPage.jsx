import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cpu,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Image as ImageIcon,
  Layers,
  Loader2,
  Palette,
  Save,
  Send,
  Upload,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Query } from 'appwrite';
import { portfolioService } from '@/services/appwrite/portfolioService';
import { storageService } from '@/services/appwrite/storageService';
import { APPWRITE_CONFIG } from '@/services/appwrite/config';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { projectSchema } from '@/utils/validation';
import { getSafeErrorMessage, parseListInput, slugify } from '@/utils/security';
import {
  DEFAULT_PROJECT_THEME_INPUT,
  buildProjectTheme,
  parseProjectThemeConfig,
  projectThemeToCssVars,
  serializeProjectThemeConfig,
} from '@/utils/projectTheme';
import { buildSkillLookupMap, dedupeTechnologies, getSkillMeta } from '@/utils/skillLookup';
import { TechBadge } from '@/assets/icons/TechIcons';
import {
  AdminBadge,
  AdminCard,
  AdminEditorHeader,
  AdminField,
  AdminLoadingState,
  AdminModal,
  AdminToggle,
  ConfirmDialog,
  adminInputClass,
} from '@/components/admin/AdminUI';
import { FileUploadField } from '@/components/admin/FileUploadField';
import { SkillTechPicker } from '@/components/admin/SkillTechPicker';
import { RichTextEditor } from '@/components/admin/RichTextEditor';
import { ProjectThemeEditor } from '@/components/admin/ProjectThemeEditor';
import { RichTextContent } from '@/components/common/RichTextContent';

const EDITOR_TABS = [
  { id: 'overview', label: 'Overview & Links', icon: Layers },
  { id: 'description', label: 'Description', icon: FileText },
  { id: 'media', label: 'Media & Gallery', icon: ImageIcon },
  { id: 'tech', label: 'Tech & Features', icon: Cpu },
  { id: 'theme', label: 'Theme & Colors', icon: Palette },
  { id: 'seo', label: 'SEO', icon: Globe },
];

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
  themeConfig: '',
};

export default function AdminProjectEditorPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { refresh } = usePortfolio();

  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [skills, setSkills] = useState([]);
  const [skillCategories, setSkillCategories] = useState([]);
  const [selectedTechnologies, setSelectedTechnologies] = useState([]);
  const [thumbnailFileId, setThumbnailFileId] = useState('');
  const [screenshotFileIds, setScreenshotFileIds] = useState([]);
  const [themeInput, setThemeInput] = useState({ ...DEFAULT_PROJECT_THEME_INPUT });
  const [uploadingShots, setUploadingShots] = useState(false);
  const [dragShotActive, setDragShotActive] = useState(false);
  const [savingMode, setSavingMode] = useState(null); // null | 'draft' | 'publish'
  const [hasUnsavedExtras, setHasUnsavedExtras] = useState(false);
  const [lastAutosavedAt, setLastAutosavedAt] = useState('');
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [restorableDraft, setRestorableDraft] = useState(null);

  const shotInputRef = useRef(null);
  const draftStorageKey = `mj_admin_project_draft_${id || 'new'}`;

  const form = useForm({
    resolver: zodResolver(projectSchema),
    defaultValues: EMPTY_FORM,
  });

  const watchedTitle = form.watch('title');
  const watchedSlug = form.watch('slug');
  const watchedCategory = form.watch('category');
  const watchedShortDesc = form.watch('shortDescription');
  const watchedFullDesc = form.watch('fullDescription');
  const watchedPublished = form.watch('isPublished');
  const watchedSeoTitle = form.watch('seoTitle');
  const watchedSeoDesc = form.watch('seoDescription');

  const isDirty = form.formState.isDirty || hasUnsavedExtras;

  const skillMap = useMemo(() => buildSkillLookupMap(skills), [skills]);
  const thumbnailUrl = thumbnailFileId
    ? storageService.getFileViewUrl(APPWRITE_CONFIG.buckets.projectThumbnails, thumbnailFileId)
    : '';
  const resolvedTheme = useMemo(
    () => buildProjectTheme(themeInput, { isConfigured: true }),
    [themeInput],
  );
  const previewThemeVars = useMemo(() => projectThemeToCssVars(resolvedTheme), [resolvedTheme]);

  // Load skills, categories, and (when editing) existing project record
  useEffect(() => {
    let mounted = true;
    setLoading(true);

    Promise.all([
      isEditing ? portfolioService.getAdminDocument('projects', id) : Promise.resolve(null),
      portfolioService
        .listAdminCollection('skills', [Query.orderAsc('displayOrder'), Query.limit(150)])
        .catch(() => ({ documents: [] })),
      portfolioService
        .listAdminCollection('skillCategories', [Query.orderAsc('displayOrder'), Query.limit(100)])
        .catch(() => ({ documents: [] })),
    ])
      .then(([proj, skillsRes, catsRes]) => {
        if (!mounted) return;
        setSkills(skillsRes.documents || []);
        setSkillCategories(catsRes.documents || []);

        if (proj) {
          const initialTechs = dedupeTechnologies(proj.technologies || []);
          const parsedTheme = parseProjectThemeConfig(proj.themeConfig);
          setSelectedTechnologies(initialTechs);
          setThumbnailFileId(proj.thumbnailFileId || '');
          setScreenshotFileIds(Array.isArray(proj.screenshotFileIds) ? proj.screenshotFileIds : []);
          setThemeInput(parsedTheme || { ...DEFAULT_PROJECT_THEME_INPUT });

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
            themeConfig: proj.themeConfig || '',
          });
        } else {
          setSelectedTechnologies([]);
          setThumbnailFileId('');
          setScreenshotFileIds([]);
          setThemeInput({ ...DEFAULT_PROJECT_THEME_INPUT });
          form.reset(EMPTY_FORM);
        }

        setHasUnsavedExtras(false);

        // Check for an unsaved local session draft
        try {
          const savedDraftRaw = window.sessionStorage.getItem(draftStorageKey);
          if (savedDraftRaw) {
            const parsed = JSON.parse(savedDraftRaw);
            if (parsed?.values?.title) {
              setRestorableDraft(parsed);
            }
          }
        } catch {
          // Ignore storage access errors
        }
      })
      .catch((err) => {
        if (!mounted) return;
        toast.error(getSafeErrorMessage(err, 'Unable to load project editor'));
        navigate('/admin/projects', { replace: true });
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isEditing]);

  // Warn user on browser reload/tab close when unsaved edits exist
  useEffect(() => {
    if (!isDirty) return undefined;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  // Local draft autosave every 3 seconds while editing so work is never lost accidentally
  useEffect(() => {
    if (!isDirty || loading) return undefined;
    const timer = setTimeout(() => {
      try {
        const snapshot = {
          savedAt: new Date().toISOString(),
          values: form.getValues(),
          selectedTechnologies,
          thumbnailFileId,
          screenshotFileIds,
          themeInput,
        };
        window.sessionStorage.setItem(draftStorageKey, JSON.stringify(snapshot));
        setLastAutosavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      } catch {
        // Ignore storage quota issues
      }
    }, 2500);
    return () => clearTimeout(timer);
  }, [
    isDirty,
    loading,
    draftStorageKey,
    form,
    watchedTitle,
    watchedShortDesc,
    watchedFullDesc,
    selectedTechnologies,
    thumbnailFileId,
    screenshotFileIds,
    themeInput,
  ]);

  const restoreLocalDraft = () => {
    if (!restorableDraft) return;
    form.reset(restorableDraft.values, { keepDirty: true });
    if (Array.isArray(restorableDraft.selectedTechnologies)) {
      setSelectedTechnologies(restorableDraft.selectedTechnologies);
    }
    if (typeof restorableDraft.thumbnailFileId === 'string') {
      setThumbnailFileId(restorableDraft.thumbnailFileId);
    }
    if (Array.isArray(restorableDraft.screenshotFileIds)) {
      setScreenshotFileIds(restorableDraft.screenshotFileIds);
    }
    if (restorableDraft.themeInput) {
      setThemeInput(restorableDraft.themeInput);
    }
    setHasUnsavedExtras(true);
    setRestorableDraft(null);
    toast.success('Restored local autosaved draft');
  };

  const dismissLocalDraft = () => {
    try {
      window.sessionStorage.removeItem(draftStorageKey);
    } catch {
      // Ignore
    }
    setRestorableDraft(null);
  };

  const handleBack = () => {
    if (isDirty) {
      setLeaveConfirmOpen(true);
      return;
    }
    navigate('/admin/projects');
  };

  const handleTechnologiesChange = (nextList) => {
    const cleaned = dedupeTechnologies(nextList);
    setSelectedTechnologies(cleaned);
    setHasUnsavedExtras(true);
    form.setValue('technologiesText', cleaned.join(', '), { shouldDirty: true });
  };

  const handleThemeChange = (nextThemeInput) => {
    setThemeInput(nextThemeInput);
    setHasUnsavedExtras(true);
    form.setValue('themeConfig', serializeProjectThemeConfig(nextThemeInput), { shouldDirty: true });
  };

  const uploadScreenshotFiles = useCallback(async (files) => {
    const list = Array.from(files || []).filter(Boolean);
    if (!list.length) return;
    setUploadingShots(true);
    try {
      const uploadedIds = [];
      for (const file of list) {
        const res = await storageService.uploadFile(APPWRITE_CONFIG.buckets.projectScreenshots, file);
        uploadedIds.push(res.fileId);
      }
      setScreenshotFileIds((prev) => [...prev, ...uploadedIds]);
      setHasUnsavedExtras(true);
      toast.success(`Uploaded ${uploadedIds.length} screenshot(s)`);
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Screenshot upload failed'));
    } finally {
      setUploadingShots(false);
    }
  }, []);

  const handleRemoveScreenshot = async (fid) => {
    try {
      await storageService.deleteFile(APPWRITE_CONFIG.buckets.projectScreenshots, fid);
    } catch {
      // Ignore if file already removed
    }
    setScreenshotFileIds((prev) => prev.filter((item) => item !== fid));
    setHasUnsavedExtras(true);
  };

  const moveScreenshot = (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= screenshotFileIds.length) return;
    setScreenshotFileIds((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
    setHasUnsavedExtras(true);
  };

  const submitWithPublishState = (targetPublished) => {
    form.setValue('isPublished', targetPublished, { shouldDirty: true });
    setSavingMode(targetPublished ? 'publish' : 'draft');

    form.handleSubmit(
      async (values) => {
        const serializedTheme = serializeProjectThemeConfig(themeInput);
        const payload = {
          title: values.title,
          slug: values.slug,
          shortDescription: values.shortDescription,
          fullDescription: values.fullDescription || '',
          thumbnailFileId,
          screenshotFileIds,
          technologies: dedupeTechnologies(selectedTechnologies),
          category: values.category,
          projectType: values.projectType,
          responsibilities: parseListInput(values.responsibilitiesText, '\n'),
          keyFeatures: parseListInput(values.keyFeaturesText, '\n'),
          technicalChallenges: values.technicalChallenges || '',
          solutionsImplemented: values.solutionsImplemented || '',
          githubUrl: values.githubUrl || '',
          liveDemoUrl: values.liveDemoUrl || '',
          completionDate: values.completionDate || '',
          isFeatured: Boolean(values.isFeatured),
          isPublished: Boolean(targetPublished),
          displayPriority: Number(values.displayPriority ?? 10),
          seoTitle: values.seoTitle || '',
          seoDescription: values.seoDescription || '',
          themeConfig: serializedTheme,
        };

        try {
          if (isEditing) {
            await portfolioService.updateAdminDocument('projects', id, payload);
            toast.success(targetPublished ? 'Project published & updated' : 'Project saved as draft');
          } else {
            const created = await portfolioService.createAdminDocument('projects', payload);
            toast.success(targetPublished ? 'Project created & published' : 'Draft project created');
            try {
              window.sessionStorage.removeItem(draftStorageKey);
            } catch {
              // Ignore
            }
            setHasUnsavedExtras(false);
            form.reset(values);
            await refresh();
            navigate(`/admin/projects/${created.$id}/edit`, { replace: true });
            return;
          }

          try {
            window.sessionStorage.removeItem(draftStorageKey);
          } catch {
            // Ignore
          }
          setHasUnsavedExtras(false);
          setLastAutosavedAt('');
          form.reset(values);
          await refresh();
        } catch (err) {
          toast.error(getSafeErrorMessage(err, 'Failed to save project'));
        } finally {
          setSavingMode(null);
        }
      },
      (errors) => {
        setSavingMode(null);
        const firstKey = Object.keys(errors || {})[0];
        if (['title', 'slug', 'shortDescription', 'category', 'githubUrl', 'liveDemoUrl'].includes(firstKey)) {
          setActiveTab('overview');
        } else if (firstKey === 'fullDescription') {
          setActiveTab('description');
        } else if (['seoTitle', 'seoDescription'].includes(firstKey)) {
          setActiveTab('seo');
        }
        toast.error(errors?.[firstKey]?.message || 'Please fix the highlighted validation errors before saving.');
      },
    )();
  };

  if (loading) {
    return <AdminLoadingState label={isEditing ? 'Loading project editor...' : 'Preparing new project workspace...'} />;
  }

  const errors = form.formState.errors;
  const tabErrors = {
    overview: Boolean(
      errors.title || errors.slug || errors.shortDescription || errors.category || errors.githubUrl || errors.liveDemoUrl,
    ),
    description: Boolean(errors.fullDescription),
    seo: Boolean(errors.seoTitle || errors.seoDescription),
  };

  const busy = savingMode !== null;

  return (
    <div className="pb-12">
      {/* Sticky Top Editor Header */}
      <AdminEditorHeader
        title={isEditing ? watchedTitle || 'Edit Project' : watchedTitle || 'Create New Project'}
        subtitle={
          isDirty
            ? lastAutosavedAt
              ? `Unsaved changes · Local draft cached at ${lastAutosavedAt}`
              : 'Unsaved changes'
            : watchedSlug
              ? `/projects/${watchedSlug}`
              : 'New portfolio case study'
        }
        backLabel="Projects"
        onBack={handleBack}
        badge={
          <AdminBadge variant={watchedPublished ? 'green' : 'amber'}>
            {watchedPublished ? 'Published' : 'Draft'}
          </AdminBadge>
        }
        actions={
          <>
            <button
              type="button"
              onClick={handleBack}
              disabled={busy}
              className="rounded-lg border border-white/10 bg-[#15151e] px-3.5 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-white/25 hover:text-white disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#161620] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-white/30 hover:text-white"
            >
              <Eye className="h-3.5 w-3.5 text-[#ff8a47]" />
              <span>Preview</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => submitWithPublishState(false)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#1b1b26] px-3.5 py-2 text-xs font-semibold text-zinc-100 transition-colors hover:border-amber-500/50 hover:text-white disabled:opacity-50"
            >
              {savingMode === 'draft' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5 text-amber-400" />
              )}
              <span>{savingMode === 'draft' ? 'Saving...' : 'Save Draft'}</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => submitWithPublishState(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff5c00] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#e65300] disabled:opacity-50"
            >
              {savingMode === 'publish' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>
                {savingMode === 'publish'
                  ? 'Saving...'
                  : isEditing
                    ? 'Publish Changes'
                    : 'Publish Project'}
              </span>
            </button>
          </>
        }
      />

      {/* Local Draft Recovery Banner */}
      {restorableDraft && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-950/25 px-4 py-3 text-xs text-amber-200">
          <span>An unsaved local draft from this session was found. Would you like to restore it?</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={restoreLocalDraft}
              className="rounded-lg bg-amber-500 px-3 py-1.5 font-semibold text-black hover:bg-amber-400"
            >
              Restore Draft
            </button>
            <button
              type="button"
              onClick={dismissLocalDraft}
              className="rounded-lg border border-amber-400/30 px-3 py-1.5 text-amber-200 hover:bg-amber-500/10"
            >
              Discard
            </button>
          </div>
        </div>
      )}

      {/* Organized Editor Section Tabs */}
      <div
        role="tablist"
        aria-label="Project editor sections"
        className="mb-6 flex flex-wrap gap-1.5 rounded-xl border border-white/[0.08] bg-[#111117] p-1.5"
      >
        {EDITOR_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          const hasErr = Boolean(tabErrors[tab.id]);
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`relative inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                active
                  ? 'bg-[#ff5c00] text-white'
                  : 'text-zinc-400 hover:bg-white/[0.05] hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
              {tab.id === 'theme' && (
                <span
                  className="h-2.5 w-2.5 rounded-full border border-white/40"
                  style={{ backgroundColor: resolvedTheme.primary }}
                />
              )}
              {hasErr && (
                <span
                  className="h-2 w-2 rounded-full bg-red-400"
                  title="This section has validation errors"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Overview & Links */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <AdminCard title="Core Project Details" subtitle="Primary title, URL slug, categorization, and concise summary shown on cards.">
            <div className="grid gap-5 sm:grid-cols-2">
              <AdminField label="Project Title" htmlFor="p-title" required error={errors.title?.message}>
                <input
                  id="p-title"
                  placeholder="e.g. Luman AI"
                  className={adminInputClass}
                  {...form.register('title', {
                    onChange: (e) => {
                      if (!isEditing) {
                        form.setValue('slug', slugify(e.target.value), { shouldDirty: true });
                      }
                    },
                  })}
                />
              </AdminField>

              <AdminField
                label="URL Slug"
                htmlFor="p-slug"
                required
                error={errors.slug?.message}
                hint={`Public URL: /projects/${watchedSlug || 'your-project-slug'}`}
              >
                <input id="p-slug" className={`${adminInputClass} font-mono`} {...form.register('slug')} />
              </AdminField>

              <AdminField label="Category" htmlFor="p-category" required error={errors.category?.message}>
                <input
                  id="p-category"
                  className={adminInputClass}
                  {...form.register('category')}
                  placeholder="AI & EdTech, Full-Stack Web, Systems"
                />
              </AdminField>

              <AdminField label="Project Type" htmlFor="p-type">
                <select id="p-type" className={adminInputClass} {...form.register('projectType')}>
                  <option value="Individual" className="bg-[#14141c]">Individual</option>
                  <option value="Group" className="bg-[#14141c]">Group</option>
                </select>
              </AdminField>

              <AdminField label="Completion Date (YYYY-MM)" htmlFor="p-date">
                <input id="p-date" className={adminInputClass} {...form.register('completionDate')} placeholder="2026-08" />
              </AdminField>

              <AdminField label="Display Priority" htmlFor="p-priority" hint="Lower numbers appear first on /projects and the homepage.">
                <input id="p-priority" type="number" className={adminInputClass} {...form.register('displayPriority')} />
              </AdminField>
            </div>

            <div className="mt-5">
              <AdminField
                label="Short Summary"
                htmlFor="p-short"
                required
                error={errors.shortDescription?.message}
                hint={`${(watchedShortDesc || '').length} / 400 characters — shown on portfolio project cards and social previews.`}
              >
                <textarea id="p-short" rows={3} className={adminInputClass} {...form.register('shortDescription')} />
              </AdminField>
            </div>
          </AdminCard>

          <AdminCard title="External Project Links" subtitle="Unavailable links are automatically hidden on the public portfolio.">
            <div className="grid gap-5 sm:grid-cols-2">
              <AdminField label="GitHub Repository URL" htmlFor="p-gh" error={errors.githubUrl?.message}>
                <input
                  id="p-gh"
                  className={adminInputClass}
                  {...form.register('githubUrl')}
                  placeholder="https://github.com/username/repository"
                />
              </AdminField>
              <AdminField label="Live Demo URL" htmlFor="p-demo" error={errors.liveDemoUrl?.message}>
                <input
                  id="p-demo"
                  className={adminInputClass}
                  {...form.register('liveDemoUrl')}
                  placeholder="https://your-live-project.com"
                />
              </AdminField>
            </div>
          </AdminCard>

          <AdminCard title="Visibility & Showcase Placement">
            <div className="grid gap-4 sm:grid-cols-2">
              <AdminToggle
                id="p-featured"
                label="Featured on Homepage"
                description="Highlight this project in the interactive homepage showcase carousel."
                checked={form.watch('isFeatured')}
                onChange={(v) => form.setValue('isFeatured', v, { shouldDirty: true })}
              />
              <AdminToggle
                id="p-published"
                label="Published Publicly"
                description="Uncheck to keep this project hidden as an internal draft."
                checked={form.watch('isPublished')}
                onChange={(v) => form.setValue('isPublished', v, { shouldDirty: true })}
              />
            </div>
          </AdminCard>
        </div>
      )}

      {/* TAB 2: Rich Text Project Description */}
      {activeTab === 'description' && (
        <AdminCard
          title="Project Case Study Description"
          subtitle="Format headings, highlights, lists, code blocks, links, and inline screenshots with live preview."
        >
          {errors.fullDescription && (
            <p role="alert" className="mb-3 text-xs font-medium text-red-400">
              {errors.fullDescription.message}
            </p>
          )}
          <RichTextEditor
            id="p-full-rich"
            value={watchedFullDesc || ''}
            onChange={(html) => {
              form.setValue('fullDescription', html, { shouldDirty: true });
            }}
            imageBucketId={APPWRITE_CONFIG.buckets.projectScreenshots}
            previewThemeVars={previewThemeVars}
            previewVariant="project"
          />
        </AdminCard>
      )}

      {/* TAB 3: Media & Gallery */}
      {activeTab === 'media' && (
        <div className="space-y-6">
          <AdminCard
            title="Primary Project Thumbnail"
            subtitle="Displayed on project cards, homepage featured carousel, and the top of the project detail page."
          >
            <FileUploadField
              bucketId={APPWRITE_CONFIG.buckets.projectThumbnails}
              fileId={thumbnailFileId}
              previewSize="lg"
              onUploaded={(fid) => {
                setThumbnailFileId(fid);
                setHasUnsavedExtras(true);
              }}
              onRemove={() => {
                setThumbnailFileId('');
                setHasUnsavedExtras(true);
              }}
              hint="Recommended 16:9 or 16:10 high-resolution PNG, JPG, or WebP. Automatically compressed before upload."
            />
          </AdminCard>

          <AdminCard
            title={`Project Screenshots Gallery (${screenshotFileIds.length})`}
            subtitle="Displayed prominently at the top of the project detail page directly below the title."
          >
            <input
              ref={shotInputRef}
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp,image/avif"
              onChange={(e) => {
                uploadScreenshotFiles(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />

            {/* Drag-and-drop Upload Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (!uploadingShots) setDragShotActive(true);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setDragShotActive(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragShotActive(false);
                if (!uploadingShots && e.dataTransfer?.files?.length) {
                  uploadScreenshotFiles(e.dataTransfer.files);
                }
              }}
              className={`rounded-xl border border-dashed p-6 text-center transition-colors ${
                dragShotActive
                  ? 'border-[#ff5c00] bg-[#ff5c00]/10'
                  : 'border-white/15 bg-[#14141c] hover:border-white/25'
              }`}
            >
              <button
                type="button"
                onClick={() => shotInputRef.current?.click()}
                disabled={uploadingShots}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1d1d28] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#ff5c00] disabled:opacity-60"
              >
                {uploadingShots ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                <span>{uploadingShots ? 'Uploading screenshots...' : 'Upload Screenshots'}</span>
              </button>
              <p className="mt-2 text-xs text-zinc-400">
                Or drag and drop multiple images here (PNG, JPG, WebP, AVIF)
              </p>
            </div>

            {screenshotFileIds.length > 0 && (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {screenshotFileIds.map((fid, idx) => (
                  <div
                    key={fid}
                    className="group overflow-hidden rounded-xl border border-white/10 bg-[#14141c]"
                  >
                    <div className="relative aspect-[16/10] bg-[#0b0b10]">
                      <img
                        src={storageService.getFileViewUrl(APPWRITE_CONFIG.buckets.projectScreenshots, fid)}
                        alt={`Project screenshot ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute left-2.5 top-2.5 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[10px] text-zinc-200">
                        #{idx + 1}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 px-3 py-2">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveScreenshot(idx, -1)}
                          aria-label="Move screenshot earlier"
                          className="rounded border border-white/10 bg-[#1a1a24] p-1 text-zinc-300 hover:border-white/25 hover:text-white disabled:opacity-30"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === screenshotFileIds.length - 1}
                          onClick={() => moveScreenshot(idx, 1)}
                          aria-label="Move screenshot later"
                          className="rounded border border-white/10 bg-[#1a1a24] p-1 text-zinc-300 hover:border-white/25 hover:text-white disabled:opacity-30"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveScreenshot(fid)}
                        className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-red-300 hover:bg-red-950/50"
                      >
                        <X className="h-3 w-3" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </AdminCard>
        </div>
      )}

      {/* TAB 4: Technologies & Architecture */}
      {activeTab === 'tech' && (
        <div className="space-y-6">
          <AdminCard
            title="Technology Stack"
            subtitle="Pick directly from your Admin Skills library (inherits icons automatically) or add custom tools."
          >
            <SkillTechPicker
              id="p-techs"
              label="Selected Technologies"
              skills={skills}
              categories={skillCategories}
              value={selectedTechnologies}
              onChange={handleTechnologiesChange}
              hint="Every selected technology is displayed on both the project card and the case study detail page."
            />
          </AdminCard>

          <AdminCard
            title="Features & Responsibilities"
            subtitle="Structured bullet highlights shown alongside the rich-text narrative."
          >
            <div className="grid gap-5 md:grid-cols-2">
              <AdminField label="Key Features (one per line)" htmlFor="p-features">
                <textarea id="p-features" rows={6} className={adminInputClass} {...form.register('keyFeaturesText')} />
              </AdminField>
              <AdminField label="My Responsibilities (one per line)" htmlFor="p-resp">
                <textarea id="p-resp" rows={6} className={adminInputClass} {...form.register('responsibilitiesText')} />
              </AdminField>
            </div>
          </AdminCard>

          <AdminCard
            title="Engineering Challenges & Solutions"
            subtitle="Highlight technical trade-offs, scalability decisions, and how key challenges were solved."
          >
            <div className="grid gap-5 md:grid-cols-2">
              <AdminField label="Technical Challenges" htmlFor="p-chal">
                <textarea id="p-chal" rows={5} className={adminInputClass} {...form.register('technicalChallenges')} />
              </AdminField>
              <AdminField label="Solutions Implemented" htmlFor="p-sol">
                <textarea id="p-sol" rows={5} className={adminInputClass} {...form.register('solutionsImplemented')} />
              </AdminField>
            </div>
          </AdminCard>
        </div>
      )}

      {/* TAB 5: Theme & Appearance */}
      {activeTab === 'theme' && (
        <AdminCard
          title="Project Theme Configuration"
          subtitle="Select a predefined palette or customize individual colors. Saved permanently with this project in Appwrite."
        >
          <ProjectThemeEditor
            value={themeInput}
            onChange={handleThemeChange}
            thumbnailUrl={thumbnailUrl}
            projectTitle={watchedTitle || 'Untitled Project'}
            projectCategory={watchedCategory || 'Engineering'}
            shortDescription={watchedShortDesc || 'Preview of your project card and detail page styling.'}
          />
        </AdminCard>
      )}

      {/* TAB 6: SEO */}
      {activeTab === 'seo' && (
        <AdminCard
          title="Search Engine & Social Metadata"
          subtitle="Optional custom SEO overrides for this project's case study page."
        >
          <div className="space-y-5">
            <AdminField
              label="SEO Title Override"
              htmlFor="p-seo-t"
              error={errors.seoTitle?.message}
              hint="Defaults to '<Project Title> — Case Study' when left blank."
            >
              <input id="p-seo-t" className={adminInputClass} {...form.register('seoTitle')} />
            </AdminField>

            <AdminField
              label="SEO Meta Description Override"
              htmlFor="p-seo-d"
              error={errors.seoDescription?.message}
              hint="Defaults to your Short Summary when left blank (120–160 characters ideal)."
            >
              <textarea id="p-seo-d" rows={3} className={adminInputClass} {...form.register('seoDescription')} />
            </AdminField>

            {/* Live Search Snippet Preview */}
            <div className="rounded-xl border border-white/[0.08] bg-[#0e0e14] p-4">
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Search Result Preview
              </p>
              <p className="text-xs text-emerald-400">
                https://mj-portfolio.appwrite.network/projects/{watchedSlug || 'project-slug'}
              </p>
              <p className="mt-1 text-base font-medium text-sky-400">
                {watchedSeoTitle || `${watchedTitle || 'Project Title'} — Case Study`}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                {watchedSeoDesc || watchedShortDesc || 'Your project summary will appear here in search results.'}
              </p>
            </div>
          </div>
        </AdminCard>
      )}

      {/* Live Full-Page Project Preview Modal */}
      <AdminModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title={`Live Preview: ${watchedTitle || 'Untitled Project'}`}
        maxWidth="max-w-4xl"
      >
        <div
          className="project-detail-themed overflow-hidden rounded-2xl p-6"
          style={{
            ...previewThemeVars,
            backgroundColor: 'var(--pt-bg)',
            color: 'var(--pt-text)',
          }}
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs">
              <span
                className="rounded-full px-3 py-1 font-semibold"
                style={{
                  backgroundColor: 'rgba(var(--pt-primary-rgb), 0.16)',
                  border: '1px solid rgba(var(--pt-primary-rgb), 0.45)',
                  color: 'var(--pt-secondary)',
                }}
              >
                {watchedCategory || 'Category'}
              </span>
              {watchedPublished && watchedSlug && (
                <a
                  href={`/projects/${watchedSlug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs underline"
                  style={{ color: 'var(--pt-secondary)' }}
                >
                  <span>Open Live Route</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
            <AdminBadge variant={watchedPublished ? 'green' : 'amber'}>
              {watchedPublished ? 'Published' : 'Draft Preview'}
            </AdminBadge>
          </div>

          <h2 className="text-2xl font-bold sm:text-3xl" style={{ color: 'var(--pt-text)' }}>
            {watchedTitle || 'Untitled Project'}
          </h2>
          <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--pt-text-muted)' }}>
            {watchedShortDesc}
          </p>

          {thumbnailUrl && (
            <div
              className="mt-5 overflow-hidden rounded-xl"
              style={{ border: '1px solid rgba(var(--pt-accent-rgb), 0.35)' }}
            >
              <img src={thumbnailUrl} alt={watchedTitle} className="aspect-[16/9] w-full object-cover" />
            </div>
          )}

          {selectedTechnologies.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {selectedTechnologies.map((tech) => {
                const meta = getSkillMeta(skillMap, tech);
                return (
                  <TechBadge
                    key={tech}
                    name={tech}
                    iconKey={meta?.iconKey}
                    iconUrl={meta?.iconUrl}
                    categorySlug={meta?.categorySlug}
                    className="project-tech-chip rounded-lg"
                  />
                );
              })}
            </div>
          )}

          {watchedFullDesc && (
            <div
              className="mt-6 rounded-xl p-5"
              style={{
                backgroundColor: 'var(--pt-surface)',
                border: '1px solid var(--pt-border)',
              }}
            >
              <RichTextContent content={watchedFullDesc} variant="project" />
            </div>
          )}

          {parseListInput(form.watch('keyFeaturesText'), '\n').length > 0 && (
            <div
              className="mt-5 rounded-xl p-5"
              style={{
                backgroundColor: 'var(--pt-surface)',
                border: '1px solid var(--pt-border)',
              }}
            >
              <h3 className="text-sm font-semibold" style={{ color: 'var(--pt-text)' }}>
                Key Features
              </h3>
              <ul className="mt-3 space-y-2 text-xs" style={{ color: 'var(--pt-text-muted)' }}>
                {parseListInput(form.watch('keyFeaturesText'), '\n').map((feat, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: 'var(--pt-primary)' }} />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </AdminModal>

      {/* Unsaved Changes Confirmation Dialog */}
      <ConfirmDialog
        open={leaveConfirmOpen}
        variant="warning"
        title="Discard Unsaved Changes?"
        message="You have unsaved changes in this project. Leaving now will discard your unsubmitted edits."
        confirmLabel="Leave Without Saving"
        onConfirm={() => {
          try {
            window.sessionStorage.removeItem(draftStorageKey);
          } catch {
            // Ignore
          }
          setLeaveConfirmOpen(false);
          navigate('/admin/projects');
        }}
        onCancel={() => setLeaveConfirmOpen(false)}
      />
    </div>
  );
}
