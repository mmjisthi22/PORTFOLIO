import { ID, Query } from 'appwrite';
import { tablesDB } from './client';
import { APPWRITE_CONFIG, isAppwriteConfigured } from './config';
import { storageService } from './storageService';
import { createDocumentedPlaceholderSvg } from '@/constants/assets';
import { resolveProjectTheme } from '@/utils/projectTheme';

const CACHE_TTL_MS = 60 * 1000;
const SESSION_STALE_TTL_MS = 5 * 60 * 1000;
const SESSION_CACHE_KEY = 'mj_portfolio_public_bundle_v1';

const DEFAULT_SITE_SETTINGS = {
  $id: 'main_settings',
  siteName: 'MJ Portfolio',
  siteTagline: 'Software Engineering Undergraduate — Full-Stack & AI Systems',
  enableBlog: true,
  showAboutSection: true,
  showSkillsSection: true,
  showProjectsSection: true,
  showExperienceSection: true,
  showEducationSection: true,
  showCertificationsSection: true,
  showContactSection: true,
  enableCustomCursor: true,
  footerNote: 'Engineered with React, Tailwind CSS, GSAP, and Appwrite.',
};

let publicBundleCache = { data: null, savedAt: 0, expiresAt: 0 };
let inFlightBundlePromise = null;

function readSessionCache() {
  if (typeof window === 'undefined' || !isAppwriteConfigured()) return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      parsed.version !== 1 ||
      parsed.projectId !== APPWRITE_CONFIG.projectId ||
      parsed.databaseId !== APPWRITE_CONFIG.databaseId ||
      !parsed.data ||
      typeof parsed.savedAt !== 'number'
    ) {
      return null;
    }
    const age = Date.now() - parsed.savedAt;
    if (age < 0 || age > SESSION_STALE_TTL_MS) {
      window.sessionStorage.removeItem(SESSION_CACHE_KEY);
      return null;
    }
    return {
      data: parsed.data,
      savedAt: parsed.savedAt,
      isFresh: age < CACHE_TTL_MS,
    };
  } catch {
    return null;
  }
}

function writeSessionCache(data, savedAt) {
  if (typeof window === 'undefined' || !isAppwriteConfigured() || !data || data.isPreviewMode) return;
  try {
    window.sessionStorage.setItem(
      SESSION_CACHE_KEY,
      JSON.stringify({
        version: 1,
        projectId: APPWRITE_CONFIG.projectId,
        databaseId: APPWRITE_CONFIG.databaseId,
        savedAt,
        data,
      }),
    );
  } catch {
    // Ignore storage quota or private-browsing restrictions
  }
}

export function invalidatePortfolioCache() {
  publicBundleCache = { data: null, savedAt: 0, expiresAt: 0 };
  inFlightBundlePromise = null;
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.removeItem(SESSION_CACHE_KEY);
    } catch {
      // Ignore storage access errors
    }
  }
}

async function loadSampleData() {
  return import('@/constants/sampleData');
}

function enrichProject(doc) {
  const buckets = APPWRITE_CONFIG.buckets;
  const thumbnailUrl = doc.thumbnailFileId
    ? storageService.getOptimizedImageUrl(buckets.projectThumbnails, doc.thumbnailFileId, { width: 1200 })
    : doc.thumbnailUrl ||
      createDocumentedPlaceholderSvg({
        title: doc.title,
        subtitle: doc.category || 'Software Engineering Project',
        badge: doc.category || 'PROJECT',
      });

  const screenshotUrls = Array.isArray(doc.screenshotFileIds) && doc.screenshotFileIds.length > 0
    ? doc.screenshotFileIds.map((fid) =>
        storageService.getOptimizedImageUrl(buckets.projectScreenshots, fid, { width: 1400 }),
      )
    : Array.isArray(doc.screenshotUrls)
      ? doc.screenshotUrls
      : [];

  const enriched = {
    ...doc,
    technologies: Array.isArray(doc.technologies) ? doc.technologies : [],
    responsibilities: Array.isArray(doc.responsibilities) ? doc.responsibilities : [],
    keyFeatures: Array.isArray(doc.keyFeatures) ? doc.keyFeatures : [],
    screenshotFileIds: Array.isArray(doc.screenshotFileIds) ? doc.screenshotFileIds : [],
    thumbnailUrl,
    screenshotUrls,
    themeConfig: typeof doc.themeConfig === 'string' ? doc.themeConfig : '',
  };
  enriched.theme = resolveProjectTheme(enriched);
  return enriched;
}

