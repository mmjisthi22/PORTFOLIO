import { describe, expect, it } from 'vitest';
import {
  sanitizeUrl,
  sanitizeProjectUrl,
  slugify,
  getSafeErrorMessage,
  estimateReadingTime,
} from '@/utils/security';
import { renderSafeRichHtml, sanitizeRichHtml } from '@/utils/htmlSanitizer';
import { resolveTechIconKey } from '@/assets/icons/techIconResolver';
import {
  PROJECT_THEME_PRESETS,
  buildProjectThemeFromRgb,
  extractDominantRgbFromPixels,
  parseProjectThemeConfig,
  projectThemeToCssVars,
  resolveProjectTheme,
  serializeProjectThemeConfig,
} from '@/utils/projectTheme';
import { contactFormSchema, projectSchema, adminLoginSchema } from '@/utils/validation';
import { validateUploadFile } from '@/services/appwrite/storageService';
import { APPWRITE_CONFIG } from '@/services/appwrite/config';
import {
  resolveSeoConfig,
  buildPersonSchema,
  buildProjectSchema,
  buildArticleSchema,
  buildBreadcrumbSchema,
} from '@/services/seo/seoService';

describe('Security & Sanitization Utilities', () => {
  it('blocks malicious javascript:, data:, and protocol-relative URLs', () => {
    expect(sanitizeUrl('javascript:alert(1)')).toBe('');
    expect(sanitizeUrl('data:text/html,<script>alert(1)</script>')).toBe('');
    expect(sanitizeUrl('//evil.example.com/phish')).toBe('');
    expect(sanitizeUrl('https://github.com/user/repo')).toBe('https://github.com/user/repo');
    expect(sanitizeUrl('mailto:hello@example.com')).toBe('mailto:hello@example.com');
    expect(sanitizeUrl('/projects/luman-ai')).toBe('/projects/luman-ai');
  });

  it('filters out bare placeholder GitHub/demo URLs while keeping valid project links', () => {
    expect(sanitizeProjectUrl('https://github.com', 'github')).toBe('');
    expect(sanitizeProjectUrl('https://github.com/', 'github')).toBe('');
    expect(sanitizeProjectUrl('https://github.com/only-user', 'github')).toBe('');
    expect(sanitizeProjectUrl('https://github.com/mmjisthi22/LUMEN-AI', 'github')).toBe(
      'https://github.com/mmjisthi22/LUMEN-AI',
    );
    expect(sanitizeProjectUrl('https://yourdomain.com/demo', 'demo')).toBe('');
    expect(sanitizeProjectUrl('https://example.com', 'demo')).toBe('');
    expect(sanitizeProjectUrl('https://luman-ai.vercel.app', 'demo')).toBe('https://luman-ai.vercel.app/');
    expect(sanitizeProjectUrl('https://github.com/mmjisthi22', 'social')).toBe('https://github.com/mmjisthi22');
    expect(sanitizeProjectUrl('https://github.com', 'social')).toBe('');
  });

  it('resolves recognizable built-in technology icons for core skills and project stacks', () => {
    const expectedMappings = [
      ['JavaScript', 'javascript'],
      ['Java', 'java'],
      ['Python', 'python'],
      ['React.js', 'react'],
      ['Vite', 'vite'],
      ['Tailwind CSS', 'tailwindcss'],
      ['GSAP', 'gsap'],
      ['HTML5', 'html5'],
      ['CSS3', 'css3'],
      ['Node.js', 'nodejs'],
      ['Express.js', 'express'],
      ['Appwrite', 'appwrite'],
      ['MongoDB', 'mongodb'],
      ['PostgreSQL', 'postgresql'],
      ['MySQL', 'mysql'],
      ['Figma', 'figma'],
      ['Git', 'git'],
      ['GitHub', 'github'],
      ['Postman', 'postman'],
      ['VS Code', 'vscode'],
      ['REST API', 'restapi'],
      ['REST API Design', 'restapi'],
      ['Agile & Clean Architecture', 'architecture'],
      ['TypeScript', 'typescript'],
      ['Next.js', 'nextjs'],
    ];

    for (const [label, expectedKey] of expectedMappings) {
      expect(resolveTechIconKey(label)).toBe(expectedKey);
    }
  });

  it('extracts dominant chromatic hues from thumbnail pixel buffers and builds dark-mode theme vars', () => {
    const createMockBuffer = (r, g, b, size = 16) => {
      const buf = new Uint8ClampedArray(size * size * 4);
      for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1) {
          const i = (y * size + x) * 4;
          // Dark neutral center screen, colored outer framing like real thumbnails
          const inCenter = x >= 4 && x < 12 && y >= 4 && y < 12;
          buf[i] = inCenter ? 18 : r;
          buf[i + 1] = inCenter ? 18 : g;
          buf[i + 2] = inCenter ? 22 : b;
          buf[i + 3] = 255;
        }
      }
      return buf;
    };

    const blueDom = extractDominantRgbFromPixels(createMockBuffer(32, 92, 224), 16, 16);
    expect(blueDom).toBeTruthy();
    const blueTheme = buildProjectThemeFromRgb(blueDom.r, blueDom.g, blueDom.b);
    expect(blueTheme.hue).toBeGreaterThanOrEqual(200);
    expect(blueTheme.hue).toBeLessThanOrEqual(245);
    expect(blueTheme.onAccent).toBe('#ffffff');

    const greenDom = extractDominantRgbFromPixels(createMockBuffer(24, 152, 74), 16, 16);
    expect(greenDom).toBeTruthy();
    const greenTheme = buildProjectThemeFromRgb(greenDom.r, greenDom.g, greenDom.b);
    expect(greenTheme.hue).toBeGreaterThanOrEqual(115);
    expect(greenTheme.hue).toBeLessThanOrEqual(165);

    const redDom = extractDominantRgbFromPixels(createMockBuffer(210, 34, 48), 16, 16);
    expect(redDom).toBeTruthy();
    const redTheme = buildProjectThemeFromRgb(redDom.r, redDom.g, redDom.b);
    expect(redTheme.hue >= 340 || redTheme.hue <= 15).toBe(true);

    // Pure grayscale/monochrome thumbnail returns null so fallback theme applies cleanly
    expect(extractDominantRgbFromPixels(createMockBuffer(45, 45, 45), 16, 16)).toBeNull();

    const vars = projectThemeToCssVars(blueTheme);
    expect(vars['--pt-accent']).toBe(blueTheme.accent);
    expect(vars['--pt-accent-rgb']).toBe(blueTheme.accentRgb);

    // Explicit per-project stored themeConfig resolves synchronously with all 6 color roles
    const emeraldPreset = PROJECT_THEME_PRESETS.find((p) => p.id === 'emerald-matrix');
    const serialized = serializeProjectThemeConfig(emeraldPreset);
    expect(parseProjectThemeConfig(serialized)).toMatchObject({
      presetId: 'emerald-matrix',
      primary: '#10b981',
      surface: '#0e1915',
    });
    const resolved = resolveProjectTheme({ themeConfig: serialized });
    expect(resolved.isConfigured).toBe(true);
    expect(resolved.primary).toBe('#10b981');
    const configuredVars = projectThemeToCssVars(resolved);
    expect(configuredVars['--pt-primary']).toBe('#10b981');
    expect(configuredVars['--pt-bg']).toBe('#060c0a');
    expect(configuredVars['--pt-surface']).toBe('#0e1915');
    expect(configuredVars['--pt-text']).toBe('#f0fdf4');
  });

  it('sanitizes XSS vectors out of rich HTML while preserving safe formatting, colors, and figures', () => {
    const dirty = `
      <h2 style="text-align: center; color: #38bdf8; background-image: url(javascript:alert(1))">Safe Heading</h2>
      <p style="font-size: 18px">Clean <strong>bold</strong>, <u>underline</u>, <mark style="background-color: rgba(255, 92, 0, 0.25)">highlight</mark></p>
      <figure data-rich-figure="true" data-width="75%"><img src="https://cdn.example.test/arch.png" alt="Architecture" style="width: 75%" onerror="alert(1)" /><figcaption>System diagram</figcaption></figure>
      <script>window.pwned = true</script>
      <a href="javascript:alert(2)" onclick="steal()">Bad Link</a>
      <a href="https://github.com/mmjisthi22/PORTFOLIO">Good Link</a>
      <iframe src="https://evil.com"></iframe>
    `;
    const clean = sanitizeRichHtml(dirty);
    expect(clean).toContain('Safe Heading');
    expect(clean).toContain('text-align: center');
    expect(clean).toContain('color: #38bdf8');
    expect(clean).toContain('font-size: 18px');
    expect(clean).toContain('<figcaption>System diagram</figcaption>');
    expect(clean).toContain('rel="noopener noreferrer"');
    expect(clean).not.toContain('background-image');
    expect(clean).not.toContain('<script>');
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('onclick');
    expect(clean).not.toContain('<iframe');
    expect(clean).not.toContain('javascript:');

    // Legacy plain-text descriptions normalize cleanly into paragraphs
    const plain = renderSafeRichHtml('First paragraph.\n\nSecond paragraph.');
    expect(plain).toBe('<p>First paragraph.</p><p>Second paragraph.</p>');
  });

  it('rejects malicious or oversized file uploads in Appwrite storage validation', () => {
    const exeFile = new File(['MZ'], 'payload.exe', { type: 'application/x-msdownload' });
    expect(() => validateUploadFile(exeFile, APPWRITE_CONFIG.buckets.projectThumbnails)).toThrow();

    const svgScript = new File(['<svg onload="alert(1)"/>'], 'xss.svg', { type: 'image/svg+xml' });
    expect(() => validateUploadFile(svgScript, APPWRITE_CONFIG.buckets.profileImages)).toThrow();

    const nonPdfResume = new File(['hello'], 'resume.docx', { type: 'application/msword' });
    expect(() => validateUploadFile(nonPdfResume, APPWRITE_CONFIG.buckets.resumeFiles, { isPdf: true })).toThrow();

    const validWebp = new File(['binary'], 'thumb.webp', { type: 'image/webp' });
    expect(() => validateUploadFile(validWebp, APPWRITE_CONFIG.buckets.projectThumbnails)).not.toThrow();

    const validPdf = new File(['%PDF-1.4'], 'cv.pdf', { type: 'application/pdf' });
    expect(() => validateUploadFile(validPdf, APPWRITE_CONFIG.buckets.resumeFiles, { isPdf: true })).not.toThrow();
  });

  it('validates contact form inputs and blocks honeypot spam bots', () => {
    const valid = contactFormSchema.safeParse({
      name: 'Jane Engineer',
      email: 'jane@example.com',
      subject: 'Internship Inquiry',
      message: 'We enjoyed reviewing your Luman AI and HireHive projects.',
      website: '',
    });
    expect(valid.success).toBe(true);

    const bot = contactFormSchema.safeParse({
      name: 'Bot',
      email: 'bot@spam.com',
      subject: 'Buy links',
      message: 'Automated spam message content here.',
      website: 'https://spam-site.example',
    });
    expect(bot.success).toBe(false);

    const invalidEmail = contactFormSchema.safeParse({
      name: 'Alex',
      email: 'not-an-email',
      subject: 'Hello',
      message: 'Valid length message body here.',
      website: '',
    });
    expect(invalidEmail.success).toBe(false);
  });

  it('enforces safe project slugs and login validation', () => {
    expect(slugify('Luman AI — Learning Management System!')).toBe('luman-ai-learning-management-system');
    expect(estimateReadingTime('word '.repeat(420))).toBe(2);

    const badSlug = projectSchema.safeParse({
      title: 'Test',
      slug: 'Bad Slug With Spaces!',
      shortDescription: 'A valid short description for testing.',
      category: 'Web',
    });
    expect(badSlug.success).toBe(false);

    const badProtocolRepo = projectSchema.safeParse({
      title: 'Test',
      slug: 'valid-slug',
      shortDescription: 'A valid short description for testing.',
      category: 'Web',
      githubUrl: 'mailto:admin@example.com',
    });
    expect(badProtocolRepo.success).toBe(false);

    const relativeDemoUrl = projectSchema.safeParse({
      title: 'Test',
      slug: 'valid-slug',
      shortDescription: 'A valid short description for testing.',
      category: 'Web',
      liveDemoUrl: '/not-an-external-url',
    });
    expect(relativeDemoUrl.success).toBe(false);

    const validUrls = projectSchema.safeParse({
      title: 'Test',
      slug: 'valid-slug',
      shortDescription: 'A valid short description for testing.',
      category: 'Web',
      githubUrl: 'https://github.com/owner/repo',
      liveDemoUrl: 'https://demo.mjdev.example',
    });
    expect(validUrls.success).toBe(true);

    const badLogin = adminLoginSchema.safeParse({ email: 'bad', password: '123' });
    expect(badLogin.success).toBe(false);
  });

  it('redacts sensitive internal details from error messages', () => {
    const safe = getSafeErrorMessage(new Error('SQL secret token failure at internal stack'));
    expect(safe).toBe('Something went wrong. Please try again.');
    expect(getSafeErrorMessage({ code: 403 })).toContain('permission');
  });
});

