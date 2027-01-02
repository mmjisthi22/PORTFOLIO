import 'dotenv/config';
import sharp from 'sharp';
import { Client, Storage, TablesDB } from 'node-appwrite';
import {
  buildProjectThemeFromRgb,
  extractDominantRgbFromPixels,
  parseProjectThemeConfig,
  serializeProjectThemeConfig,
} from '../../src/utils/projectTheme.js';

const endpoint = (process.env.VITE_APPWRITE_ENDPOINT || '').trim();
const projectId = (process.env.VITE_APPWRITE_PROJECT_ID || '').trim();
const apiKey = (process.env.APPWRITE_API_KEY || '').trim();
const databaseId = (process.env.VITE_APPWRITE_DATABASE_ID || 'portfolio_db').trim();
const thumbBucketId = (process.env.VITE_APPWRITE_BUCKET_PROJECT_THUMBNAILS || 'portfolio_media').trim();

if (!endpoint || !projectId || !apiKey) {
  console.error('Missing VITE_APPWRITE_ENDPOINT, VITE_APPWRITE_PROJECT_ID, or APPWRITE_API_KEY in .env');
  process.exit(1);
}

const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
const tablesDB = new TablesDB(client);
const storage = new Storage(client);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function ensureThemeConfigColumn() {
  try {
    await tablesDB.createStringColumn({
      databaseId,
      tableId: 'projects',
      key: 'themeConfig',
      size: 2000,
      required: false,
      xdefault: '',
      array: false,
    });
    console.log('✓ Created "themeConfig" column on projects table.');
  } catch (err) {
    if (err?.code === 409) {
      console.log('✓ Column "themeConfig" already exists on projects table.');
    } else {
      throw err;
    }
  }

  // Wait until column status becomes "available"
  for (let i = 0; i < 30; i += 1) {
    const res = await tablesDB.listColumns({ databaseId, tableId: 'projects' });
    const col = (res.columns || []).find((c) => c.key === 'themeConfig');
    if (col?.status === 'available') {
      console.log('✓ Column "themeConfig" is available.');
      return;
    }
    await sleep(1000);
  }
  throw new Error('Timed out waiting for themeConfig column to become available.');
}

async function backfillExistingProjectThemes() {
  const { rows } = await tablesDB.listRows({ databaseId, tableId: 'projects' });
  console.log(`Checking ${rows.length} existing project(s) for stored themeConfig...`);

  for (const row of rows) {
    if (parseProjectThemeConfig(row.themeConfig)) {
      console.log(`  - ${row.title}: already has themeConfig, preserving.`);
      continue;
    }

    if (!row.thumbnailFileId) {
      console.log(`  - ${row.title}: no thumbnail uploaded, leaving themeConfig empty (uses default).`);
      continue;
    }

    try {
      const arrBuf = await storage.getFileView({
        bucketId: thumbBucketId,
        fileId: row.thumbnailFileId,
      });
      const buf = Buffer.from(arrBuf);
      const { data, info } = await sharp(buf)
        .resize(64, 64, { fit: 'cover' })
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

      const dominant = extractDominantRgbFromPixels(data, info.width, info.height);
      if (!dominant) {
        console.log(`  - ${row.title}: thumbnail is monochrome, leaving default.`);
        continue;
      }

      const theme = buildProjectThemeFromRgb(dominant.r, dominant.g, dominant.b);
      const serialized = serializeProjectThemeConfig(theme);

      await tablesDB.updateRow({
        databaseId,
        tableId: 'projects',
        rowId: row.$id,
        data: { themeConfig: serialized },
      });
      console.log(`  ✓ Backfilled "${row.title}" themeConfig -> primary=${theme.primary}, bg=${theme.background}`);
    } catch (err) {
      console.warn(`  ! Skipped thumbnail analysis for "${row.title}": ${err.message}`);
    }
  }
}

async function main() {
  await ensureThemeConfigColumn();
  await backfillExistingProjectThemes();
  console.log('✓ Appwrite project theme migration completed safely.');
}

main().catch((err) => {
  console.error('Migration failed:', err.message || err);
  process.exit(1);
});
