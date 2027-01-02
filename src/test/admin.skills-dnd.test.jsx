import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { toast } from 'sonner';
import { AppProviders } from '@/app/providers/AppProviders';
import AdminSkillsPage from '@/pages/admin/AdminSkillsPage';
import { SkillsSection } from '@/components/sections/SkillsSection';
import { TechLogo } from '@/assets/icons/TechIcons';
import { portfolioService, invalidatePortfolioCache } from '@/services/appwrite/portfolioService';

const MOCK_CATEGORIES = [
  { $id: 'cat-fe', name: 'Frontend', slug: 'frontend', displayOrder: 1, isVisible: true },
  { $id: 'cat-be', name: 'Backend', slug: 'backend', displayOrder: 2, isVisible: true },
];

const MOCK_SKILLS = [
  { $id: 'sk-1', name: 'React.js', iconKey: 'react', iconUrl: '', categorySlug: 'frontend', displayOrder: 1, isVisible: true },
  { $id: 'sk-2', name: 'Tailwind CSS', iconKey: 'tailwindcss', iconUrl: '', categorySlug: 'frontend', displayOrder: 2, isVisible: true },
  { $id: 'sk-3', name: 'Node.js', iconKey: 'nodejs', iconUrl: '', categorySlug: 'backend', displayOrder: 3, isVisible: true },
  { $id: 'sk-4', name: 'PostgreSQL', iconKey: 'postgresql', iconUrl: '', categorySlug: 'backend', displayOrder: 4, isVisible: true },
];

function mockAdminData() {
  vi.spyOn(portfolioService, 'listAdminCollection').mockImplementation(async (key) => {
    if (key === 'skills') return { documents: MOCK_SKILLS.map((s) => ({ ...s })), total: MOCK_SKILLS.length };
    if (key === 'skillCategories') return { documents: MOCK_CATEGORIES.map((c) => ({ ...c })), total: MOCK_CATEGORIES.length };
    return { documents: [], total: 0 };
  });
}

function createDataTransfer() {
  return {
    data: {},
    effectAllowed: '',
    dropEffect: '',
    setData(type, val) {
      this.data[type] = val;
    },
    getData(type) {
      return this.data[type] || '';
    },
  };
}

