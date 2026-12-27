import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Briefcase,
  Cpu,
  FolderKanban,
  GraduationCap,
  Inbox,
  Plus,
  RefreshCw,
  Settings,
} from 'lucide-react';
import { toast } from 'sonner';
import { portfolioService } from '@/services/appwrite/portfolioService';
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

  const statCards = stats
    ? [
        { label: 'Projects', value: stats.counts.projects, sub: `${stats.counts.publishedProjects} published`, icon: FolderKanban, to: '/admin/projects' },
        { label: 'Skills', value: stats.counts.skills, sub: 'Tech stack items', icon: Cpu, to: '/admin/skills' },
        { label: 'Experience', value: stats.counts.experience, sub: 'Timeline entries', icon: Briefcase, to: '/admin/experience' },
        { label: 'Education', value: stats.counts.education, sub: 'Academic records', icon: GraduationCap, to: '/admin/education' },
        { label: 'Certifications', value: stats.counts.certifications, sub: 'Awards & certs', icon: Award, to: '/admin/certifications' },
        { label: 'Blog Posts', value: stats.counts.blogPosts, sub: 'Technical articles', icon: BookOpen, to: '/admin/blog' },
        {
          label: 'Messages',
          value: stats.counts.messages,
          sub: `${stats.counts.unreadMessages} unread`,
          icon: Inbox,
          to: '/admin/messages',
          highlight: stats.counts.unreadMessages > 0,
        },
      ]
    : [];

  return (
    <div>
      <AdminPageHeader
        title="Dashboard Overview"
        description="Monitor portfolio metrics, review incoming messages, and jump straight to content modules."
        actions={
          <>
            <button
              type="button"
              onClick={loadStats}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#14141b] px-3.5 py-2 text-xs font-medium text-zinc-200 hover:border-[#ff5c00]"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#ff5c00]" />
              Refresh
            </button>
            <Link
              to="/admin/projects"
              className="btn-orange-pill inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              <Plus className="h-3.5 w-3.5" />
              New Project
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
          {/* Metric Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {statCards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.label}
                  to={card.to}
                  className={`group ui-card-interactive min-w-0 rounded-2xl border p-5 ${
                    card.highlight
                      ? 'border-[#ff5c00]/45 bg-[#151214]'
                      : 'border-white/[0.08] bg-[#101015] hover:border-[#ff5c00]/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-400">{card.label}</span>
                    <Icon className="h-4 w-4 text-[#ff5c00]" />
                  </div>
                  <p className="mt-3 font-['Sora'] text-3xl font-bold text-white">{card.value}</p>
                  <p className="mt-1 text-[11px] text-zinc-500">{card.sub}</p>
                </Link>
              );
            })}
          </div>

          {/* Quick Actions */}
          <AdminCard title="Quick Actions" subtitle="Jump directly to frequent portfolio management workflows.">
            <div className="flex flex-wrap gap-2.5">
              {[
                { label: 'Manage Projects', to: '/admin/projects' },
                { label: 'Edit Hero Section', to: '/admin/hero' },
                { label: 'Upload Resume / CV', to: '/admin/profile' },
                { label: 'Manage Skills', to: '/admin/skills' },
                { label: 'Write Blog Article', to: '/admin/blog' },
                { label: 'Configure SEO & Sections', to: '/admin/settings', icon: Settings },
              ].map((action) => (
                <Link
                  key={action.to}
                  to={action.to}
                  className="rounded-xl border border-white/10 bg-[#15151c] px-4 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-[#ff5c00] hover:text-white"
                >
                  {action.label}
                </Link>
              ))}
            </div>
          </AdminCard>

          {(stats.recentMessages.length > 0 || stats.recentProjects.length > 0) && (
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Recent Contact Messages */}
              {stats.recentMessages.length > 0 && (
                <AdminCard title="Recent Contact Messages" subtitle="Latest inquiries submitted through the contact form." className="min-w-0">
                  <div className="space-y-3">
                    {stats.recentMessages.map((msg) => (
                      <Link
                        key={msg.$id}
                        to="/admin/messages"
                        className="block rounded-xl border border-white/[0.06] bg-[#14141b] p-3.5 transition-colors hover:border-[#ff5c00]/40"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-xs font-semibold text-white">{msg.subject}</p>
                          <AdminBadge variant={msg.status === 'unread' ? 'orange' : 'default'}>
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
                </AdminCard>
              )}

              {/* Recent Project Updates */}
              {stats.recentProjects.length > 0 && (
                <AdminCard title="Recent Content Updates" subtitle="Most recently modified portfolio projects." className="min-w-0">
                  <div className="space-y-3">
                    {stats.recentProjects.map((proj) => (
                      <Link
                        key={proj.$id}
                        to="/admin/projects"
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#14141b] p-3.5 transition-colors hover:border-[#ff5c00]/40"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-white">{proj.title}</p>
                          <p className="mt-0.5 text-[11px] text-zinc-500">
                            {proj.category} · Updated {formatFullDate(proj.$updatedAt)}
                          </p>
                        </div>
                        <AdminBadge variant={proj.isPublished ? 'green' : 'default'}>
                          {proj.isPublished ? 'Published' : 'Draft'}
                        </AdminBadge>
                      </Link>
                    ))}
                  </div>
                </AdminCard>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

