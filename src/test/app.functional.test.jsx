import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { toast } from 'sonner';
import { AppProviders } from '@/app/providers/AppProviders';
import { AppRoutes } from '@/app/router';
import { contactService } from '@/services/email/contactService';
import { portfolioService, invalidatePortfolioCache } from '@/services/appwrite/portfolioService';
import * as projectThemeUtils from '@/utils/projectTheme';

function renderAtRoute(initialRoute = '/') {
  return render(
    <AppProviders>
      <MemoryRouter initialEntries={[initialRoute]}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>,
  );
}

describe('Portfolio Functional & Route Protection Tests', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    invalidatePortfolioCache();
    contactService.resetDuplicateGuard();
    toast.dismiss();
  });

  it('renders the public homepage with Hero, Skills, Featured Projects, Experience, and Contact', async () => {
    renderAtRoute('/');

    expect(await screen.findByText(/Software Systems/i)).toBeInTheDocument();
    expect((await screen.findAllByText(/Luman AI/i)).length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { name: /Core.*Technologies/i })).toBeInTheDocument();
    expect(await screen.findByLabelText(/Full Name/i)).toBeInTheDocument();
  });

  it('redirects unauthorized visitors from protected /admin routes to /admin/login without a signup link', async () => {
    renderAtRoute('/admin/dashboard');

    expect(await screen.findByRole('heading', { name: /Administrator Sign In/i })).toBeInTheDocument();
    expect(screen.queryByText(/Create Account|Sign Up|Register Now/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Public registration is disabled/i)).toBeInTheDocument();
  });

  it('filters projects by search query on /projects', async () => {
    const user = userEvent.setup();
    renderAtRoute('/projects');

    const searchInput = await screen.findByLabelText(/Search projects/i);
    await user.type(searchInput, 'ZORE');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /ZORE/i })).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: /HireHive/i })).not.toBeInTheDocument();
    });
  });

  it('validates contact form fields and displays accessible error messages', async () => {
    const user = userEvent.setup();
    renderAtRoute('/contact');

    const submitBtn = await screen.findByRole('button', { name: /Send Message/i });
    await user.click(submitBtn);

    const alerts = await screen.findAllByRole('alert');
    expect(alerts.length).toBeGreaterThanOrEqual(4);
  });

  it('renders project detail page with case study content, top screenshots gallery, and dynamic theme', async () => {
    const customBlueTheme = projectThemeUtils.buildProjectThemeFromRgb(36, 108, 235);
    vi.spyOn(projectThemeUtils, 'extractProjectThemeFromImage').mockResolvedValue(customBlueTheme);

    const baseBundle = await portfolioService.fetchPublicBundle();
    const withShots = baseBundle.projects.map((p) =>
      p.slug === 'luman-ai-learning-management-system'
        ? {
            ...p,
            screenshotUrls: [
              'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%2F%3E',
              'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20id%3D%22s2%22%2F%3E',
            ],
          }
        : p,
    );
    vi.spyOn(portfolioService, 'fetchPublicBundle').mockResolvedValue({ ...baseBundle, projects: withShots });

    const { container } = renderAtRoute('/projects/luman-ai-learning-management-system');

    expect(await screen.findByRole('heading', { name: /Luman AI/i })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /Breadcrumb/i })).toBeInTheDocument();
    expect(screen.getByText(/Technical Challenges/i)).toBeInTheDocument();

    // Dynamic theme extracted and applied to page root CSS variables
    const article = container.querySelector('article.project-detail-themed');
    await waitFor(() => {
      expect(article).toHaveAttribute('data-project-accent', customBlueTheme.accent);
    });

    // Screenshots gallery appears at the top directly below title/intro — BEFORE Project Overview
    const topGallery = screen.getByTestId('project-top-gallery');
    const overviewHeading = screen.getByRole('heading', { name: /Project Overview/i });
    expect(topGallery.compareDocumentPosition(overviewHeading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText(/Project Screenshots \(2\)/i)).toBeInTheDocument();
  });

  it('applies stored project themeConfig synchronously without orange flashing and renders formatted rich-text HTML safely', async () => {
    const extractSpy = vi.spyOn(projectThemeUtils, 'extractProjectThemeFromImage');
    const baseBundle = await portfolioService.fetchPublicBundle();
    const themedProjects = baseBundle.projects.map((p) =>
      p.slug === 'luman-ai-learning-management-system'
        ? {
            ...p,
            themeConfig: JSON.stringify({
              presetId: 'royal-violet',
              primary: '#7c3aed',
              secondary: '#a78bfa',
              accent: '#8b5cf6',
              background: '#090712',
              surface: '#130f22',
              text: '#faf5ff',
            }),
            fullDescription:
              '<h2>System Architecture</h2><p>Built with <strong>modular services</strong>.</p><ul><li>Zero-flash theme tokens</li></ul><script>window.__xss=1</script>',
          }
        : p,
    );
    vi.spyOn(portfolioService, 'fetchPublicBundle').mockResolvedValue({ ...baseBundle, projects: themedProjects });

    const { container } = renderAtRoute('/projects/luman-ai-learning-management-system');

    expect(await screen.findByRole('heading', { name: /System Architecture/i })).toBeInTheDocument();
    const article = container.querySelector('article.project-detail-themed');
    expect(article).toHaveAttribute('data-project-primary', '#7c3aed');
    expect(article).toHaveAttribute('data-project-theme-source', 'configured');
    expect(extractSpy).not.toHaveBeenCalled();
    expect(screen.getByText(/Zero-flash theme tokens/i)).toBeInTheDocument();
    expect(container.querySelector('.project-prose script')).toBeNull();
    expect(article.innerHTML).not.toContain('__xss');
  });

  it('cycles featured projects studio slider and filters skills interactively on Home', async () => {
    const user = userEvent.setup();
    renderAtRoute('/');

    expect(await screen.findByText(/Software Systems/i)).toBeInTheDocument();

    // Featured projects studio slider 01 -> 02
    const nextSlideBtn = await screen.findByRole('button', { name: /Next featured project/i });
    await user.click(nextSlideBtn);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /HireHive/i, level: 2 })).toBeInTheDocument();
    });

    // Skills category filtering
    const backendTab = screen.getByRole('tab', { name: /Backend Development/i });
    await user.click(backendTab);
    expect(backendTab).toHaveAttribute('aria-selected', 'true');
  });

  it('forwards Hero Contact by Email input to /contact and pre-fills the contact form', async () => {
    const user = userEvent.setup();
    renderAtRoute('/');

    const quickEmailInput = await screen.findByLabelText(/^Your Email$/i);
    await user.type(quickEmailInput, 'recruiter@company.com');
    await user.click(screen.getByRole('button', { name: /Continue to contact form/i }));

    await waitFor(() => {
      const contactEmail = screen.getByPlaceholderText(/you@example.com/i);
      expect(contactEmail).toHaveValue('recruiter@company.com');
    });
  });

  it('renders sanitized blog article page and protects all private admin sub-routes', async () => {
    renderAtRoute('/blog/designing-database-driven-portfolio-react-gsap-appwrite');
    expect(
      await screen.findByRole('heading', { name: /Designing a Database-Driven Portfolio/i }, { timeout: 5000 }),
    ).toBeInTheDocument();

    renderAtRoute('/admin/messages');
    expect(
      await screen.findByRole('heading', { name: /Administrator Sign In/i }, { timeout: 5000 }),
    ).toBeInTheDocument();
  });

  it('navigates smoothly across public routes, project details, and admin login without breaking state', async () => {
    const user = userEvent.setup();
    renderAtRoute('/');

    expect(await screen.findByText(/Software Systems/i, {}, { timeout: 5000 })).toBeInTheDocument();

    // Navigate via primary navbar link to Projects (wait for bundle hydration to populate nav items)
    const projectsNav = await waitFor(() => {
      const el = screen.getByRole('navigation', { name: /Primary Navigation/i }).querySelector('a[href="/projects"]');
      expect(el).toBeTruthy();
      return el;
    });
    await user.click(projectsNav);
    expect(await screen.findByRole('heading', { name: /Software Projects/i }, { timeout: 5000 })).toBeInTheDocument();

    // Navigate to About via navbar
    const aboutNav = screen.getByRole('navigation', { name: /Primary Navigation/i }).querySelector('a[href="/about"]');
    await user.click(aboutNav);
    expect(await screen.findByRole('heading', { name: /Career Objectives/i }, { timeout: 5000 })).toBeInTheDocument();

    // Navigate to Contact via CTA link
    const contactNav = screen.getByRole('navigation', { name: /Primary Navigation/i }).querySelector('a[href="/contact"]');
    await user.click(contactNav);
    expect(await screen.findByRole('heading', { name: /Get in Touch/i }, { timeout: 5000 })).toBeInTheDocument();
  });

  it('renders technology icons and hides unavailable project links while exposing valid GitHub repos', async () => {
    const { container } = renderAtRoute('/projects');

    expect(await screen.findByRole('heading', { name: /Luman AI/i })).toBeInTheDocument();

    // Technology icons rendered inside project cards
    expect(container.querySelector('[data-tech-icon="react"]')).toBeTruthy();
    expect(container.querySelector('[data-tech-icon="restapi"]')).toBeTruthy();
    expect(container.querySelector('[data-tech-icon="appwrite"]')).toBeTruthy();

    // Valid GitHub repo link is shown and opens safely in a new tab
    const lumanGithub = screen.getByRole('link', { name: /Luman AI GitHub repository/i });
    expect(lumanGithub).toHaveAttribute('href', 'https://github.com/mmjisthi22/LUMEN-AI');
    expect(lumanGithub).toHaveAttribute('target', '_blank');
    expect(lumanGithub).toHaveAttribute('rel', 'noopener noreferrer');

    // Unavailable Live Demo and placeholder GitHub links are cleanly hidden
    expect(screen.queryByRole('link', { name: /Luman AI Live Demo/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /HireHive GitHub repository/i })).not.toBeInTheDocument();
  });

  it('shows loading, success, and error states on contact form and prevents duplicate concurrent submissions', async () => {
    const user = userEvent.setup();
    let resolveSubmit;
    const submitSpy = vi.spyOn(contactService, 'submitMessage').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSubmit = resolve;
        }),
    );

    renderAtRoute('/contact');

    await user.type(await screen.findByLabelText(/Full Name/i, {}, { timeout: 5000 }), 'Alex Rivera');
    await user.type(screen.getByPlaceholderText(/you@example.com/i), 'alex@example.com');
    await user.type(screen.getByLabelText(/Subject/i), 'Project Collaboration');
    await user.type(screen.getByLabelText(/Message/i), 'Interested in discussing a full-stack web engineering project.');

    const submitBtn = screen.getByRole('button', { name: /Send Message/i });
    await user.click(submitBtn);

    // Loading state active & submit button disabled to prevent duplicate clicks
    expect(await screen.findByRole('button', { name: /Sending Message/i })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: /Sending Message/i }));
    expect(submitSpy).toHaveBeenCalledTimes(1);

    // Resolve with success state
    resolveSubmit({ ok: true, emailSent: true, message: 'Thank you! Your message has been sent directly to my inbox.' });
    expect(await screen.findByRole('status')).toHaveTextContent(/sent directly to my inbox/i);

    // Error state on failed submission
    submitSpy.mockRejectedValueOnce(new Error('Service temporarily unavailable.'));
    await user.type(screen.getByLabelText(/Full Name/i), 'Alex Rivera');
    await user.type(screen.getByPlaceholderText(/you@example.com/i), 'alex@example.com');
    await user.type(screen.getByLabelText(/Subject/i), 'Follow Up Question');
    await user.type(screen.getByLabelText(/Message/i), 'Checking error state rendering when the backend rejects.');
    await user.click(screen.getByRole('button', { name: /Send Message/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Service temporarily unavailable/i);
  }, 15000);

  it('does not leak internal Admin Dashboard or Sample Entry text onto public pages', async () => {
    renderAtRoute('/about');
    expect(await screen.findByRole('heading', { name: /Career Objectives/i })).toBeInTheDocument();
    expect(screen.queryByText(/\/admin\/profile/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Admin Dashboard/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Sample entry/i)).not.toBeInTheDocument();
  });

  it('omits empty dynamic sections completely without rendering empty-state messages or placeholder UI', async () => {
    vi.spyOn(portfolioService, 'fetchPublicBundle').mockResolvedValue({
      isPreviewMode: false,
      profile: {
        $id: 'main_profile',
        fullName: 'Test Engineer',
        monogram: 'TE',
        roleTitle: 'Software Engineer',
        location: '',
        timezone: 'UTC',
        email: 'test@example.com',
        phone: '',
        availabilityStatus: '',
        availableForWork: false,
        shortBio: 'Building software systems.',
      },
      hero: {
        $id: 'main_hero',
        displayTextLeft: 'TE',
        displayTextRight: 'DEV',
        headlinePrefix: 'Building',
        headlineMain: 'Software Systems',
        highlightLabel: '',
        primaryCtaLabel: 'View Projects',
        primaryCtaHref: '/projects',
        secondaryCtaLabel: 'Contact Me',
        secondaryCtaHref: '/contact',
      },
      about: null,
      skillCategories: [{ $id: 'c1', name: 'Frontend', slug: 'frontend', displayOrder: 1, isVisible: true }],
      skills: [],
      projects: [],
      experience: [],
      education: [],
      certifications: [],
      blogCategories: [],
      blogPosts: [],
      socialLinks: [],
      siteSettings: {
        siteName: 'Test Portfolio',
        enableBlog: true,
        showAboutSection: true,
        showSkillsSection: true,
        showProjectsSection: true,
        showExperienceSection: true,
        showEducationSection: true,
        showCertificationsSection: true,
        showContactSection: true,
        enableCustomCursor: false,
      },
      seoMetadata: [],
    });

    const { container, unmount } = renderAtRoute('/');
    expect(await screen.findByText(/Software Systems/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(container.querySelector('[aria-busy="true"]')).toBeNull();
    });

    expect(container.querySelector('#about')).toBeNull();
    expect(container.querySelector('#skills')).toBeNull();
    expect(container.querySelector('#projects')).toBeNull();
    expect(container.querySelector('#experience')).toBeNull();
    expect(container.querySelector('#education')).toBeNull();
    expect(container.querySelector('#blog')).toBeNull();
    expect(screen.queryByText(/Projects Coming Soon|Core Technologies|No projects|Add your first/i)).not.toBeInTheDocument();
    unmount();

    const projectsView = renderAtRoute('/projects');
    await waitFor(() => {
      expect(projectsView.container.querySelector('.animate-pulse')).toBeNull();
    });
    expect(screen.queryByText(/No matching projects|Showing 0 of 0|Projects Coming Soon/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Search projects/i)).not.toBeInTheDocument();
    projectsView.unmount();

    const blogView = renderAtRoute('/blog');
    await waitFor(() => {
      expect(blogView.container.querySelector('main')?.textContent?.trim()).toBe('');
    });
    blogView.unmount();
  }, 15000);
});
