import 'dotenv/config';
import { Client, TablesDB, Storage, Teams, Permission, Role, Compression } from 'node-appwrite';
import { COLLECTIONS_SCHEMA, DATABASE_ID, DATABASE_NAME } from '../schemas/collections.js';
import { BUCKETS_SCHEMA } from '../schemas/buckets.js';

const endpoint = process.env.VITE_APPWRITE_ENDPOINT;
const projectId = process.env.VITE_APPWRITE_PROJECT_ID;
const apiKey = process.env.APPWRITE_API_KEY;
const adminLabel = process.env.VITE_APPWRITE_ADMIN_LABEL || 'admin';
const adminTeamId = process.env.APPWRITE_ADMIN_TEAM_ID || 'admins';

if (!endpoint || !projectId || !apiKey || projectId.includes('your_appwrite')) {
  console.error('Missing required env variables: VITE_APPWRITE_ENDPOINT, VITE_APPWRITE_PROJECT_ID, APPWRITE_API_KEY');
  console.error('Copy .env.example to .env and fill in your Appwrite project details first.');
  process.exit(1);
}

const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
const tablesDB = new TablesDB(client);
const storage = new Storage(client);
const teams = new Teams(client);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function buildPermissions(publicRead) {
  const perms = [
    Permission.read(Role.label(adminLabel)),
    Permission.create(Role.label(adminLabel)),
    Permission.update(Role.label(adminLabel)),
    Permission.delete(Role.label(adminLabel)),
    Permission.read(Role.team(adminTeamId)),
    Permission.create(Role.team(adminTeamId)),
    Permission.update(Role.team(adminTeamId)),
    Permission.delete(Role.team(adminTeamId)),
  ];
  if (publicRead) {
    perms.unshift(Permission.read(Role.any()));
  }
  return perms;
}

async function ensureAdminTeam() {
  try {
    await teams.get({ teamId: adminTeamId });
    console.log(`✓ Admin team "${adminTeamId}" already exists.`);
  } catch (err) {
    if (err.code === 404) {
      await teams.create({ teamId: adminTeamId, name: 'Portfolio Administrators' });
      console.log(`✓ Created admin team "${adminTeamId}".`);
    } else {
      throw err;
    }
  }
}

async function ensureDatabase() {
  try {
    await tablesDB.get({ databaseId: DATABASE_ID });
    console.log(`✓ Database "${DATABASE_ID}" already exists.`);
  } catch (err) {
    if (err.code === 404) {
      await tablesDB.create({ databaseId: DATABASE_ID, name: DATABASE_NAME, enabled: true });
      console.log(`✓ Created database "${DATABASE_ID}".`);
    } else {
      throw err;
    }
  }
}

async function ensureColumn(tableId, attr) {
  try {
    const common = {
      databaseId: DATABASE_ID,
      tableId,
      key: attr.key,
      required: Boolean(attr.required),
      xdefault: attr.required || attr.array ? undefined : attr.default,
      array: Boolean(attr.array),
    };

    switch (attr.type) {
      case 'string':
        await tablesDB.createStringColumn({ ...common, size: attr.size || 255 });
        break;
      case 'email':
        await tablesDB.createEmailColumn(common);
        break;
      case 'boolean':
        await tablesDB.createBooleanColumn(common);
        break;
      case 'integer':
        await tablesDB.createIntegerColumn({
          ...common,
          min: attr.min,
          max: attr.max,
        });
        break;
      case 'float':
        await tablesDB.createFloatColumn({
          ...common,
          min: attr.min,
          max: attr.max,
        });
        break;
      default:
        throw new Error(`Unsupported column type: ${attr.type}`);
    }
  } catch (err) {
    if (err.code === 409) return;
    throw err;
  }
}

async function waitForColumnsAvailable(tableId, expectedKeys) {
  const maxAttempts = 30;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const res = await tablesDB.listColumns({ databaseId: DATABASE_ID, tableId });
    const byKey = new Map((res.columns || []).map((c) => [c.key, c.status]));
    const allReady = expectedKeys.every((k) => byKey.get(k) === 'available');
    if (allReady) return;
    await sleep(1000);
  }
}

