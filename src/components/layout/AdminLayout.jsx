import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  UserCircle,
  Palette,
  FileText,
  Cpu,
  FolderKanban,
  Briefcase,
  GraduationCap,
  Award,
  BookOpen,
  Inbox,
  Share2,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
  RefreshCw,
  Plus,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { SeoHead } from '@/components/common/SeoHead';

const ADMIN_NAV_GROUPS = [
  {
    heading: 'Overview',
    items: [
      { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    ],
  },
  {
    heading: 'Content Management',
    items: [
      { label: 'Projects', to: '/admin/projects', icon: FolderKanban },
      { label: 'Skills & Technologies', to: '/admin/skills', icon: Cpu },
      { label: 'Experience', to: '/admin/experience', icon: Briefcase },
      { label: 'Education', to: '/admin/education', icon: GraduationCap },
      { label: 'Certifications', to: '/admin/certifications', icon: Award },
      { label: 'About Me', to: '/admin/about', icon: FileText },
      { label: 'Blog Articles', to: '/admin/blog', icon: BookOpen },
    ],
  },
  {
    heading: 'Contact & Identity',
    items: [
      { label: 'Contact Information', to: '/admin/profile', icon: UserCircle },
      { label: 'Messages Inbox', to: '/admin/messages', icon: Inbox },
      { label: 'Social Links', to: '/admin/social-links', icon: Share2 },
    ],
  },
  {
    heading: 'Appearance & System',
    items: [
      { label: 'Website Appearance', to: '/admin/hero', icon: Palette },
      { label: 'Settings', to: '/admin/settings', icon: Settings },
    ],
  },
];

const FLAT_NAV_ITEMS = ADMIN_NAV_GROUPS.flatMap((g) => g.items);

export function AdminLayout({ children }) {
  const { admin, logout } = useAuth();
  const { refresh } = usePortfolio();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  const handleLogout = async () => {
    await logout();
    toast.success('Signed out safely');
    navigate('/admin/login', { replace: true });
  };

  const handleRefreshPublic = async () => {
    await refresh();
    toast.success('Public portfolio cache synced');
  };

  const currentNavItem = FLAT_NAV_ITEMS.find((item) => location.pathname.startsWith(item.to));
  const currentSectionLabel = location.pathname.startsWith('/admin/projects/new')
    ? 'Projects / New Project'
    : location.pathname.match(/^\/admin\/projects\/[^/]+\/edit/)
      ? 'Projects / Edit Project'
      : currentNavItem?.label || 'Admin Studio';

  return (
    <div className="flex min-h-screen bg-[#0b0b0f] text-zinc-100">
      <SeoHead overrides={{ title: 'Admin Studio | MJ Portfolio', noIndex: true }} />

      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Persistent SaaS Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-white/[0.08] bg-[#0f0f15] transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/[0.08] px-5">
          <Link to="/admin/dashboard" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#ff5c00] font-['Sora'] text-xs font-bold text-white">
              MJ
            </span>
            <div>
              <p className="text-sm font-semibold leading-tight text-white">Portfolio CMS</p>
              <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">Admin Studio</p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav aria-label="Admin Navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {ADMIN_NAV_GROUPS.map((group) => (
            <div key={group.heading}>
              <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500">
                {group.heading}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${
                          isActive
                            ? 'bg-[#ff5c00]/15 text-[#ff8a47] ring-1 ring-inset ring-[#ff5c00]/30'
                            : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-white/[0.08] p-3">
          <div className="rounded-xl border border-white/[0.06] bg-[#14141c] p-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-xs font-semibold text-white">
                {(admin?.name || admin?.email || 'A').slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">{admin?.name || 'Administrator'}</p>
                <p className="truncate text-[11px] text-zinc-400">{admin?.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#1a1a24] py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-red-500/40 hover:bg-red-950/40 hover:text-red-200"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Minimalist Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0b0b0f]/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar navigation"
              className="shrink-0 rounded-lg border border-white/10 bg-[#14141c] p-2 text-zinc-300 hover:border-[#ff5c00]/50 hover:text-white lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-xs">
              <span className="hidden text-zinc-500 sm:inline">Admin</span>
              <span className="hidden text-zinc-600 sm:inline">/</span>
              <span className="truncate font-semibold text-zinc-100">{currentSectionLabel}</span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/admin/projects/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#ff5c00] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#e65300]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">New Project</span>
            </Link>

            <button
              type="button"
              onClick={handleRefreshPublic}
              aria-label="Sync Cache"
              title="Refresh public portfolio cache"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#14141c] px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-white/25 hover:text-white sm:px-3"
            >
              <RefreshCw className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
              <span className="hidden md:inline">Sync</span>
            </button>

            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#14141c] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#ff5c00]/50 hover:text-white"
            >
              <span className="whitespace-nowrap">Live Site</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#ff8a47]" aria-hidden="true" />
            </a>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-7xl">
            {children ?? <Outlet />}
          </div>
        </main>
      </div>
    </div>
  );
}
