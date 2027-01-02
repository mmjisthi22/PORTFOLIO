import { z } from 'zod';

const optionalUrl = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      if (val.startsWith('/') && !val.startsWith('//')) return true;
      try {
        const u = new URL(val);
        return ['http:', 'https:', 'mailto:'].includes(u.protocol);
      } catch {
        return false;
      }
    },
    { message: 'Enter a valid http(s)://, mailto:, or relative URL.' },
  );

const optionalHttpUrl = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const u = new URL(val);
        return u.protocol === 'http:' || u.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Enter a valid http:// or https:// URL.' },
  );

export const contactFormSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120, 'Name is too long'),
  email: z.string().trim().email('Enter a valid email address').max(160),
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters').max(200),
  message: z
    .string()
    .trim()
    .min(10, 'Message must be at least 10 characters')
    .max(5000, 'Message must be under 5,000 characters'),
  website: z.string().max(0, 'Invalid submission').optional().default(''),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email('Enter your administrator email address'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(256),
});

export const passwordRecoveryRequestSchema = z.object({
  email: z.string().trim().email('Enter your administrator email address'),
});

export const passwordRecoveryCompleteSchema = z
  .object({
    password: z.string().min(8, 'New password must be at least 8 characters').max(256),
    confirmPassword: z.string().min(8, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const profileSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required').max(120),
  monogram: z.string().trim().min(1, 'Monogram is required').max(16),
  roleTitle: z.string().trim().min(2, 'Role title is required').max(180),
  location: z.string().trim().max(120).optional().default(''),
  timezone: z.string().trim().max(64).optional().default('Asia/Colombo'),
  email: z.string().trim().email('Valid contact email is required'),
  phone: z.string().trim().max(40).optional().default(''),
  availabilityStatus: z.string().trim().max(180).optional().default(''),
  availableForWork: z.boolean().default(true),
  shortBio: z.string().trim().max(1000).optional().default(''),
});

export const heroSchema = z.object({
  displayTextLeft: z.string().trim().min(1, 'Left display text is required').max(24),
  displayTextRight: z.string().trim().min(1, 'Right display text is required').max(24),
  topLeftTag: z.string().trim().max(64).optional().default(''),
  topRightTag: z.string().trim().max(120).optional().default(''),
  badgeText: z.string().trim().max(120).optional().default(''),
  headlinePrefix: z.string().trim().max(100).optional().default(''),
  headlineMain: z.string().trim().min(2, 'Main headline is required').max(120),
  highlightLabel: z.string().trim().max(120).optional().default(''),
  subStatement: z.string().trim().max(600).optional().default(''),
  primaryCtaLabel: z.string().trim().min(1).max(48),
  primaryCtaHref: optionalUrl,
  secondaryCtaLabel: z.string().trim().min(1).max(48),
  secondaryCtaHref: optionalUrl,
});

export const aboutSchema = z.object({
  headline: z.string().trim().min(3, 'Headline is required').max(220),
  leadParagraph: z.string().trim().min(10, 'Lead paragraph is required').max(1000),
  background: z.string().trim().max(3000).optional().default(''),
  careerObjectives: z.string().trim().max(2000).optional().default(''),
  engineeringInterestsText: z.string().optional().default(''),
  strengthsText: z.string().optional().default(''),
  problemSolvingApproach: z.string().trim().max(2000).optional().default(''),
});

export const skillCategorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is required').max(100),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/, 'Slug may only contain lowercase letters, numbers, and hyphens'),
  displayOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isVisible: z.boolean().default(true),
});

export const skillSchema = z.object({
  name: z.string().trim().min(1, 'Skill name is required').max(100),
  iconKey: z.string().trim().max(64).optional().default(''),
  iconUrl: optionalHttpUrl.optional().default(''),
  categorySlug: z.string().trim().min(1, 'Select a category'),
  proficiencyLabel: z.string().trim().max(48).optional().default(''),
  yearsOfExperience: z
    .union([z.literal(''), z.coerce.number().min(0).max(50)])
    .optional()
    .transform((v) => (v === '' || v === undefined ? null : v)),
  displayOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isVisible: z.boolean().default(true),
});

