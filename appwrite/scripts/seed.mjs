import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Client, TablesDB, Storage, ID } from 'node-appwrite';
import { InputFile } from 'node-appwrite/file';
import { DATABASE_ID } from '../schemas/collections.js';
import {
  SAMPLE_PROFILE,
  SAMPLE_HERO,
  SAMPLE_ABOUT,
  SAMPLE_SKILL_CATEGORIES,
  SAMPLE_SKILLS,
  SAMPLE_PROJECTS,
  SAMPLE_EXPERIENCE,
  SAMPLE_EDUCATION,
  SAMPLE_CERTIFICATIONS,
  SAMPLE_BLOG_CATEGORIES,
  SAMPLE_BLOG_POSTS,
  SAMPLE_SOCIAL_LINKS,
  SAMPLE_SITE_SETTINGS,
  SAMPLE_SEO_METADATA,
} from '../../src/constants/sampleData.js';

const endpoint = process.env.VITE_APPWRITE_ENDPOINT;
const projectId = process.env.VITE_APPWRITE_PROJECT_ID;
const apiKey = process.env.APPWRITE_API_KEY;

if (!endpoint || !projectId || !apiKey || projectId.includes('your_appwrite')) {
  console.error('Missing required Appwrite environment variables in .env');
  process.exit(1);
}

const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
const tablesDB = new TablesDB(client);
const storage = new Storage(client);

function stripMeta(doc, omitKeys = []) {
  const clean = { ...doc };
  delete clean.$id;
  delete clean.isSample;
  delete clean.avatarUrl;
  delete clean.resumeUrl;
  delete clean.portraitUrl;
  delete clean.thumbnailUrl;
  delete clean.screenshotUrls;
  delete clean.imageUrl;
  delete clean.featuredImageUrl;
  delete clean.ogImageUrl;
  delete clean.contactNotificationEmail;
  for (const key of omitKeys) delete clean[key];
  return clean;
}

async function upsert(tableId, rowId, data) {
  try {
    await tablesDB.getRow({ databaseId: DATABASE_ID, tableId, rowId });
    console.log(`  · Skipped existing ${tableId}/${rowId}`);
  } catch (err) {
    if (err.code === 404) {
      await tablesDB.createRow({
        databaseId: DATABASE_ID,
        tableId,
        rowId,
        data,
      });
      console.log(`  ✓ Seeded ${tableId}/${rowId}`);
    } else {
      throw err;
    }
  }
}

async function uploadHeroPortrait() {
  const portraitPath = path.join(process.cwd(), 'assets', 'HERO.png');
  const bucketId = process.env.VITE_APPWRITE_BUCKET_PROFILE || 'portfolio_media';
  try {
    await fs.access(portraitPath);
    const existing = await storage.listFiles({ bucketId });
    const found = (existing.files || []).find((f) => f.name === 'HERO.png');
    if (found) {
      console.log(`  · Reusing existing ${bucketId}/HERO.png (${found.$id})`);
      return found.$id;
    }
    const uploaded = await storage.createFile({
      bucketId,
      fileId: ID.unique(),
      file: InputFile.fromPath(portraitPath, 'HERO.png'),
    });
    console.log(`✓ Uploaded assets/HERO.png to ${bucketId} (${uploaded.$id})`);
    return uploaded.$id;
  } catch (err) {
    console.warn(`! Skipped HERO.png upload: ${err.message}`);
    return '';
  }
}

async function main() {
  console.log('--- Seeding Initial Editable Portfolio Content ---');
  const heroFileId = await uploadHeroPortrait();

  await upsert('profile', SAMPLE_PROFILE.$id, {
    ...stripMeta(SAMPLE_PROFILE),
    avatarFileId: heroFileId,
  });

  await upsert('hero_content', SAMPLE_HERO.$id, {
    ...stripMeta(SAMPLE_HERO),
    portraitFileId: heroFileId,
  });

  await upsert('about_content', SAMPLE_ABOUT.$id, stripMeta(SAMPLE_ABOUT));
  await upsert('site_settings', SAMPLE_SITE_SETTINGS.$id, stripMeta(SAMPLE_SITE_SETTINGS));

  for (const item of SAMPLE_SKILL_CATEGORIES) {
    await upsert('skill_categories', item.$id, stripMeta(item));
  }
  for (const item of SAMPLE_SKILLS) {
    await upsert('skills', item.$id, stripMeta(item));
  }
  for (const item of SAMPLE_PROJECTS) {
    await upsert('projects', item.$id, stripMeta(item));
  }
  for (const item of SAMPLE_EXPERIENCE) {
    await upsert('experience', item.$id, stripMeta(item));
  }
  for (const item of SAMPLE_EDUCATION) {
    await upsert('education', item.$id, stripMeta(item));
  }
  for (const item of SAMPLE_CERTIFICATIONS) {
    await upsert('certifications', item.$id, stripMeta(item));
  }
  for (const item of SAMPLE_BLOG_CATEGORIES) {
    await upsert('blog_categories', item.$id, stripMeta(item));
  }
  for (const item of SAMPLE_BLOG_POSTS) {
    await upsert('blog_posts', item.$id, stripMeta(item));
  }
  for (const item of SAMPLE_SOCIAL_LINKS) {
    await upsert('social_links', item.$id, stripMeta(item));
  }
  for (const item of SAMPLE_SEO_METADATA) {
    await upsert('seo_metadata', item.$id, stripMeta(item));
  }

  console.log('\n✓ Initial sample content seeded! Sign in at /admin/login to customize everything.');
}

main().catch((err) => {
  console.error('Seeding failed:', err.message || err);
  process.exit(1);
});