async function ensureTable(col) {
  const permissions = buildPermissions(col.publicRead);

  try {
    await tablesDB.getTable({ databaseId: DATABASE_ID, tableId: col.id });
    await tablesDB.updateTable({
      databaseId: DATABASE_ID,
      tableId: col.id,
      name: col.name,
      permissions,
      rowSecurity: true,
      enabled: true,
    });
    console.log(`✓ Synced table "${col.id}"`);
  } catch (err) {
    if (err.code === 404) {
      await tablesDB.createTable({
        databaseId: DATABASE_ID,
        tableId: col.id,
        name: col.name,
        permissions,
        rowSecurity: true,
        enabled: true,
      });
      console.log(`✓ Created table "${col.id}"`);
    } else {
      throw err;
    }
  }

  for (const attr of col.attributes) {
    await ensureColumn(col.id, attr);
  }

  await waitForColumnsAvailable(
    col.id,
    col.attributes.map((a) => a.key),
  );

  if (col.indexes?.length) {
    for (const idx of col.indexes) {
      try {
        await tablesDB.createIndex({
          databaseId: DATABASE_ID,
          tableId: col.id,
          key: idx.key,
          type: idx.type,
          columns: idx.attributes,
        });
      } catch (err) {
        if (err.code !== 409) {
          console.warn(`  ! Index "${idx.key}" on "${col.id}" skipped: ${err.message}`);
        }
      }
    }
  }
}

async function ensureBuckets() {
  // Resolve configured bucket IDs from env (supports both 6 distinct buckets on Pro/Self-hosted
  // and 1 unified bucket like "portfolio_media" on Appwrite Cloud Free Plan).
  const envIdMap = {
    profile_images: process.env.VITE_APPWRITE_BUCKET_PROFILE || 'profile_images',
    project_thumbnails: process.env.VITE_APPWRITE_BUCKET_PROJECT_THUMBNAILS || 'project_thumbnails',
    project_screenshots: process.env.VITE_APPWRITE_BUCKET_PROJECT_SCREENSHOTS || 'project_screenshots',
    certification_images: process.env.VITE_APPWRITE_BUCKET_CERTIFICATIONS || 'certification_images',
    blog_images: process.env.VITE_APPWRITE_BUCKET_BLOG || 'blog_images',
    resume_files: process.env.VITE_APPWRITE_BUCKET_RESUME || 'resume_files',
  };

  const mergedById = new Map();
  for (const bucket of BUCKETS_SCHEMA) {
    const resolvedId = (envIdMap[bucket.id] || bucket.id).trim();
    const existing = mergedById.get(resolvedId);
    if (!existing) {
      mergedById.set(resolvedId, {
        ...bucket,
        id: resolvedId,
        name: resolvedId === 'portfolio_media' ? 'Portfolio Media & Resume' : bucket.name,
        allowedFileExtensions: [...bucket.allowedFileExtensions],
      });
    } else {
      existing.maximumFileSize = Math.max(existing.maximumFileSize, bucket.maximumFileSize);
      existing.allowedFileExtensions = Array.from(
        new Set([...existing.allowedFileExtensions, ...bucket.allowedFileExtensions]),
      );
      existing.publicRead = existing.publicRead || bucket.publicRead;
    }
  }

  for (const bucket of mergedById.values()) {
    const permissions = buildPermissions(bucket.publicRead);
    try {
      await storage.getBucket({ bucketId: bucket.id });
      await storage.updateBucket({
        bucketId: bucket.id,
        name: bucket.name,
        permissions,
        fileSecurity: false,
        enabled: true,
        maximumFileSize: bucket.maximumFileSize,
        allowedFileExtensions: bucket.allowedFileExtensions,
        compression: Compression.Gzip,
        encryption: true,
        antivirus: true,
      });
      console.log(`✓ Synced bucket "${bucket.id}" (${bucket.allowedFileExtensions.join(', ')})`);
    } catch (err) {
      if (err.code === 404) {
        await storage.createBucket({
          bucketId: bucket.id,
          name: bucket.name,
          permissions,
          fileSecurity: false,
          enabled: true,
          maximumFileSize: bucket.maximumFileSize,
          allowedFileExtensions: bucket.allowedFileExtensions,
          compression: Compression.Gzip,
          encryption: true,
          antivirus: true,
        });
        console.log(`✓ Created bucket "${bucket.id}" (${bucket.allowedFileExtensions.join(', ')})`);
      } else {
        throw err;
      }
    }
  }
}

async function main() {
  console.log('--- MJ Portfolio Appwrite Provisioning (TablesDB + Storage) ---');
  await ensureAdminTeam();
  await ensureDatabase();

  for (const col of COLLECTIONS_SCHEMA) {
    await ensureTable(col);
  }

  await ensureBuckets();
  console.log('\n✓ Appwrite backend provisioning complete!');
}

main().catch((err) => {
  console.error('Setup failed:', err.message || err);
  process.exit(1);
});