export const projectSchema = z.object({
  title: z.string().trim().min(2, 'Project title is required').max(160),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug is required')
    .max(180)
    .regex(/^[a-z0-9-]+$/, 'Slug must contain only lowercase letters, numbers, and hyphens'),
  shortDescription: z.string().trim().min(10, 'Short description is required').max(400, 'Short description must be under 400 characters'),
  fullDescription: z.string().trim().max(20000, 'Description must be under 20,000 characters').optional().default(''),
  category: z.string().trim().min(2, 'Category is required').max(80),
  projectType: z.enum(['Individual', 'Group']).default('Individual'),
  technologiesText: z.string().optional().default(''),
  responsibilitiesText: z.string().optional().default(''),
  keyFeaturesText: z.string().optional().default(''),
  technicalChallenges: z.string().trim().max(20000).optional().default(''),
  solutionsImplemented: z.string().trim().max(20000).optional().default(''),
  githubUrl: optionalHttpUrl.optional().default(''),
  liveDemoUrl: optionalHttpUrl.optional().default(''),
  completionDate: z.string().trim().max(32).optional().default(''),
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  displayPriority: z.coerce.number().int().min(0).max(9999).default(100),
  seoTitle: z.string().trim().max(160).optional().default(''),
  seoDescription: z.string().trim().max(320).optional().default(''),
  themeConfig: z.string().max(2000).optional().default(''),
});

export const experienceSchema = z.object({
  organization: z.string().trim().min(2, 'Organization is required').max(160),
  jobTitle: z.string().trim().min(2, 'Job title is required').max(160),
  employmentType: z.string().trim().max(64).optional().default(''),
  location: z.string().trim().max(120).optional().default(''),
  startDate: z.string().trim().min(2, 'Start date is required').max(32),
  endDate: z.string().trim().max(32).optional().default(''),
  isCurrent: z.boolean().default(false),
  responsibilitiesText: z.string().optional().default(''),
  technologiesText: z.string().optional().default(''),
  displayOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isPublished: z.boolean().default(true),
});

export const educationSchema = z.object({
  institution: z.string().trim().min(2, 'Institution is required').max(180),
  degree: z.string().trim().min(2, 'Degree / program is required').max(180),
  studyPeriod: z.string().trim().min(2, 'Study period is required').max(80),
  relevantSubjectsText: z.string().optional().default(''),
  achievementsText: z.string().optional().default(''),
  description: z.string().trim().max(2000).optional().default(''),
  displayOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isPublished: z.boolean().default(true),
});

export const certificationSchema = z.object({
  title: z.string().trim().min(2, 'Title is required').max(180),
  issuer: z.string().trim().min(2, 'Issuing organization is required').max(160),
  category: z.enum(['Certification', 'Course', 'Award', 'Competition', 'Achievement']).default('Certification'),
  issueDate: z.string().trim().max(32).optional().default(''),
  credentialId: z.string().trim().max(120).optional().default(''),
  verificationUrl: optionalHttpUrl.optional().default(''),
  description: z.string().trim().max(1200).optional().default(''),
  displayOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isPublished: z.boolean().default(true),
});

export const blogPostSchema = z.object({
  title: z.string().trim().min(3, 'Article title is required').max(200),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(200)
    .regex(/^[a-z0-9-]+$/, 'Slug must contain only lowercase letters, numbers, and hyphens'),
  excerpt: z.string().trim().min(10, 'Excerpt is required').max(600),
  content: z.string().trim().min(20, 'Article content is required').max(65000),
  categorySlug: z.string().trim().max(100).optional().default(''),
  tagsText: z.string().optional().default(''),
  readingTimeMinutes: z.coerce.number().int().min(1).max(120).default(3),
  publishedAt: z.string().trim().max(40).optional().default(''),
  isPublished: z.boolean().default(false),
  seoTitle: z.string().trim().max(160).optional().default(''),
  seoDescription: z.string().trim().max(320).optional().default(''),
});

export const socialLinkSchema = z.object({
  platform: z.string().trim().min(1, 'Platform name is required').max(64),
  label: z.string().trim().min(1, 'Display label is required').max(80),
  url: optionalUrl.refine((v) => Boolean(v), { message: 'URL is required' }),
  iconKey: z.string().trim().max(48).default('link'),
  displayOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isVisible: z.boolean().default(true),
});

export const siteSettingsSchema = z.object({
  siteName: z.string().trim().min(1).max(120),
  siteTagline: z.string().trim().max(240).optional().default(''),
  enableBlog: z.boolean().default(true),
  showAboutSection: z.boolean().default(true),
  showSkillsSection: z.boolean().default(true),
  showProjectsSection: z.boolean().default(true),
  showExperienceSection: z.boolean().default(true),
  showEducationSection: z.boolean().default(true),
  showCertificationsSection: z.boolean().default(true),
  showContactSection: z.boolean().default(true),
  enableCustomCursor: z.boolean().default(true),
  footerNote: z.string().trim().max(240).optional().default(''),
});

export const seoMetadataSchema = z.object({
  pageKey: z.string().trim().min(1).max(64),
  siteTitle: z.string().trim().min(2, 'Page title is required').max(160),
  metaDescription: z.string().trim().min(10, 'Meta description is required').max(320),
  keywords: z.string().trim().max(512).optional().default(''),
  canonicalDomain: optionalHttpUrl.optional().default(''),
  twitterHandle: z.string().trim().max(64).optional().default(''),
});