function enrichCertification(doc) {
  const imageUrl = doc.imageFileId
    ? storageService.getFileViewUrl(APPWRITE_CONFIG.buckets.certificationImages, doc.imageFileId)
    : doc.imageUrl || '';
  return { ...doc, imageUrl };
}

function enrichBlogPost(doc) {
  const featuredImageUrl = doc.featuredImageFileId
    ? storageService.getOptimizedImageUrl(APPWRITE_CONFIG.buckets.blogImages, doc.featuredImageFileId, { width: 1200 })
    : doc.featuredImageUrl ||
      createDocumentedPlaceholderSvg({
        title: doc.title,
        subtitle: 'Technical Article',
        badge: 'ARTICLE',
      });
  return {
    ...doc,
    tags: Array.isArray(doc.tags) ? doc.tags : [],
    featuredImageUrl,
  };
}

function enrichProfile(doc) {
  if (!doc) return null;
  const buckets = APPWRITE_CONFIG.buckets;
  return {
    ...doc,
    avatarUrl: doc.avatarFileId
      ? storageService.getFileViewUrl(buckets.profileImages, doc.avatarFileId)
      : doc.avatarUrl || '',
    resumeUrl: doc.resumeFileId
      ? storageService.getFileDownloadUrl(buckets.resumeFiles, doc.resumeFileId)
      : doc.resumeUrl || '',
  };
}

function enrichHero(doc) {
  if (!doc) return null;
  return {
    ...doc,
    portraitUrl: doc.portraitFileId
      ? storageService.getFileViewUrl(APPWRITE_CONFIG.buckets.profileImages, doc.portraitFileId)
      : doc.portraitUrl || '',
  };
}

function enrichSeo(doc) {
  return {
    ...doc,
    ogImageUrl: doc.ogImageFileId
      ? storageService.getFileViewUrl(APPWRITE_CONFIG.buckets.profileImages, doc.ogImageFileId)
      : doc.ogImageUrl || '/images/og-cover.png',
  };
}

async function safeList(tableId, queries = []) {
  try {
    const res = await tablesDB.listRows({
      databaseId: APPWRITE_CONFIG.databaseId,
      tableId,
      queries,
    });
    return res.rows || [];
  } catch (err) {
    if (err?.code === 404) return [];
    throw err;
  }
}

