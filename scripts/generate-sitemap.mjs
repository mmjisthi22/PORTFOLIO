import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Client, TablesDB, Query } from 'node-appwrite';

const rootDir = process.cwd();
const vercelProdUrl = (process.env.VERCEL_PROJECT_PRODUCTION_URL || '').trim();
const fallbackSiteUrl = vercelProdUrl ? `https://${vercelProdUrl}` : 'https://yourdomain.com';
const siteUrl = (process.env.VITE_SITE_URL || fallbackSiteUrl).trim().replace(/\/+$/, '');
const endpoint = (process.env.VITE_APPWRITE_ENDPOINT || '').trim();
const projectId = (process.env.VITE_APPWRITE_PROJECT_ID || '').trim();
const apiKey = (process.env.APPWRITE_API_KEY || '').trim();
const databaseId = (process.env.VITE_APPWRITE_DATABASE_ID || 'portfolio_db').trim();

const SAMPLE_PROJECT_SLUGS = [
  'luman-ai-learning-management-system',
  'hirehive-ai-job-seeking-application',
  'zore-library-management-system',
  'secure-authentication-system',
];

const SAMPLE_BLOG_SLUGS = ['designing-database-driven-portfolio-react-gsap-appwrite'];

async function loadDynamicSlugs() {
  if (!endpoint || !projectId || projectId.includes('your_appwrite')) {
    return {
      enableBlog: true,
      projectSlugs: SAMPLE_PROJECT_SLUGS,
      blogSlugs: SAMPLE_BLOG_SLUGS,
    };
  }

  try {
    const client = new Client().setEndpoint(endpoint).setProject(projectId);
    if (apiKey && !apiKey.includes('your_server')) {
      client.setKey(apiKey);
    }
    const tablesDB = new TablesDB(client);

    const [settingsRes, projRes, blogRes] = await Promise.all([
      tablesDB.listRows({ databaseId, tableId: 'site_settings', queries: [Query.limit(1)] }).catch(() => ({ rows: [] })),
      tablesDB
        .listRows({
          databaseId,
          tableId: 'projects',
          queries: [Query.equal('isPublished', true), Query.limit(100)],
        })
        .catch(() => ({ rows: [] })),
      tablesDB
        .listRows({
          databaseId,
          tableId: 'blog_posts',
          queries: [Query.equal('isPublished', true), Query.limit(100)],
        })
        .catch(() => ({ rows: [] })),
    ]);

    const enableBlog = settingsRes.rows?.[0]?.enableBlog !== false;

    return {
      enableBlog,
      projectSlugs: (projRes.rows || []).map((d) => d.slug).filter(Boolean),
      blogSlugs: enableBlog ? (blogRes.rows || []).map((d) => d.slug).filter(Boolean) : [],
    };
  } catch (err) {
    console.warn('! Sitemap fell back to default routes:', err.message);
    return {
      enableBlog: true,
      projectSlugs: SAMPLE_PROJECT_SLUGS,
      blogSlugs: SAMPLE_BLOG_SLUGS,
    };
  }
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function main() {
  const { enableBlog, projectSlugs, blogSlugs } = await loadDynamicSlugs();
  const today = new Date().toISOString().slice(0, 10);

  const routes = [
    { loc: '/', changefreq: 'weekly', priority: '1.0' },
    { loc: '/about', changefreq: 'monthly', priority: '0.8' },
    { loc: '/projects', changefreq: 'weekly', priority: '0.9' },
    ...projectSlugs.map((slug) => ({
      loc: `/projects/${slug}`,
      changefreq: 'monthly',
      priority: '0.85',
    })),
    ...(enableBlog ? [{ loc: '/blog', changefreq: 'weekly', priority: '0.75' }] : []),
    ...blogSlugs.map((slug) => ({
      loc: `/blog/${slug}`,
      changefreq: 'monthly',
      priority: '0.75',
    })),
    { loc: '/contact', changefreq: 'monthly', priority: '0.7' },
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes
  .map(
    (r) => `  <url>
    <loc>${escapeXml(`${siteUrl}${r.loc}`)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`;

  const robotsTxt = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /admin/

Sitemap: ${siteUrl}/sitemap.xml
`;

  await fs.writeFile(path.join(rootDir, 'public', 'sitemap.xml'), xml, 'utf8');
  await fs.writeFile(path.join(rootDir, 'public', 'robots.txt'), robotsTxt, 'utf8');

  const distDir = path.join(rootDir, 'dist');
  const distExists = await fs.access(distDir).then(() => true).catch(() => false);
  if (distExists) {
    await fs.writeFile(path.join(distDir, 'sitemap.xml'), xml, 'utf8');
    await fs.writeFile(path.join(distDir, 'robots.txt'), robotsTxt, 'utf8');
  }

  console.log(`✓ Generated sitemap.xml (${routes.length} URLs) & robots.txt for ${siteUrl}`);
}

main().catch((err) => {
  console.error('Sitemap generation failed:', err);
  process.exit(1);
});
