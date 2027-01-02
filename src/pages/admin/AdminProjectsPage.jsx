import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpDown,
  Calendar,
  Edit2,
  ExternalLink,
  FolderKanban,
  Layers,
  Palette,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Query } from 'appwrite';
import { portfolioService } from '@/services/appwrite/portfolioService';
import { storageService } from '@/services/appwrite/storageService';
import { APPWRITE_CONFIG } from '@/services/appwrite/config';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { getSafeErrorMessage } from '@/utils/security';
import { formatFullDate } from '@/utils/formatters';
import { resolveProjectTheme } from '@/utils/projectTheme';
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
  AdminEmptyState,
  AdminLoadingState,
  AdminPageHeader,
  ConfirmDialog,
  adminInputClass,
} from '@/components/admin/AdminUI';

export default function AdminProjectsPage() {
  const { refresh } = usePortfolio();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'published' | 'draft'
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selectedTechFilter, setSelectedTechFilter] = useState('all');
  const [sortBy, setSortBy] = useState('priority'); // 'priority' | 'updated' | 'title'
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadItems = async () => {
    setLoading(true);
    try {
      const [projRes, skillsRes] = await Promise.all([
        portfolioService.listAdminCollection('projects', [
          Query.orderAsc('displayPriority'),
          Query.limit(100),
        ]),
        portfolioService
          .listAdminCollection('skills', [Query.orderAsc('displayOrder'), Query.limit(150)])
          .catch(() => ({ documents: [] })),
      ]);
      setItems(projRes.documents);
      setSkills(skillsRes.documents);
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

  const categories = useMemo(
    () => Array.from(new Set(items.map((p) => p.category).filter(Boolean))).sort(),
    [items],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((p) => {
      if (statusFilter === 'published' && !p.isPublished) return false;
      if (statusFilter === 'draft' && p.isPublished) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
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
        p.shortDescription?.toLowerCase().includes(q) ||
        (p.technologies || []).some((t) => t.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'updated') {
        return Date.parse(b.$updatedAt || 0) - Date.parse(a.$updatedAt || 0);
      }
      if (sortBy === 'title') {
        return String(a.title || '').localeCompare(String(b.title || ''));
      }
      return (a.displayPriority ?? 999) - (b.displayPriority ?? 999);
    });
  }, [items, search, statusFilter, categoryFilter, selectedTechFilter, sortBy]);

  const hasActiveFilters =
    search.trim() !== '' ||
    statusFilter !== 'all' ||
    categoryFilter !== 'all' ||
    selectedTechFilter !== 'all';

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setCategoryFilter('all');
    setSelectedTechFilter('all');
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
      toast.success('Project deleted permanently');
      setDeleteTarget(null);
      await loadItems();
      await refresh();
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Unable to delete project'));
    } finally {
      setDeleting(false);
    }
  };

  const publishedCount = items.filter((p) => p.isPublished).length;
  const draftCount = Math.max(0, items.length - publishedCount);

  return (
    <div>
      <AdminPageHeader
        eyebrow="Content Management"
        title="Projects"
        description="Manage portfolio case studies, rich-text narratives, media galleries, and custom per-project themes."
        actions={
          <Link
            to="/admin/projects/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff5c00] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#e65300]"
          >
            <Plus className="h-4 w-4" />
            <span>Add Project</span>
          </Link>
        }
      />

      {/* Filter, Search & Sort Controls */}
      <div className="mb-5 space-y-3 rounded-xl border border-white/[0.08] bg-[#111117] p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects by title, category, or technology..."
              aria-label="Search projects"
              className={`${adminInputClass} pl-10`}
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className={adminInputClass}
            >
              <option value="all" className="bg-[#14141c]">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat} className="bg-[#14141c]">
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <div className="relative">
              <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <select
                aria-label="Sort projects"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className={`${adminInputClass} pl-9`}
              >
                <option value="priority" className="bg-[#14141c]">Sort: Display Priority</option>
                <option value="updated" className="bg-[#14141c]">Sort: Last Updated</option>
                <option value="title" className="bg-[#14141c]">Sort: Title (A–Z)</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: `All (${items.length})` },
              { id: 'published', label: `Published (${publishedCount})` },
              { id: 'draft', label: `Drafts (${draftCount})` },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  statusFilter === st.id
                    ? 'bg-white text-black'
                    : 'border border-white/10 bg-[#16161f] text-zinc-400 hover:text-white'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#ff8a47] hover:text-[#ff5c00]"
            >
              <X className="h-3.5 w-3.5" />
              <span>Reset filters ({filtered.length} of {items.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* All Technologies Used Across Projects Overview & Quick Filter */}
      {!loading && allProjectTechnologies.length > 0 && (
        <section
          aria-label="All technologies used in projects"
          className="mb-6 rounded-xl border border-white/[0.08] bg-[#111117] p-4"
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
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-medium transition-colors ${
                selectedTechFilter === 'all'
                  ? 'border-[#ff5c00] bg-[#ff5c00] text-white'
                  : 'border-white/10 bg-[#16161f] text-zinc-300 hover:border-white/25 hover:text-white'
              }`}
            >
              <span>All Projects</span>
              <span className="rounded bg-black/25 px-1.5 py-0.5 text-[10px] leading-none">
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
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-medium transition-all ${
                    isActive
                      ? 'border-[#ff5c00] bg-[#ff5c00]/20 text-white'
                      : 'border-white/10 bg-[#16161f] text-zinc-200 hover:border-[#ff5c00]/45 hover:text-white'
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
                  <span className="rounded bg-white/[0.08] px-1.5 py-0.5 text-[10px] leading-none text-zinc-300">
                    {tech.count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Visual Thumbnail Card Grid */}
      {loading ? (
        <AdminLoadingState label="Loading projects..." />
      ) : filtered.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((proj) => {
            const projTechs = dedupeTechnologies(proj.technologies || []);
            const theme = resolveProjectTheme(proj);
            const thumbUrl = proj.thumbnailFileId
              ? storageService.getFileViewUrl(APPWRITE_CONFIG.buckets.projectThumbnails, proj.thumbnailFileId)
              : '';
            const editPath = `/admin/projects/${proj.$id}/edit`;

            return (
              <article
                key={proj.$id}
                className="group flex flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#111117] transition-all hover:border-white/20"
              >
                {/* Clickable Large Thumbnail Area */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(editPath)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      navigate(editPath);
                    }
                  }}
                  aria-label={`Edit ${proj.title}`}
                  className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden border-b border-white/[0.06] bg-[#0c0c11]"
                >
                  {thumbUrl ? (
                    <img
                      src={thumbUrl}
                      alt={proj.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-zinc-500">
                      <FolderKanban className="h-7 w-7 opacity-40" />
                      <span className="text-xs">No thumbnail uploaded</span>
                    </div>
                  )}

                  {/* Top Badges */}
                  <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
                    <AdminBadge variant={proj.isPublished ? 'green' : 'amber'}>
                      {proj.isPublished ? 'Published' : 'Draft'}
                    </AdminBadge>
                    {proj.isFeatured && (
                      <AdminBadge variant="orange">
                        <Star className="mr-1 h-2.5 w-2.5 fill-current" />
                        Featured
                      </AdminBadge>
                    )}
                  </div>

                  {/* Theme Swatch Pill */}
                  <div
                    title={`Theme: Primary ${theme.primary}, Surface ${theme.surface}`}
                    className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/75 px-2.5 py-1 text-[10px] font-medium text-zinc-200 backdrop-blur-md"
                  >
                    <Palette className="h-3 w-3 text-zinc-400" />
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-white/30"
                      style={{ backgroundColor: theme.primary }}
                    />
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-white/30"
                      style={{ backgroundColor: theme.secondary }}
                    />
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-white/30"
                      style={{ backgroundColor: theme.surface }}
                    />
                  </div>
                </div>

                {/* Card Body */}
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                    <span className="font-medium text-zinc-300">{proj.category}</span>
                    <span className="font-mono text-zinc-500">Priority #{proj.displayPriority ?? 0}</span>
                  </div>

                  <Link to={editPath} className="mt-1.5 block">
                    <h2 className="text-base font-semibold text-white transition-colors group-hover:text-[#ff8a47]">
                      {proj.title}
                    </h2>
                  </Link>

                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                    {proj.shortDescription}
                  </p>

                  {projTechs.length > 0 && (
                    <div
                      className="mt-3.5 flex flex-wrap gap-1.5"
                      aria-label={`${proj.title} technologies`}
                    >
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

                  {/* Footer Metadata & Clear Actions */}
                  <div className="mt-auto pt-4">
                    <div className="mb-3 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3 text-[11px] text-zinc-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        Updated {proj.$updatedAt ? formatFullDate(proj.$updatedAt) : 'recently'}
                      </span>
                      <span className="truncate font-mono">/projects/{proj.slug}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        to={editPath}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/12 bg-[#181822] px-3 py-2 text-xs font-medium text-white transition-colors hover:border-[#ff5c00] hover:bg-[#1e1e2b]"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </Link>

                      {proj.isPublished && proj.slug && (
                        <a
                          href={`/projects/${proj.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#15151e] px-3 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-white/25 hover:text-white"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>Preview</span>
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => setDeleteTarget(proj)}
                        aria-label={`Delete ${proj.title}`}
                        className="inline-flex items-center justify-center rounded-lg border border-red-500/25 bg-red-950/30 p-2 text-red-300 transition-colors hover:bg-red-950/60"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <AdminEmptyState
          icon={FolderKanban}
          title={hasActiveFilters ? 'No matching projects' : 'No projects yet'}
          description={
            hasActiveFilters
              ? 'Try clearing your search or filter criteria.'
              : 'Create your first portfolio project with rich descriptions, galleries, and custom themes.'
          }
          action={
            hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-lg border border-white/12 bg-[#181822] px-4 py-2 text-xs font-medium text-white hover:border-[#ff5c00]"
              >
                Reset Filters
              </button>
            ) : (
              <Link
                to="/admin/projects/new"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff5c00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e65300]"
              >
                <Plus className="h-4 w-4" />
                <span>Create First Project</span>
              </Link>
            )
          }
        />
      )}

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
