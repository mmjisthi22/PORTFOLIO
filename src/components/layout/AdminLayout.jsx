import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  UserCircle,
  Sparkles,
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
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { usePortfolio } from '@/contexts/PortfolioContext';
import { SeoHead } from '@/components/common/SeoHead';

const ADMIN_NAV = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Profile & CV', to: '/admin/profile', icon: UserCircle },
  { label: 'Hero Section', to: '/admin/hero', icon: Sparkles },
  { label: 'About Section', to: '/admin/about', icon: FileText },
  { label: 'Skills & Stack', to: '/admin/skills', icon: Cpu },
  { label: 'Projects', to: '/admin/projects', icon: FolderKanban },
  { label: 'Experience', to: '/admin/experience', icon: Briefcase },
  { label: 'Education', to: '/admin/education', icon: GraduationCap },
  { label: 'Certifications', to: '/admin/certifications', icon: Award },
  { label: 'Blog Articles', to: '/admin/blog', icon: BookOpen },
  { label: 'Messages', to: '/admin/messages', icon: Inbox },
  { label: 'Social Links', to: '/admin/social-links', icon: Share2 },
  { label: 'Settings & SEO', to: '/admin/settings', icon: Settings },
];

export function AdminLayout({ children }) {
  const { admin, logout } = useAuth();
  const { refresh } = usePortfolio();
  const navigate = useNavigate();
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
    toast.success('Public portfolio cache refreshed');
  };

  return (
    <div className="flex min-h-screen bg-[#09090b] text-zinc-100">
      <SeoHead overrides={{ title: 'Admin Dashboard | MJ Portfolio', noIndex: true }} />

      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-white/[0.08] bg-[#0d0d11] transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/[0.08] px-5">
          <Link to="/admin/dashboard" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#ff5c00] font-['Sora'] text-sm font-bold text-white">
              MJ
            </span>
            <div>
              <p className="text-sm font-bold text-white">Admin Console</p>
              <p className="text-[10px] uppercase tracking-widest text-zinc-500">Portfolio CMS</p>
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

        <nav aria-label="Admin Navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `ui-press flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium ${
                    isActive
                      ? 'bg-[#ff5c00] text-white shadow-[0_6px_18px_-6px_rgba(255,92,0,0.75)]'
                      : 'text-zinc-400 hover:bg-white/[0.05] hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/[0.08] p-3">
          <div className="rounded-xl bg-[#14141a] p-3">
            <p className="truncate text-xs font-semibold text-white">{admin?.name || 'Administrator'}</p>
            <p className="truncate text-[11px] text-zinc-400">{admin?.email}</p>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#1c1c24] py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-red-500/40 hover:bg-red-950/40 hover:text-red-200"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-white/[0.08] bg-[#09090b]/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar navigation"
              className="shrink-0 rounded-xl border border-white/10 bg-[#121218] p-2 text-zinc-300 hover:border-[#ff5c00]/50 hover:text-white lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <p className="truncate text-xs font-medium text-zinc-400">
              <span className="hidden sm:inline">Signed in as </span>
              <span className="text-white">{admin?.email}</span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleRefreshPublic}
              aria-label="Sync Cache"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#14141a] px-2.5 py-2 text-xs font-medium text-zinc-300 hover:border-[#ff5c00]/50 hover:text-white sm:px-3 sm:py-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#ff5c00]" aria-hidden="true" />
              <span className="hidden sm:inline">Sync Cache</span>
            </button>

            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff5c00]/15 px-3 py-2 text-xs font-semibold text-[#ff8a47] transition-colors hover:bg-[#ff5c00] hover:text-white sm:py-1.5"
            >
              <span className="whitespace-nowrap">View Site</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-6xl">
            {children ?? <Outlet />}
          </div>
        </main>
      </div>
    </div>
  );
}