describe('SEO Structured Data Builders', () => {
  it('generates valid Person, SoftwareApplication, Article, and BreadcrumbList schemas', () => {
    const person = buildPersonSchema({
      profile: { fullName: 'MJ', roleTitle: 'Software Engineer' },
      socialLinks: [{ url: 'https://github.com/mj' }, { url: 'javascript:alert(1)' }],
      canonicalDomain: 'https://mjdev.example',
    });
    expect(person['@type']).toBe('Person');
    expect(person.sameAs).toEqual(['https://github.com/mj']);

    const project = buildProjectSchema({
      project: { title: 'Luman AI', shortDescription: 'AI LMS', category: 'AI', technologies: ['React'] },
      profile: { fullName: 'MJ' },
      canonicalUrl: 'https://mjdev.example/projects/luman-ai',
    });
    expect(project['@type']).toBe('SoftwareApplication');
    expect(project.name).toBe('Luman AI');

    const article = buildArticleSchema({
      post: { title: 'Clean Architecture', excerpt: 'Summary', tags: ['React'] },
      profile: { fullName: 'MJ' },
      canonicalUrl: 'https://mjdev.example/blog/clean-architecture',
      ogImage: 'https://mjdev.example/images/og-cover.png',
    });
    expect(article['@type']).toBe('Article');

    const crumbs = buildBreadcrumbSchema(
      [
        { name: 'Home', path: '/' },
        { name: 'Projects', path: '/projects' },
      ],
      'https://mjdev.example',
    );
    expect(crumbs['@type']).toBe('BreadcrumbList');
    expect(crumbs.itemListElement).toHaveLength(2);

    const resolvedSeo = resolveSeoConfig({
      seoMetadata: [{ pageKey: 'default', canonicalDomain: 'https://yourdomain.com' }],
      pageKey: 'home',
      overrides: { path: '/projects' },
    });
    expect(resolvedSeo.canonicalUrl).not.toContain('yourdomain.com');
    expect(resolvedSeo.canonicalUrl.endsWith('/projects')).toBe(true);
  });
});

