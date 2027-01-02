import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { toast } from 'sonner';
import { AppProviders } from '@/app/providers/AppProviders';
import AdminProjectsPage from '@/pages/admin/AdminProjectsPage';
import AdminProjectEditorPage from '@/pages/admin/AdminProjectEditorPage';
import ProjectsPage from '@/pages/public/ProjectsPage';
import { portfolioService, invalidatePortfolioCache } from '@/services/appwrite/portfolioService';

const MOCK_CATEGORIES = [
  { $id: 'cat-fe', name: 'Frontend', slug: 'frontend', displayOrder: 1, isVisible: true },
  { $id: 'cat-be', name: 'Backend', slug: 'backend', displayOrder: 2, isVisible: true },
];

const MOCK_SKILLS = [
  { $id: 'sk-1', name: 'React.js', iconKey: 'react', iconUrl: '', categorySlug: 'frontend', displayOrder: 1, isVisible: true },
  { $id: 'sk-2', name: 'Tailwind CSS', iconKey: 'tailwindcss', iconUrl: '', categorySlug: 'frontend', displayOrder: 2, isVisible: true },
  { $id: 'sk-3', name: 'Node.js', iconKey: 'nodejs', iconUrl: '', categorySlug: 'backend', displayOrder: 3, isVisible: true },
  {
    $id: 'sk-4',
    name: 'Prisma ORM',
    iconKey: '',
    iconUrl: 'https://cdn.example.test/prisma.svg',
    categorySlug: 'backend',
    displayOrder: 4,
    isVisible: true,
  },
];

const MOCK_PROJECTS = [
  {
    $id: 'proj-1',
    title: 'Luman AI',
    slug: 'luman-ai',
    shortDescription: 'AI-driven Learning Management System.',
    category: 'AI & EdTech',
    projectType: 'Group',
    technologies: ['React.js', 'Tailwind CSS', 'Node.js', 'Prisma ORM', 'PostgreSQL', 'Docker', 'Redis'],
    isFeatured: true,
    isPublished: true,
    displayPriority: 1,
    themeConfig: JSON.stringify({
      presetId: 'electric-cobalt',
      primary: '#2563eb',
      secondary: '#60a5fa',
      accent: '#3b82f6',
      background: '#060913',
      surface: '#0e1526',
      text: '#f8fafc',
    }),
  },
  {
    $id: 'proj-2',
    title: 'HireHive',
    slug: 'hirehive',
    shortDescription: 'AI career platform.',
    category: 'Career Tech',
    projectType: 'Individual',
    technologies: ['React.js', 'Node.js'],
    isFeatured: false,
    isPublished: true,
    displayPriority: 2,
  },
];

