/**
 * Centralized Appwrite environment configuration.
 * Only public VITE_* identifiers are read here; NEVER expose API keys or secrets.
 */

const env = import.meta.env || {};

const rawEndpoint = (env.VITE_APPWRITE_ENDPOINT || '').trim();
const rawProjectId = (env.VITE_APPWRITE_PROJECT_ID || '').trim();

export const APPWRITE_CONFIG = {
  endpoint: rawEndpoint || 'https://nyc.cloud.appwrite.io/v1',
  projectId: rawProjectId,
  databaseId: (env.VITE_APPWRITE_DATABASE_ID || 'portfolio_db').trim(),
  adminLabel: (env.VITE_APPWRITE_ADMIN_LABEL || 'admin').trim(),
  adminTeamId: (env.VITE_APPWRITE_ADMIN_TEAM_ID || 'admins').trim(),
  siteUrl: (env.VITE_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : 'https://yourdomain.com'))
    .trim()
    .replace(/\/+$/, ''),
  collections: {
    profile: (env.VITE_APPWRITE_COLLECTION_PROFILE || 'profile').trim(),
    heroContent: (env.VITE_APPWRITE_COLLECTION_HERO || 'hero_content').trim(),
    aboutContent: (env.VITE_APPWRITE_COLLECTION_ABOUT || 'about_content').trim(),
    skillCategories: (env.VITE_APPWRITE_COLLECTION_SKILL_CATEGORIES || 'skill_categories').trim(),
    skills: (env.VITE_APPWRITE_COLLECTION_SKILLS || 'skills').trim(),
    projects: (env.VITE_APPWRITE_COLLECTION_PROJECTS || 'projects').trim(),
    experience: (env.VITE_APPWRITE_COLLECTION_EXPERIENCE || 'experience').trim(),
    education: (env.VITE_APPWRITE_COLLECTION_EDUCATION || 'education').trim(),
    certifications: (env.VITE_APPWRITE_COLLECTION_CERTIFICATIONS || 'certifications').trim(),
    blogCategories: (env.VITE_APPWRITE_COLLECTION_BLOG_CATEGORIES || 'blog_categories').trim(),
    blogPosts: (env.VITE_APPWRITE_COLLECTION_BLOG_POSTS || 'blog_posts').trim(),
    contactMessages: (env.VITE_APPWRITE_COLLECTION_CONTACT_MESSAGES || 'contact_messages').trim(),
    socialLinks: (env.VITE_APPWRITE_COLLECTION_SOCIAL_LINKS || 'social_links').trim(),
    siteSettings: (env.VITE_APPWRITE_COLLECTION_SITE_SETTINGS || 'site_settings').trim(),
    seoMetadata: (env.VITE_APPWRITE_COLLECTION_SEO_METADATA || 'seo_metadata').trim(),
  },
  buckets: {
    profileImages: (env.VITE_APPWRITE_BUCKET_PROFILE || 'portfolio_media').trim(),
    projectThumbnails: (env.VITE_APPWRITE_BUCKET_PROJECT_THUMBNAILS || 'portfolio_media').trim(),
    projectScreenshots: (env.VITE_APPWRITE_BUCKET_PROJECT_SCREENSHOTS || 'portfolio_media').trim(),
    certificationImages: (env.VITE_APPWRITE_BUCKET_CERTIFICATIONS || 'portfolio_media').trim(),
    blogImages: (env.VITE_APPWRITE_BUCKET_BLOG || 'portfolio_media').trim(),
    resumeFiles: (env.VITE_APPWRITE_BUCKET_RESUME || 'portfolio_media').trim(),
  },
  functions: {
    contactHandler: (env.VITE_APPWRITE_FUNCTION_CONTACT_ID || 'contact_handler').trim(),
  },
};

/**
 * Returns true only when a real Appwrite project ID and endpoint are configured.
 */
export function isAppwriteConfigured() {
  return Boolean(
    APPWRITE_CONFIG.endpoint &&
      APPWRITE_CONFIG.projectId &&
      !APPWRITE_CONFIG.projectId.includes('your_appwrite'),
  );
}

