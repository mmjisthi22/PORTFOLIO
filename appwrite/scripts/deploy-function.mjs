import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { Client, Functions, ID, Query, Role, TablesDB } from 'node-appwrite';
import { InputFile } from 'node-appwrite/file';

const endpoint = process.env.VITE_APPWRITE_ENDPOINT;
const projectId = process.env.VITE_APPWRITE_PROJECT_ID;
const apiKey = process.env.APPWRITE_API_KEY;
const functionId = process.env.VITE_APPWRITE_FUNCTION_CONTACT_ID || 'contact_handler';
const databaseId = process.env.VITE_APPWRITE_DATABASE_ID || 'portfolio_db';
const adminLabel = process.env.VITE_APPWRITE_ADMIN_LABEL || 'admin';
const adminTeamId = process.env.APPWRITE_ADMIN_TEAM_ID || 'admins';

if (!endpoint || !projectId || !apiKey) {
  console.error('Missing required Appwrite environment variables in .env');
  process.exit(1);
}

const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
const functions = new Functions(client);
const tablesDB = new TablesDB(client);

async function pickNodeRuntime() {
  const runtimes = await functions.listRuntimes();
  const nodeRuntimes = (runtimes.runtimes || [])
    .filter((r) => String(r.$id).startsWith('node-'))
    .sort((a, b) => String(b.$id).localeCompare(String(a.$id), undefined, { numeric: true }));

  const chosen = nodeRuntimes.find((r) => r.$id === 'node-22' || r.$id === 'node-20.0' || r.$id === 'node-20') || nodeRuntimes[0];
  if (!chosen) {
    throw new Error('No Node.js function runtime found on Appwrite server.');
  }
  return chosen.$id;
}

async function upsertVariable(key, value, secret = false) {
  const existing = await functions.listVariables({ functionId });
  const match = (existing.variables || []).find((v) => v.key === key);
  if (match) {
    await functions.updateVariable({
      functionId,
      variableId: match.$id,
      key,
      value,
      secret,
    });
  } else {
    await functions.createVariable({
      functionId,
      variableId: ID.unique(),
      key,
      value,
      secret,
    });
  }
}