describe('Categorized Skills View & Drag-and-Drop Reordering', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    invalidatePortfolioCache();
    toast.dismiss();
  });

  it('groups skills by category in AdminSkillsPage and supports within-category and cross-category drag-and-drop', async () => {
    mockAdminData();
    const updateSpy = vi.spyOn(portfolioService, 'updateAdminDocument').mockResolvedValue({});

    render(
      <AppProviders>
        <MemoryRouter initialEntries={['/admin/skills']}>
          <AdminSkillsPage />
        </MemoryRouter>
      </AppProviders>,
    );

    const frontendSection = await screen.findByRole('region', { name: 'Frontend skills' });
    const backendSection = screen.getByRole('region', { name: 'Backend skills' });

    const getIds = (el) => Array.from(el.querySelectorAll('[data-skill-id]')).map((n) => n.getAttribute('data-skill-id'));

    expect(getIds(frontendSection)).toEqual(['sk-1', 'sk-2']);
    expect(getIds(backendSection)).toEqual(['sk-3', 'sk-4']);

    // 1. Reorder within Backend category: drag sk-4 onto sk-3
    const dt1 = createDataTransfer();
    const sk4 = backendSection.querySelector('[data-skill-id="sk-4"]');
    const sk3 = backendSection.querySelector('[data-skill-id="sk-3"]');
    fireEvent.dragStart(sk4, { dataTransfer: dt1 });
    fireEvent.dragOver(sk3, { dataTransfer: dt1 });
    fireEvent.drop(sk3, { dataTransfer: dt1 });
    fireEvent.dragEnd(sk4, { dataTransfer: dt1 });

    expect(getIds(backendSection)).toEqual(['sk-4', 'sk-3']);
    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith('skills', 'sk-4', { displayOrder: 3 });
      expect(updateSpy).toHaveBeenCalledWith('skills', 'sk-3', { displayOrder: 4 });
    });

    updateSpy.mockClear();

    // 2. Move skill across categories: drag sk-2 from Frontend into Backend onto sk-3
    const dt2 = createDataTransfer();
    const sk2 = frontendSection.querySelector('[data-skill-id="sk-2"]');
    const sk3Updated = backendSection.querySelector('[data-skill-id="sk-3"]');
    fireEvent.dragStart(sk2, { dataTransfer: dt2 });
    fireEvent.dragOver(sk3Updated, { dataTransfer: dt2 });
    fireEvent.drop(sk3Updated, { dataTransfer: dt2 });
    fireEvent.dragEnd(sk2, { dataTransfer: dt2 });

    expect(getIds(frontendSection)).toEqual(['sk-1']);
    expect(getIds(backendSection)).toEqual(['sk-4', 'sk-2', 'sk-3']);

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith('skills', 'sk-2', { displayOrder: 3, categorySlug: 'backend' });
    });
  });

  it('supports accessible move up/down buttons within a category and rolls back on save failure', async () => {
    const user = userEvent.setup();
    mockAdminData();
    const updateSpy = vi.spyOn(portfolioService, 'updateAdminDocument').mockRejectedValueOnce(new Error('Network error'));

    render(
      <AppProviders>
        <MemoryRouter initialEntries={['/admin/skills']}>
          <AdminSkillsPage />
        </MemoryRouter>
      </AppProviders>,
    );

    const frontendSection = await screen.findByRole('region', { name: 'Frontend skills' });
    const getIds = () =>
      Array.from(frontendSection.querySelectorAll('[data-skill-id]')).map((n) => n.getAttribute('data-skill-id'));

    await user.click(within(frontendSection).getByRole('button', { name: 'Move Tailwind CSS up' }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalled();
      expect(getIds()).toEqual(['sk-1', 'sk-2']);
    });
  });

  it('reorders categories via drag-and-drop on the Categories tab', async () => {
    const user = userEvent.setup();
    mockAdminData();
    const updateSpy = vi.spyOn(portfolioService, 'updateAdminDocument').mockResolvedValue({});

    render(
      <AppProviders>
        <MemoryRouter initialEntries={['/admin/skills']}>
          <AdminSkillsPage />
        </MemoryRouter>
      </AppProviders>,
    );

    await screen.findByLabelText('Categorized skills');
    await user.click(screen.getByRole('button', { name: /Categories \(2\)/i }));

    const list = await screen.findByLabelText('Sortable categories list');
    const getOrderedIds = () =>
      Array.from(list.querySelectorAll('[data-category-id]')).map((el) => el.getAttribute('data-category-id'));

    expect(getOrderedIds()).toEqual(['cat-fe', 'cat-be']);

    const sourceCard = list.querySelector('[data-category-id="cat-be"]');
    const targetCard = list.querySelector('[data-category-id="cat-fe"]');
    const dt = createDataTransfer();

    fireEvent.dragStart(sourceCard, { dataTransfer: dt });
    fireEvent.dragOver(targetCard, { dataTransfer: dt });
    fireEvent.drop(targetCard, { dataTransfer: dt });
    fireEvent.dragEnd(sourceCard, { dataTransfer: dt });

    expect(getOrderedIds()).toEqual(['cat-be', 'cat-fe']);

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith('skillCategories', 'cat-be', { displayOrder: 1 });
      expect(updateSpy).toHaveBeenCalledWith('skillCategories', 'cat-fe', { displayOrder: 2 });
    });
  });

  it('renders only categorized tabs on the frontend SkillsSection without an All flat list', async () => {
    const user = userEvent.setup();
    const baseBundle = await portfolioService.fetchPublicBundle();
    vi.spyOn(portfolioService, 'fetchPublicBundle').mockResolvedValue({
      ...baseBundle,
      skillCategories: MOCK_CATEGORIES,
      skills: MOCK_SKILLS,
    });

    render(
      <AppProviders>
        <MemoryRouter>
          <SkillsSection />
        </MemoryRouter>
      </AppProviders>,
    );

    const frontendTab = await screen.findByRole('tab', { name: /Frontend/i });
    const backendTab = screen.getByRole('tab', { name: /Backend/i });

    // No "All" tab or "Show all" button
    expect(screen.queryByRole('tab', { name: /^All/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Show all/i })).not.toBeInTheDocument();

    // First category is active by default, showing only its skills
    expect(frontendTab).toHaveAttribute('aria-selected', 'true');
    const panel = screen.getByRole('tabpanel', { name: 'Frontend skills' });
    expect(within(panel).getByText('React.js')).toBeInTheDocument();
    expect(within(panel).getByText('Tailwind CSS')).toBeInTheDocument();
    expect(within(panel).queryByText('Node.js')).not.toBeInTheDocument();

    // Switching category shows only the selected category's skills
    await user.click(backendTab);
    expect(backendTab).toHaveAttribute('aria-selected', 'true');
    const backendPanel = screen.getByRole('tabpanel', { name: 'Backend skills' });
    expect(within(backendPanel).getByText('Node.js')).toBeInTheDocument();
    expect(within(backendPanel).getByText('PostgreSQL')).toBeInTheDocument();
    expect(within(backendPanel).queryByText('React.js')).not.toBeInTheDocument();
  });

  it('renders dedicated non-fallback SVG icons for all added skills', () => {
    const addedSkills = [
      'React Native',
      'Expo',
      'Responsive Design',
      'Shadcn UI',
      'Framer Motion',
      'Firebase',
      'SQLite',
      'Vercel',
      'Netlify',
      'OpenAI API',
      'Gemini API',
      'Figma',
      'Adobe XD',
      'VS Code',
      'Visual Studio',
      'Data Structures & Algorithms',
      'OOP (Object-Oriented Programming)',
      'Design Patterns',
      'TDD (Test-Driven Development)',
      'Problem Solving',
      'Debugging',
      'Technical Documentation',
      'Code Reviews',
      'Cross-Functional Communication',
    ];

    const { container } = render(
      <div>
        {addedSkills.map((name) => (
          <TechLogo key={name} name={name} />
        ))}
      </div>,
    );

    const icons = container.querySelectorAll('[data-tech-icon]');
    expect(icons.length).toBe(addedSkills.length);
    for (const icon of icons) {
      expect(icon.getAttribute('data-tech-icon')).not.toBe('fallback');
    }
  });
});
