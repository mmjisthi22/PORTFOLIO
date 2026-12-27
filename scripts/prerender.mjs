import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Client, TablesDB, Query } from 'node-appwrite';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const vercelProdUrl = (process.env.VERCEL_PROJECT_PRODUCTION_URL || '').trim();
const fallbackSiteUrl = vercelProdUrl ? `https://${vercelProdUrl}` : 'https://yourdomain.com';
const siteUrl = (process.env.VITE_SITE_URL || fallbackSiteUrl).trim().replace(/\/+$/, '');
const endpoint = (process.env.VITE_APPWRITE_ENDPOINT || '').trim();
const projectId = (process.env.VITE_APPWRITE_PROJECT_ID || '').trim();
const apiKey = (process.env.APPWRITE_API_KEY || '').trim();
const databaseId = (process.env.VITE_APPWRITE_DATABASE_ID || 'portfolio_db').trim();

function escapeAttr(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function injectRouteSeo(baseHtml, route) {
  const canonical = `${siteUrl}${route.path}`;
  const ogImage = route.image?.startsWith('http') ? route.image : `${siteUrl}${route.image || '/images/og-cover.png'}`;

  const metaBlock = [
    `<title data-prerender-seo="true">${escapeAttr(route.title)}</title>`,
    `<meta name="description" content="${escapeAttr(route.description)}" data-prerender-seo="true" />`,
    `<meta name="robots" content="index, follow" data-prerender-seo="true" />`,
    `<link rel="canonical" href="${escapeAttr(canonical)}" data-prerender-seo="true" />`,
    `<meta property="og:type" content="${escapeAttr(route.type || 'website')}" data-prerender-seo="true" />`,
    `<meta property="og:title" content="${escapeAttr(route.title)}" data-prerender-seo="true" />`,
    `<meta property="og:description" content="${escapeAttr(route.description)}" data-prerender-seo="true" />`,
    `<meta property="og:url" content="${escapeAttr(canonical)}" data-prerender-seo="true" />`,
    `<meta property="og:image" content="${escapeAttr(ogImage)}" data-prerender-seo="true" />`,
    `<meta name="twitter:card" content="summary_large_image" data-prerender-seo="true" />`,
    `<meta name="twitter:title" content="${escapeAttr(route.title)}" data-prerender-seo="true" />`,
    `<meta name="twitter:description" content="${escapeAttr(route.description)}" data-prerender-seo="true" />`,
    `<meta name="twitter:image" content="${escapeAttr(ogImage)}" data-prerender-seo="true" />`,
    ...(route.schemas || []).map(
      (s) => `<script type="application/ld+json" data-prerender-seo="true">${JSON.stringify(s)}</script>`,
    ),
  ].join('\n    ');

  let html = baseHtml
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(/<meta\s+name="description"[\s\S]*?\/>/i, '')
    .replace('</head>', `    ${metaBlock}\n  </head>`);

  if (route.noscriptSummary) {
    html = html.replace(
      '<div id="root"></div>',
      `<div id="root"></div>\n    <noscript><main style="max-width:760px;margin:40px auto;padding:20px;font-family:sans-serif;color:#fafafa"><h1>${escapeAttr(route.heading || route.title)}</h1><p>${escapeAttr(route.noscriptSummary)}</p></main></noscript>`,
    );
  }

  return html;
}

async function fetchPrerenderData() {
  const fallbackProjects = [
    {
      title: 'Luman AI',
      slug: 'luman-ai-learning-management-system',
      shortDescription: 'AI-driven Learning Management System designed to organize coursework and personalize learning workflows.',
      category: 'AI & EdTech',
      technologies: ['React.js', 'Tailwind CSS', 'Node.js', 'Appwrite'],
    },
    {
      title: 'HireHive',
      slug: 'hirehive-ai-job-seeking-application',
      shortDescription: 'AI-based job-seeking application built to help candidates discover relevant roles and manage applications.',
      category: 'AI & Career Tech',
      technologies: ['React.js', 'JavaScript', 'Node.js', 'MongoDB'],
    },
    {
      title: 'ZORE',
      slug: 'zore-library-management-system',
      shortDescription: 'Library Management System providing catalog administration, borrowing workflows, and member management.',
      category: 'Management Systems',
      technologies: ['Java', 'MySQL', 'JavaScript'],
    },
    {
      title: 'Authentication System',
      slug: 'secure-authentication-system',
      shortDescription: 'Secure authentication and session management module with validation and role-based access control.',
      category: 'Security & Backend',
      technologies: ['Node.js', 'React.js', 'Appwrite', 'PostgreSQL'],
    },
  ];

  const fallbackPosts = [
    {
      title: 'Designing a Database-Driven Portfolio with React, GSAP, and Appwrite',
      slug: 'designing-database-driven-portfolio-react-gsap-appwrite',
      excerpt: 'Architectural overview of building a maintainable dynamic developer portfolio with React, GSAP, and Appwrite.',
    },
  ];

  if (!endpoint || !projectId || projectId.includes('your_appwrite')) {
    return {
      profileName: 'MJ',
      enableBlog: true,
      projects: fallbackProjects,
      posts: fallbackPosts,
    };
  }

  try {
    const client = new Client().setEndpoint(endpoint).setProject(projectId);
    if (apiKey && !apiKey.includes('your_server')) client.setKey(apiKey);
    const tablesDB = new TablesDB(client);

    const [profileRes, settingsRes, projRes, postRes] = await Promise.all([
      tablesDB.listRows({ databaseId, tableId: 'profile', queries: [Query.limit(1)] }).catch(() => ({ rows: [] })),
      tablesDB.listRows({ databaseId, tableId: 'site_settings', queries: [Query.limit(1)] }).catch(() => ({ rows: [] })),
      tablesDB
        .listRows({ databaseId, tableId: 'projects', queries: [Query.equal('isPublished', true), Query.limit(100)] })
        .catch(() => ({ rows: [] })),
      tablesDB
        .listRows({ databaseId, tableId: 'blog_posts', queries: [Query.equal('isPublished', true), Query.limit(100)] })
        .catch(() => ({ rows: [] })),
    ]);

    return {
      profileName: profileRes.rows?.[0]?.fullName || 'MJ',
      enableBlog: settingsRes.rows?.[0]?.enableBlog !== false,
      projects: projRes.rows || [],
      posts: postRes.rows || [],
    };
  } catch {
    return {
      profileName: 'MJ',
      enableBlog: true,
      projects: fallbackProjects,
      posts: fallbackPosts,
    };
  }
}

async function main() {
  const indexHtmlPath = path.join(distDir, 'index.html');
  const baseHtml = await fs.readFile(indexHtmlPath, 'utf8');
  const { profileName, enableBlog, projects, posts } = await fetchPrerenderData();

  const routes = [
    {
      path: '/',
      file: indexHtmlPath,
      title: `${profileName} — Software Engineering Portfolio & Projects`,
      description:
        'Full-stack personal developer portfolio showcasing software engineering projects, technical stack, experience, education, and contact information.',
      noscriptSummary: `${profileName} — Software Engineering Undergraduate portfolio featuring projects, skills, experience, and contact details.`,
      schemas: [
        {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: `${profileName} Portfolio`,
          url: siteUrl,
        },
      ],
    },
    {
      path: '/about',
      file: path.join(distDir, 'about', 'index.html'),
      title: `About ${profileName} — Background, Skills & Engineering Approach`,
      description: `Learn about ${profileName}'s Software Engineering background, technical stack, education, certifications, and problem-solving approach.`,
      noscriptSummary: `Background, career objectives, technical skills, education, and certifications of ${profileName}.`,
    },
    {
      path: '/projects',
      file: path.join(distDir, 'projects', 'index.html'),
      title: `Projects — Software Engineering Showcase | ${profileName}`,
      description: `Explore published full-stack, AI, and security software engineering projects built by ${profileName}.`,
      noscriptSummary: `Software engineering projects showcase by ${profileName}: ${projects.map((p) => p.title).join(', ')}.`,
    },
    {
      path: '/contact',
      file: path.join(distDir, 'contact', 'index.html'),
      title: `Contact ${profileName} — Internships, Projects & Collaborations`,
      description: `Contact ${profileName} regarding software engineering internships, technical projects, or collaborations.`,
      noscriptSummary: `Send a direct inquiry or connect on GitHub and LinkedIn with ${profileName}.`,
    },
    ...projects.map((proj) => ({
      path: `/projects/${proj.slug}`,
      file: path.join(distDir, 'projects', proj.slug, 'index.html'),
      title: proj.seoTitle || `${proj.title} — Case Study | ${profileName}`,
      description: proj.seoDescription || proj.shortDescription,
      heading: proj.title,
      noscriptSummary: `${proj.shortDescription} Technologies: ${(proj.technologies || []).join(', ')}.`,
      schemas: [
        {
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: proj.title,
          description: proj.seoDescription || proj.shortDescription,
          applicationCategory: proj.category || 'DeveloperApplication',
          url: `${siteUrl}/projects/${proj.slug}`,
          author: { '@type': 'Person', name: profileName },
        },
      ],
    })),
  ];

  if (enableBlog) {
    routes.push({
      path: '/blog',
      file: path.join(distDir, 'blog', 'index.html'),
      title: `Technical Articles & Engineering Blog | ${profileName}`,
      description: `Read software engineering articles, tutorials, and architecture notes by ${profileName}.`,
      noscriptSummary: `Technical articles by ${profileName}.`,
    });

    for (const post of posts) {
      routes.push({
        path: `/blog/${post.slug}`,
        file: path.join(distDir, 'blog', post.slug, 'index.html'),
        title: post.seoTitle || `${post.title} | ${profileName}`,
        description: post.seoDescription || post.excerpt,
        type: 'article',
        heading: post.title,
        noscriptSummary: post.excerpt,
        schemas: [
          {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: post.title,
            description: post.seoDescription || post.excerpt,
            url: `${siteUrl}/blog/${post.slug}`,
            author: { '@type': 'Person', name: profileName },
          },
        ],
      });
    }
  }

  for (const route of routes) {
    await fs.mkdir(path.dirname(route.file), { recursive: true });
    const rendered = injectRouteSeo(baseHtml, route);
    await fs.writeFile(route.file, rendered, 'utf8');
  }

  console.log(`✓ Prerendered static SEO HTML for ${routes.length} routes into dist/`);
}

main().catch((err) => {
  console.error('Prerender failed:', err);
  process.exit(1);
});
