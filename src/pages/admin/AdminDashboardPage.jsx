import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Cpu,
  ExternalLink,
  FileEdit,
  FolderKanban,
  GraduationCap,
  Inbox,
  Palette,
  Plus,
  RefreshCw,
  Settings,
  UserCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { portfolioService } from '@/services/appwrite/portfolioService';
import { storageService } from '@/services/appwrite/storageService';
import { APPWRITE_CONFIG } from '@/services/appwrite/config';
import { resolveProjectTheme } from '@/utils/projectTheme';
import { AdminBadge, AdminCard, AdminLoadingState, AdminPageHeader } from '@/components/admin/AdminUI';
import { formatFullDate } from '@/utils/formatters';
import { getSafeErrorMessage } from '@/utils/security';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadStats = async () => {
    setLoading(true);
    try {
      const res = await portfolioService.fetchAdminDashboardStats();
      setStats(res);
    } catch (err) {
      toast.error(getSafeErrorMessage(err, 'Failed to load dashboard overview.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const primaryKpis = stats
    ? [
        {
          label: 'Total Projects',
          value: stats.counts.projects,
          sub: 'All portfolio case studies',
          icon: FolderKanban,
          to: '/admin/projects',
          accent: 'text-[#ff8a47] bg-[#ff5c00]/12 border-[#ff5c00]/25',
        },
        {
          label: 'Published Projects',
          value: stats.counts.publishedProjects,
          sub: 'Live on public showcase',
          icon: CheckCircle2,
          to: '/admin/projects',
          accent: 'text-emerald-400 bg-emerald-500/12 border-emerald-500/25',
        },
        {
          label: 'Draft Projects',
          value: stats.counts.draftProjects ?? Math.max(0, stats.counts.projects - stats.counts.publishedProjects),
          sub: 'Work in progress',
          icon: FileEdit,
          to: '/admin/projects',
          accent: 'text-amber-400 bg-amber-500/12 border-amber-500/25',
        },
        {
          label: 'Total Certificates',
          value: stats.counts.certifications,
          sub: 'Certifications & awards',
          icon: Award,
          to: '/admin/certifications',
          accent: 'text-sky-400 bg-sky-500/12 border-sky-500/25',
        },
      ]
    : [];

  const secondaryKpis = stats
    ? [
        { label: 'Skills & Tech', value: stats.counts.skills, icon: Cpu, to: '/admin/skills' },
        { label: 'Experience', value: stats.counts.experience, icon: Briefcase, to: '/admin/experience' },
        { label: 'Education', value: stats.counts.education, icon: GraduationCap, to: '/admin/education' },
        { label: 'Blog Articles', value: stats.counts.blogPosts, icon: BookOpen, to: '/admin/blog' },
        {
          label: 'Messages',
          value: stats.counts.messages,
          badge: stats.counts.unreadMessages > 0 ? `${stats.counts.unreadMessages} unread` : null,
          icon: Inbox,
          to: '/admin/messages',
        },
      ]
    : [];

  return (
    <div>
      <AdminPageHeader
        eyebrow="Portfolio CMS"
        title="Dashboard Overview"
        description="Track published projects, drafts, certificates, recent edits, and visitor inquiries in one place."
        actions={
          <>
            <button
              type="button"
              onClick={loadStats}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#14141c] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-white/25 hover:text-white"
            >
              <RefreshCw className="h-3.5 w-3.5 text-zinc-400" />
              <span>Refresh</span>
            </button>
            <Link
              to="/admin/projects/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff5c00] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#e65300]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Project</span>
            </Link>
          </>
        }
      />

      {loading ? (
        <AdminLoadingState label="Loading live Appwrite metrics..." />
      ) : !stats ? (
        <AdminCard title="Unable to fetch metrics">
          <p className="text-sm text-zinc-400">Check your Appwrite collection setup and permissions, then refresh.</p>
        </AdminCard>
      ) : (
        <div className="space-y-6">
          {/* Primary KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {primaryKpis.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.label}
                  to={card.to}
                  className="group flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#111117] p-5 transition-colors hover:border-white/20"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-zinc-400">{card.label}</span>
                    <span className={`flex h-8 w-8 items-center justify-center rounded-lg border ${card.accent}`}>
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>
                  <div className="mt-4">
                    <p className="font-['Sora'] text-3xl font-bold tabular-nums text-white">{card.value}</p>
                    <p className="mt-1 text-xs text-zinc-500">{card.sub}</p>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Secondary Module Counters */}
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            {secondaryKpis.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#111117] px-4 py-3.5 transition-colors hover:border-white/20"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-zinc-300">{item.label}</p>
                      {item.badge && <p className="text-[10px] font-semibold text-[#ff8a47]">{item.badge}</p>}
                    </div>
                  </div>
                  <span className="font-['Sora'] text-lg font-bold tabular-nums text-white">{item.value}</span>
                </Link>
              );
            })}
          </div>

          {/* Quick Actions */}
          <AdminCard title="Quick Actions" subtitle="Jump straight into creating or updating portfolio content.">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  label: 'Create New Project',
                  desc: 'Add case study, rich text, media & theme',
                  to: '/admin/projects/new',
                  icon: Plus,
                },
                {
                  label: 'Manage Projects',
                  desc: 'Edit, preview, sort, or publish projects',
                  to: '/admin/projects',
                  icon: FolderKanban,
                },
                {
                  label: 'Skills & Technologies',
                  desc: 'Organize stack icons & categories',
                  to: '/admin/skills',
                  icon: Cpu,
                },
                {
                  label: 'Contact Info & Resume',
                  desc: 'Update email, bio, avatar & CV PDF',
                  to: '/admin/profile',
                  icon: UserCircle,
                },
                {
                  label: 'Website Appearance',
                  desc: 'Hero display, portrait & headlines',
                  to: '/admin/hero',
                  icon: Palette,
                },
                {
                  label: 'Settings & SEO',
                  desc: 'Toggle sections and configure metadata',
                  to: '/admin/settings',
                  icon: Settings,
                },
              ].map((action) => {
                const Icon = action.icon;
                return (
                  <Link
                    key={action.to + action.label}
                    to={action.to}
                    className="group flex items-start gap-3 rounded-xl border border-white/[0.07] bg-[#15151e] p-3.5 transition-colors hover:border-[#ff5c00]/45 hover:bg-[#181822]"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#1c1c27] text-[#ff8a47]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-white group-hover:text-[#ff8a47]">
                        {action.label}
                      </p>
                      <p className="mt-0.5 text-[11px] text-zinc-400">{action.desc}</p>
                    </div>
                    <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:text-[#ff8a47]" />
                  </Link>
                );
              })}
            </div>
          </AdminCard>

          {/* Recent Updates & Messages */}
          <div className="grid gap-6 lg:grid-cols-12">
            <AdminCard
              title="Recent Content Updates"
              subtitle="Click any project to open it directly in the editor."
              action={
                <Link to="/admin/projects" className="text-xs font-medium text-[#ff8a47] hover:underline">
                  All Projects →
                </Link>
              }
              className="lg:col-span-7"
            >
              {stats.recentProjects.length > 0 ? (
                <div className="space-y-3">
                  {stats.recentProjects.map((proj) => {
                    const projTheme = resolveProjectTheme(proj);
                    const thumbUrl = proj.thumbnailFileId
                      ? storageService.getFileViewUrl(APPWRITE_CONFIG.buckets.projectThumbnails, proj.thumbnailFileId)
                      : '';
                    return (
                      <div
                        key={proj.$id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#15151e] p-3 transition-colors hover:border-white/15"
                      >
                        <Link
                          to={`/admin/projects/${proj.$id}/edit`}
                          className="flex min-w-0 flex-1 items-center gap-3.5"
                        >
                          {thumbUrl ? (
                            <img
                              src={thumbUrl}
                              alt={proj.title}
                              className="h-12 w-20 shrink-0 rounded-lg border border-white/10 object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-20 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#1c1c26] text-[10px] text-zinc-500">
                              No Cover
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/20"
                                style={{ backgroundColor: projTheme.primary }}
                                title={`Theme: ${projTheme.primary}`}
                              />
                              <p className="truncate text-sm font-semibold text-white">{proj.title}</p>
                            </div>
                            <p className="mt-0.5 truncate text-[11px] text-zinc-400">
                              {proj.category} · Updated {formatFullDate(proj.$updatedAt)}
                            </p>
                          </div>
                        </Link>

                        <div className="flex shrink-0 items-center gap-2">
                          <AdminBadge variant={proj.isPublished ? 'green' : 'amber'}>
                            {proj.isPublished ? 'Published' : 'Draft'}
                          </AdminBadge>
                          {proj.isPublished && proj.slug && (
                            <a
                              href={`/projects/${proj.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Preview live project"
                              aria-label={`Preview ${proj.title}`}
                              className="rounded-lg border border-white/10 bg-[#1b1b26] p-1.5 text-zinc-400 hover:border-white/25 hover:text-white"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-zinc-500">No projects recorded yet.</p>
              )}
            </AdminCard>

            <AdminCard
              title="Recent Messages"
              subtitle="Latest inquiries submitted through your portfolio."
              action={
                <Link to="/admin/messages" className="text-xs font-medium text-[#ff8a47] hover:underline">
                  Open Inbox →
                </Link>
              }
              className="lg:col-span-5"
            >
              {stats.recentMessages.length > 0 ? (
                <div className="space-y-3">
                  {stats.recentMessages.map((msg) => (
                    <Link
                      key={msg.$id}
                      to="/admin/messages"
                      className="block rounded-xl border border-white/[0.06] bg-[#15151e] p-3.5 transition-colors hover:border-white/15"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-semibold text-white">{msg.subject}</p>
                        <AdminBadge variant={(msg.status || 'unread') === 'unread' ? 'orange' : 'default'}>
                          {msg.status || 'unread'}
                        </AdminBadge>
                      </div>
                      <p className="mt-1 truncate text-[11px] text-zinc-400">
                        {msg.name} · {msg.email}
                      </p>
                      <p className="mt-1 line-clamp-1 text-[11px] text-zinc-500">{msg.message}</p>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-500">No contact inquiries yet.</p>
              )}
            </AdminCard>
          </div>
        </div>
      )}
    </div>
  );
}