export const portfolioService = {
  /**
   * Synchronously reads a valid cached public bundle (memory or sessionStorage)
   * so repeat visits hydrate live data on frame 1 without layout shift.
   */
  getCachedPublicBundleSync() {
    if (!isAppwriteConfigured()) return null;
    const now = Date.now();
    if (publicBundleCache.data && now - publicBundleCache.savedAt <= SESSION_STALE_TTL_MS) {
      return {
        data: publicBundleCache.data,
        isFresh: publicBundleCache.expiresAt > now,
      };
    }
    const sessionHit = readSessionCache();
    if (sessionHit) {
      publicBundleCache = {
        data: sessionHit.data,
        savedAt: sessionHit.savedAt,
        expiresAt: sessionHit.savedAt + CACHE_TTL_MS,
      };
      return {
        data: sessionHit.data,
        isFresh: sessionHit.isFresh,
      };
    }
    return null;
  },

  /**
   * Loads the complete published public portfolio dataset using Appwrite 1.8+ TablesDB.
   * - When Appwrite is configured: fetches live published rows with in-flight deduplication and SWR caching.
   * - When Appwrite is NOT configured yet: dynamically loads preview sample content.
   */
  async fetchPublicBundle({ forceRefresh = false } = {}) {
    if (!isAppwriteConfigured()) {
      const sample = await loadSampleData();
      return {
        isPreviewMode: true,
        profile: sample.SAMPLE_PROFILE,
        hero: sample.SAMPLE_HERO,
        about: sample.SAMPLE_ABOUT,
        skillCategories: sample.SAMPLE_SKILL_CATEGORIES,
        skills: sample.SAMPLE_SKILLS,
        projects: sample.SAMPLE_PROJECTS.map(enrichProject),
        experience: sample.SAMPLE_EXPERIENCE,
        education: sample.SAMPLE_EDUCATION,
        certifications: sample.SAMPLE_CERTIFICATIONS.map(enrichCertification),
        blogCategories: sample.SAMPLE_BLOG_CATEGORIES,
        blogPosts: sample.SAMPLE_BLOG_POSTS.map(enrichBlogPost),
        socialLinks: sample.SAMPLE_SOCIAL_LINKS,
        siteSettings: sample.SAMPLE_SITE_SETTINGS,
        seoMetadata: sample.SAMPLE_SEO_METADATA,
      };
    }

    const now = Date.now();
    if (!forceRefresh) {
      if (publicBundleCache.data && publicBundleCache.expiresAt > now) {
        return publicBundleCache.data;
      }
      const sessionHit = readSessionCache();
      if (sessionHit?.isFresh) {
        publicBundleCache = {
          data: sessionHit.data,
          savedAt: sessionHit.savedAt,
          expiresAt: sessionHit.savedAt + CACHE_TTL_MS,
        };
        return sessionHit.data;
      }
      if (inFlightBundlePromise) {
        return inFlightBundlePromise;
      }
    }

    const c = APPWRITE_CONFIG.collections;

    const requestPromise = (async () => {
      const [
        profileDocs,
        heroDocs,
        aboutDocs,
        skillCategories,
        skills,
        projects,
        experience,
        education,
        certifications,
        blogCategories,
        blogPosts,
        socialLinks,
        siteSettingsDocs,
        seoMetadata,
      ] = await Promise.all([
        safeList(c.profile, [Query.limit(1)]),
        safeList(c.heroContent, [Query.limit(1)]),
        safeList(c.aboutContent, [Query.limit(1)]),
        safeList(c.skillCategories, [Query.equal('isVisible', true), Query.orderAsc('displayOrder'), Query.limit(50)]),
        safeList(c.skills, [Query.equal('isVisible', true), Query.orderAsc('displayOrder'), Query.limit(150)]),
        safeList(c.projects, [Query.equal('isPublished', true), Query.orderAsc('displayPriority'), Query.limit(100)]),
        safeList(c.experience, [Query.equal('isPublished', true), Query.orderAsc('displayOrder'), Query.limit(50)]),
        safeList(c.education, [Query.equal('isPublished', true), Query.orderAsc('displayOrder'), Query.limit(30)]),
        safeList(c.certifications, [Query.equal('isPublished', true), Query.orderAsc('displayOrder'), Query.limit(50)]),
        safeList(c.blogCategories, [Query.limit(50)]),
        safeList(c.blogPosts, [Query.equal('isPublished', true), Query.orderDesc('publishedAt'), Query.limit(100)]),
        safeList(c.socialLinks, [Query.equal('isVisible', true), Query.orderAsc('displayOrder'), Query.limit(30)]),
        safeList(c.siteSettings, [Query.limit(1)]),
        safeList(c.seoMetadata, [Query.limit(30)]),
      ]);

      const savedAt = Date.now();
      const bundle = {
        isPreviewMode: false,
        profile: enrichProfile(profileDocs[0] || null),
        hero: enrichHero(heroDocs[0] || null),
        about: aboutDocs[0] || null,
        skillCategories,
        skills,
        projects: projects.map(enrichProject),
        experience,
        education,
        certifications: certifications.map(enrichCertification),
        blogCategories,
        blogPosts: blogPosts.map(enrichBlogPost),
        socialLinks,
        siteSettings: siteSettingsDocs[0] || DEFAULT_SITE_SETTINGS,
        seoMetadata: seoMetadata.map(enrichSeo),
      };

      publicBundleCache = { data: bundle, savedAt, expiresAt: savedAt + CACHE_TTL_MS };
      writeSessionCache(bundle, savedAt);
      return bundle;
    })();

    inFlightBundlePromise = requestPromise;
    try {
      return await requestPromise;
    } finally {
      if (inFlightBundlePromise === requestPromise) {
        inFlightBundlePromise = null;
      }
    }
  },

  async fetchProjectBySlug(slug) {
    if (!isAppwriteConfigured()) {
      const { SAMPLE_PROJECTS } = await loadSampleData();
      const found = SAMPLE_PROJECTS.find((p) => p.slug === slug && p.isPublished);
      return found ? enrichProject(found) : null;
    }

    const res = await tablesDB.listRows({
      databaseId: APPWRITE_CONFIG.databaseId,
      tableId: APPWRITE_CONFIG.collections.projects,
      queries: [Query.equal('slug', slug), Query.equal('isPublished', true), Query.limit(1)],
    });
    return res.rows?.[0] ? enrichProject(res.rows[0]) : null;
  },

  async fetchBlogPostBySlug(slug) {
    if (!isAppwriteConfigured()) {
      const { SAMPLE_BLOG_POSTS } = await loadSampleData();
      const found = SAMPLE_BLOG_POSTS.find((p) => p.slug === slug && p.isPublished);
      return found ? enrichBlogPost(found) : null;
    }

    const res = await tablesDB.listRows({
      databaseId: APPWRITE_CONFIG.databaseId,
      tableId: APPWRITE_CONFIG.collections.blogPosts,
      queries: [Query.equal('slug', slug), Query.equal('isPublished', true), Query.limit(1)],
    });
    return res.rows?.[0] ? enrichBlogPost(res.rows[0]) : null;
  },

  // ============================================================================
  // ADMIN CRUD OPERATIONS (Enforced server-side by Appwrite table permissions)
  // ============================================================================

  async listAdminCollection(collectionKey, queries = [Query.limit(100)]) {
    if (!isAppwriteConfigured()) {
      throw new Error('Appwrite is not configured.');
    }
    const tableId = APPWRITE_CONFIG.collections[collectionKey] || collectionKey;
    const res = await tablesDB.listRows({
      databaseId: APPWRITE_CONFIG.databaseId,
      tableId,
      queries,
    });
    return {
      documents: res.rows || [],
      total: res.total || 0,
    };
  },

  async getAdminDocument(collectionKey, rowId) {
    if (!isAppwriteConfigured()) {
      throw new Error('Appwrite is not configured.');
    }
    const tableId = APPWRITE_CONFIG.collections[collectionKey] || collectionKey;
    return tablesDB.getRow({
      databaseId: APPWRITE_CONFIG.databaseId,
      tableId,
      rowId,
    });
  },

  async createAdminDocument(collectionKey, data, rowId = ID.unique()) {
    if (!isAppwriteConfigured()) {
      throw new Error('Appwrite is not configured.');
    }
    const tableId = APPWRITE_CONFIG.collections[collectionKey] || collectionKey;
    const created = await tablesDB.createRow({
      databaseId: APPWRITE_CONFIG.databaseId,
      tableId,
      rowId,
      data,
    });
    invalidatePortfolioCache();
    return created;
  },

  async updateAdminDocument(collectionKey, rowId, data) {
    if (!isAppwriteConfigured()) {
      throw new Error('Appwrite is not configured.');
    }
    const tableId = APPWRITE_CONFIG.collections[collectionKey] || collectionKey;
    const updated = await tablesDB.updateRow({
      databaseId: APPWRITE_CONFIG.databaseId,
      tableId,
      rowId,
      data,
    });
    invalidatePortfolioCache();
    return updated;
  },

  async upsertSingletonDocument(collectionKey, defaultDocId, data, existingId) {
    if (existingId) {
      return this.updateAdminDocument(collectionKey, existingId, data);
    }
    try {
      return await this.updateAdminDocument(collectionKey, defaultDocId, data);
    } catch (err) {
      if (err?.code === 404) {
        return this.createAdminDocument(collectionKey, data, defaultDocId);
      }
      throw err;
    }
  },

  async deleteAdminDocument(collectionKey, rowId) {
    if (!isAppwriteConfigured()) {
      throw new Error('Appwrite is not configured.');
    }
    const tableId = APPWRITE_CONFIG.collections[collectionKey] || collectionKey;
    await tablesDB.deleteRow({
      databaseId: APPWRITE_CONFIG.databaseId,
      tableId,
      rowId,
    });
    invalidatePortfolioCache();
  },

  async fetchAdminDashboardStats() {
    if (!isAppwriteConfigured()) {
      throw new Error('Appwrite is not configured.');
    }
    const [projects, skills, experience, education, certifications, blogPosts, messages] = await Promise.all([
      this.listAdminCollection('projects', [Query.orderDesc('$updatedAt'), Query.limit(100)]),
      this.listAdminCollection('skills', [Query.limit(1)]),
      this.listAdminCollection('experience', [Query.limit(1)]),
      this.listAdminCollection('education', [Query.limit(1)]),
      this.listAdminCollection('certifications', [Query.limit(1)]),
      this.listAdminCollection('blogPosts', [Query.orderDesc('$updatedAt'), Query.limit(10)]),
      this.listAdminCollection('contactMessages', [Query.orderDesc('$createdAt'), Query.limit(25)]),
    ]);

    const publishedProjects = projects.documents.filter((p) => p.isPublished).length;
    const draftProjects = Math.max(0, projects.total - publishedProjects);
    const unreadMessages = messages.documents.filter((m) => (m.status || 'unread') === 'unread').length;

    return {
      counts: {
        projects: projects.total,
        publishedProjects,
        draftProjects,
        skills: skills.total,
        experience: experience.total,
        education: education.total,
        certifications: certifications.total,
        blogPosts: blogPosts.total,
        messages: messages.total,
        unreadMessages,
      },
      recentMessages: messages.documents.slice(0, 5),
      recentProjects: projects.documents.slice(0, 5),
      recentPosts: blogPosts.documents.slice(0, 4),
    };
  },
};
