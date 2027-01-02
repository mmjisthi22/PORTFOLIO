import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { PageTransition } from '@/components/animations/PageTransition';
import { AdminRouteGuard } from '@/features/authentication/AdminRouteGuard';

// Public Pages (Home eager for fast LCP; secondary routes code-split)
import HomePage from '@/pages/public/HomePage';

const AboutPage = lazy(() => import('@/pages/public/AboutPage'));
const ProjectsPage = lazy(() => import('@/pages/public/ProjectsPage'));
const ProjectDetailPage = lazy(() => import('@/pages/public/ProjectDetailPage'));
const BlogPage = lazy(() => import('@/pages/public/BlogPage'));
const BlogDetailPage = lazy(() => import('@/pages/public/BlogDetailPage'));
const ContactPage = lazy(() => import('@/pages/public/ContactPage'));
const NotFoundPage = lazy(() => import('@/pages/public/NotFoundPage'));

// Admin Layout & Pages (completely code-split from public bundle!)
const AdminLayout = lazy(() =>
  import('@/components/layout/AdminLayout').then((m) => ({ default: m.AdminLayout })),
);
const AdminLoginPage = lazy(() => import('@/pages/admin/AdminLoginPage'));
const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage'));
const AdminProfilePage = lazy(() => import('@/pages/admin/AdminProfilePage'));
const AdminHeroPage = lazy(() => import('@/pages/admin/AdminHeroPage'));
const AdminAboutPage = lazy(() => import('@/pages/admin/AdminAboutPage'));
const AdminSkillsPage = lazy(() => import('@/pages/admin/AdminSkillsPage'));
const AdminProjectsPage = lazy(() => import('@/pages/admin/AdminProjectsPage'));
const AdminProjectEditorPage = lazy(() => import('@/pages/admin/AdminProjectEditorPage'));
const AdminExperiencePage = lazy(() => import('@/pages/admin/AdminExperiencePage'));
const AdminEducationPage = lazy(() => import('@/pages/admin/AdminEducationPage'));
const AdminCertificationsPage = lazy(() => import('@/pages/admin/AdminCertificationsPage'));
const AdminBlogPage = lazy(() => import('@/pages/admin/AdminBlogPage'));
const AdminMessagesPage = lazy(() => import('@/pages/admin/AdminMessagesPage'));
const AdminSocialLinksPage = lazy(() => import('@/pages/admin/AdminSocialLinksPage'));
const AdminSettingsPage = lazy(() => import('@/pages/admin/AdminSettingsPage'));

function getAppZoneKey(loc) {
  if (loc.pathname === '/admin/login') return 'admin-login';
  if (loc.pathname.startsWith('/admin')) return 'admin';
  return 'public';
}

function RouteLoader() {
  return (
    <div className="flex min-h-[60svh] items-center justify-center bg-[#09090b] px-4 text-zinc-400">
      <div className="flex items-center gap-3 rounded-full border border-white/10 bg-[#111116]/90 px-5 py-2.5 text-sm shadow-xl">
        <Loader2 className="h-4 w-4 animate-spin text-[#ff5c00]" aria-hidden="true" />
        <span className="font-mono text-xs uppercase tracking-[0.18em] text-zinc-300">Loading view</span>
      </div>
    </div>
  );
}

function PublicSubRoutes({ location }) {
  return (
    <Suspense fallback={<RouteLoader />}>
      <Routes location={location}>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/projects/:slug" element={<ProjectDetailPage />} />
        <Route path="/blog" element={<BlogPage />} />
        <Route path="/blog/:slug" element={<BlogDetailPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}

function AdminSubRoutes({ location }) {
  return (
    <Suspense fallback={<RouteLoader />}>
      <Routes location={location}>
        <Route path="dashboard" element={<AdminDashboardPage />} />
        <Route path="profile" element={<AdminProfilePage />} />
        <Route path="hero" element={<AdminHeroPage />} />
        <Route path="about" element={<AdminAboutPage />} />
        <Route path="skills" element={<AdminSkillsPage />} />
        <Route path="projects" element={<AdminProjectsPage />} />
        <Route path="projects/new" element={<AdminProjectEditorPage />} />
        <Route path="projects/:id/edit" element={<AdminProjectEditorPage />} />
        <Route path="experience" element={<AdminExperiencePage />} />
        <Route path="education" element={<AdminEducationPage />} />
        <Route path="certifications" element={<AdminCertificationsPage />} />
        <Route path="blog" element={<AdminBlogPage />} />
        <Route path="messages" element={<AdminMessagesPage />} />
        <Route path="social-links" element={<AdminSocialLinksPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
        <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
}

export function AppRoutes() {
  return (
    <PageTransition
      scope="all"
      variant="zone"
      getRouteKey={getAppZoneKey}
      showProgressBar
      className="min-h-[100svh]"
    >
      {(zoneLocation) => (
        <Suspense fallback={<RouteLoader />}>
          <Routes location={zoneLocation}>
            {/* Administrator Authentication (No public signup route) */}
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />

            {/* Protected Administrator Dashboard Routes */}
            <Route path="/admin/*" element={<AdminRouteGuard />}>
              <Route
                path="*"
                element={
                  <AdminLayout>
                    <PageTransition scope="admin" variant="admin" showProgressBar>
                      {(adminLocation) => <AdminSubRoutes location={adminLocation} />}
                    </PageTransition>
                  </AdminLayout>
                }
              />
            </Route>

            {/* Public Portfolio Routes */}
            <Route
              path="/*"
              element={
                <PublicLayout>
                  <PageTransition
                    scope="public"
                    variant="public"
                    showProgressBar
                    showVeil
                    className="min-h-screen"
                  >
                    {(publicLocation) => <PublicSubRoutes location={publicLocation} />}
                  </PageTransition>
                </PublicLayout>
              }
            />
          </Routes>
        </Suspense>
      )}
    </PageTransition>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