describe('Admin Projects Manager, Dedicated Editor, Theme Config & Full Tech Display', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    invalidatePortfolioCache();
    toast.dismiss();
  });

  it('lists all technologies across projects, filters cleanly, and navigates to the dedicated project editor with Skills picker & Theme configuration', async () => {
    const user = userEvent.setup();

    vi.spyOn(portfolioService, 'listAdminCollection').mockImplementation(async (key) => {
      if (key === 'projects') return { documents: MOCK_PROJECTS, total: MOCK_PROJECTS.length };
      if (key === 'skills') return { documents: MOCK_SKILLS, total: MOCK_SKILLS.length };
      if (key === 'skillCategories') return { documents: MOCK_CATEGORIES, total: MOCK_CATEGORIES.length };
      return { documents: [], total: 0 };
    });

    const createSpy = vi.spyOn(portfolioService, 'createAdminDocument').mockResolvedValue({ $id: 'proj-new' });
    vi.spyOn(portfolioService, 'getAdminDocument').mockResolvedValue({
      $id: 'proj-new',
      title: 'DevPulse Monitor',
      slug: 'devpulse-monitor',
      shortDescription: 'Realtime API telemetry dashboard with alerting.',
      category: 'Full-Stack Web',
      projectType: 'Individual',
      technologies: ['React.js', 'Prisma ORM', 'WebSockets'],
      isPublished: true,
    });

    render(
      <AppProviders>
        <MemoryRouter initialEntries={['/admin/projects']}>
          <Routes>
            <Route path="/admin/projects" element={<AdminProjectsPage />} />
            <Route path="/admin/projects/new" element={<AdminProjectEditorPage />} />
            <Route path="/admin/projects/:id/edit" element={<AdminProjectEditorPage />} />
          </Routes>
        </MemoryRouter>
      </AppProviders>,
    );

    // 1. Overview section lists ALL unique technologies used across projects with counts
    const summary = await screen.findByRole('region', { name: /All technologies used in projects/i });
    expect(within(summary).getByText(/All Technologies Used in Projects \(7\)/i)).toBeInTheDocument();
    expect(within(summary).getByRole('button', { name: /Prisma ORM/i })).toBeInTheDocument();
    expect(within(summary).getByRole('button', { name: /Redis/i })).toBeInTheDocument();

    // 2. Project card displays ALL 7 technologies without truncation
    const lumanTechRow = screen.getByLabelText('Luman AI technologies');
    for (const tech of MOCK_PROJECTS[0].technologies) {
      expect(within(lumanTechRow).getByText(tech)).toBeInTheDocument();
    }

    // 3. Clicking a technology in the summary filters the projects list
    await user.click(within(summary).getByRole('button', { name: /Docker/i }));
    expect(screen.getByRole('heading', { name: 'Luman AI' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'HireHive' })).not.toBeInTheDocument();
    await user.click(within(summary).getByRole('button', { name: /All Projects/i }));
    expect(screen.getByRole('heading', { name: 'HireHive' })).toBeInTheDocument();

    // 4. Navigate to the dedicated Add Project page (no giant popup modal)
    await user.click(screen.getByRole('link', { name: /Add Project/i }));
    expect(await screen.findByRole('heading', { name: /Create New Project/i })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Project Title/i), 'DevPulse Monitor');
    await user.type(
      screen.getByLabelText(/Short Summary/i),
      'Realtime API telemetry dashboard with alerting.',
    );

    // 5. Switch to Tech & Features tab and pick directly from Admin Skills + custom technology
    await user.click(screen.getByRole('tab', { name: /Tech & Features/i }));
    await user.click(screen.getByRole('button', { name: /^React\.js$/i }));
    await user.click(screen.getByRole('button', { name: /^Prisma ORM$/i }));
    await user.type(screen.getByLabelText(/Add custom technology/i), 'WebSockets');
    await user.click(screen.getByRole('button', { name: /^Add$/i }));

    // 6. Switch to Theme & Colors tab and choose Emerald Matrix preset
    await user.click(screen.getByRole('tab', { name: /Theme & Colors/i }));
    await user.click(screen.getByRole('button', { name: /Emerald Matrix/i }));
    expect(screen.getByTestId('project-theme-live-preview')).toBeInTheDocument();

    // 7. Publish project and verify persisted payload includes themeConfig & technologies
    await user.click(screen.getByRole('button', { name: /Publish Project/i }));

    expect(createSpy).toHaveBeenCalledTimes(1);
    const [, savedPayload] = createSpy.mock.calls[0];
    expect(savedPayload.title).toBe('DevPulse Monitor');
    expect(savedPayload.technologies).toEqual(['React.js', 'Prisma ORM', 'WebSockets']);
    expect(JSON.parse(savedPayload.themeConfig)).toMatchObject({
      presetId: 'emerald-matrix',
      primary: '#10b981',
    });
  }, 20000);

  it('displays every technology on public ProjectsPage cards without truncation and applies custom skill icons & project themes', async () => {
    const baseBundle = await portfolioService.fetchPublicBundle();
    vi.spyOn(portfolioService, 'fetchPublicBundle').mockResolvedValue({
      ...baseBundle,
      skills: MOCK_SKILLS,
      projects: [
        {
          ...MOCK_PROJECTS[0],
          thumbnailUrl: 'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%2F%3E',
          screenshotUrls: [],
        },
      ],
    });

    render(
      <AppProviders>
        <MemoryRouter initialEntries={['/projects']}>
          <ProjectsPage />
        </MemoryRouter>
      </AppProviders>,
    );

    expect(await screen.findByRole('heading', { name: 'Luman AI' })).toBeInTheDocument();

    for (const tech of MOCK_PROJECTS[0].technologies) {
      expect(screen.getAllByText(tech).length).toBeGreaterThan(0);
    }

    const prismaImg = screen.getByAltText('Prisma ORM logo');
    expect(prismaImg).toHaveAttribute('src', 'https://cdn.example.test/prisma.svg');
  });
});