async function main() {
  console.log('--- Deploying Appwrite Function: contact_handler ---');
  const runtime = await pickNodeRuntime();
  console.log(`✓ Selected Node runtime: ${runtime}`);

  try {
    await functions.get({ functionId });
    await functions.update({
      functionId,
      name: 'Contact Form Handler',
      runtime,
      execute: [Role.any()],
      timeout: 15,
      enabled: true,
      logging: true,
      entrypoint: 'src/main.js',
      commands: 'npm install',
    });
    console.log(`✓ Updated function "${functionId}"`);
  } catch (err) {
    if (err.code === 404) {
      await functions.create({
        functionId,
        name: 'Contact Form Handler',
        runtime,
        execute: [Role.any()],
        timeout: 15,
        enabled: true,
        logging: true,
        entrypoint: 'src/main.js',
        commands: 'npm install',
      });
      console.log(`✓ Created function "${functionId}"`);
    } else {
      throw err;
    }
  }

  // Configure runtime environment variables securely inside Appwrite Function
  const existingVars = await functions.listVariables({ functionId });
  const existingMap = new Map((existingVars.variables || []).map((v) => [v.key, v]));

  const rateLimitSalt = crypto.randomBytes(24).toString('hex');
  await upsertVariable('APPWRITE_API_KEY', apiKey, true);
  await upsertVariable('DATABASE_ID', databaseId, false);
  await upsertVariable('CONTACT_COLLECTION_ID', 'contact_messages', false);
  await upsertVariable('PROFILE_COLLECTION_ID', 'profile', false);
  await upsertVariable('ADMIN_LABEL', adminLabel, false);
  await upsertVariable('ADMIN_TEAM_ID', adminTeamId, false);
  if (!existingMap.has('RATE_LIMIT_SALT')) {
    await upsertVariable('RATE_LIMIT_SALT', rateLimitSalt, true);
  }

  // Sync recipient email from .env (CONTACT_EMAIL or CONTACT_NOTIFY_EMAIL) OR live Appwrite profile table
  let contactEmail = (process.env.CONTACT_EMAIL || process.env.CONTACT_NOTIFY_EMAIL || '').trim();
  if (!contactEmail) {
    try {
      const profileRes = await tablesDB.listRows({
        databaseId,
        tableId: 'profile',
        queries: [Query.limit(1)],
      });
      const candidate = String(profileRes.rows?.[0]?.email || '').trim();
      if (candidate && !candidate.endsWith('@yourdomain.com')) {
        contactEmail = candidate;
      }
    } catch {
      // Ignore profile lookup errors
    }
  }
  if (contactEmail) {
    await upsertVariable('CONTACT_EMAIL', contactEmail, false);
    await upsertVariable('CONTACT_NOTIFY_EMAIL', contactEmail, false);
    console.log(`✓ Synced CONTACT_EMAIL (${contactEmail})`);
  }

  // Sync optional email provider credentials from .env only when provided
  // (never wipes secrets configured directly in Appwrite Console)
  const optionalProviderVars = [
    { key: 'RESEND_API_KEY', secret: true },
    { key: 'EMAIL_FROM', secret: false },
    { key: 'SMTP_HOST', secret: false },
    { key: 'SMTP_PORT', secret: false },
    { key: 'SMTP_SECURE', secret: false },
    { key: 'SMTP_USER', secret: false },
    { key: 'SMTP_PASS', secret: true },
    { key: 'BREVO_API_KEY', secret: true },
    { key: 'EMAIL_FROM_ADDRESS', secret: false },
    { key: 'EMAIL_FROM_NAME', secret: false },
    { key: 'REQUIRE_EMAIL_DELIVERY', secret: false },
  ];

  const syncedProviders = [];
  for (const item of optionalProviderVars) {
    const val = (process.env[item.key] || '').trim();
    if (val) {
      await upsertVariable(item.key, val, item.secret);
      syncedProviders.push(item.key);
    }
  }

  const finalVars = await functions.listVariables({ functionId });
  const finalKeys = new Set((finalVars.variables || []).map((v) => v.key));
  const hasProvider =
    finalKeys.has('RESEND_API_KEY') ||
    (finalKeys.has('SMTP_USER') && finalKeys.has('SMTP_PASS')) ||
    finalKeys.has('BREVO_API_KEY');

  console.log('✓ Configured server-side environment variables inside Appwrite Function');
  if (syncedProviders.length > 0) {
    console.log(`✓ Synced email provider variables: ${syncedProviders.join(', ')}`);
  }
  if (!hasProvider) {
    console.log(
      'ℹ No server SMTP/API provider configured (free client-side FormSubmit AJAX delivery handles email notifications automatically, or add RESEND_API_KEY / SMTP_USER+SMTP_PASS / BREVO_API_KEY in .env for server-side delivery).',
    );
  }

  // Package appwrite/functions/contact-handler into a tar.gz deployment archive
  const fnDir = path.join(process.cwd(), 'appwrite', 'functions', 'contact-handler');
  const tmpArchive = path.join(process.cwd(), 'appwrite', 'functions', 'contact-handler.tar.gz');

  execFileSync('tar', ['-czf', tmpArchive, '-C', fnDir, 'package.json', 'src'], { stdio: 'inherit' });

  try {
    const deployment = await functions.createDeployment({
      functionId,
      code: InputFile.fromPath(tmpArchive, 'code.tar.gz'),
      activate: true,
      entrypoint: 'src/main.js',
      commands: 'npm install',
    });
    console.log(`✓ Uploaded deployment ${deployment.$id} (status: ${deployment.status})`);

    // Poll until build completes
    for (let i = 0; i < 40; i += 1) {
      await new Promise((r) => setTimeout(r, 2500));
      const latest = await functions.getDeployment({ functionId, deploymentId: deployment.$id });
      if (latest.status === 'ready') {
        console.log(`✓ Function "${functionId}" build is READY and active!`);
        return;
      }
      if (latest.status === 'failed') {
        throw new Error(`Function build failed: ${latest.buildStderr || latest.buildLogs || 'See Appwrite Console'}`);
      }
    }
    console.log('! Function deployment still building in Appwrite Cloud — check Appwrite Console -> Functions.');
  } finally {
    await fs.rm(tmpArchive, { force: true }).catch(() => {});
  }
}

main().catch((err) => {
  console.error('Function deployment failed:', err.message || err);
  process.exit(1);
});

