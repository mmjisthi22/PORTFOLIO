import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { Adapter, BuildRuntime, Client, Framework, ID, Project, Proxy, Sites } from 'node-appwrite';
import { InputFile } from 'node-appwrite/file';

const endpoint = (process.env.VITE_APPWRITE_ENDPOINT || '').trim();
const projectId = (process.env.VITE_APPWRITE_PROJECT_ID || '').trim();
const apiKey = (process.env.APPWRITE_API_KEY || '').trim();
const siteId = (process.env.APPWRITE_SITE_ID || 'mj-portfolio').trim();
const siteName = (process.env.APPWRITE_SITE_NAME || 'MJ Portfolio').trim();

if (!endpoint || !projectId || !apiKey) {
  console.error('Missing VITE_APPWRITE_ENDPOINT, VITE_APPWRITE_PROJECT_ID, or APPWRITE_API_KEY in .env');
  process.exit(1);
}

const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
const sites = new Sites(client);
const proxy = new Proxy(client);
const project = new Project(client);

async function upsertSiteVariable(key, value, secret = false) {
  const existing = await sites.listVariables({ siteId });
  const match = (existing.variables || []).find((v) => v.key === key);
  if (match) {
    await sites.updateVariable({
      siteId,
      variableId: match.$id,
      key,
      value,
      secret,
    });
  } else {
    await sites.createVariable({
      siteId,
      variableId: ID.unique(),
      key,
      value,
      secret,
    });
  }
}

async function ensureSiteDomain() {
  const rulesRes = await proxy.listRules();
  const existingRule = (rulesRes.rules || []).find(
    (r) => r.deploymentResourceType === 'site' && r.deploymentResourceId === siteId,
  );
  if (existingRule?.domain) {
    console.log(`✓ Using existing Appwrite Site domain: https://${existingRule.domain}`);
    return existingRule.domain;
  }

  const candidates = [
    process.env.APPWRITE_SITE_DOMAIN?.trim(),
    `${siteId}.appwrite.network`,
    `${siteId}-dev.appwrite.network`,
    `${siteId}-${projectId.slice(-6)}.appwrite.network`,
  ].filter(Boolean);

  for (const domain of candidates) {
    try {
      const rule = await proxy.createSiteRule({ domain, siteId });
      console.log(`✓ Bound Appwrite Site domain: https://${rule.domain}`);
      return rule.domain;
    } catch (err) {
      if (err?.code === 409) {
        console.log(`! Domain ${domain} already taken, trying next candidate...`);
        continue;
      }
      throw err;
    }
  }

  throw new Error('Could not allocate an available *.appwrite.network domain for this site.');
}

async function ensureWebPlatform(hostname, label) {
  const existing = await project.listPlatforms();
  const match = (existing.platforms || []).find(
    (p) => p.type === 'web' && String(p.hostname || '').toLowerCase() === hostname.toLowerCase(),
  );
  if (match) {
    console.log(`✓ Web platform already registered in Appwrite: ${hostname}`);
    return;
  }

  await project.createWebPlatform({
    platformId: ID.unique(),
    name: label,
    hostname,
  });
  console.log(`✓ Registered Appwrite Web Platform for CORS/auth: ${hostname}`);
}

async function main() {
  console.log(`--- Deploying Website to Appwrite Sites (${siteId}) ---`);

  const siteConfig = {
    siteId,
    name: siteName,
    framework: Framework.Vite,
    buildRuntime: BuildRuntime.Node22,
    adapter: Adapter.Static,
    enabled: true,
    logging: true,
    installCommand: 'npm install',
    buildCommand: 'npm run build',
    outputDirectory: 'dist',
    fallbackFile: 'index.html',
  };

  try {
    await sites.get({ siteId });
    await sites.update(siteConfig);
    console.log(`✓ Updated Appwrite Site "${siteId}"`);
  } catch (err) {
    if (err?.code === 404) {
      await sites.create(siteConfig);
      console.log(`✓ Created Appwrite Site "${siteId}"`);
    } else {
      throw err;
    }
  }

  const domain = await ensureSiteDomain();
  const siteUrl = `https://${domain}`;

  // Register exact site hostname as an Appwrite Web Platform so CORS & admin sessions work cleanly
  await ensureWebPlatform(domain, `${siteName} (Appwrite Sites)`);

  // Configure ONLY public VITE_* build variables (NEVER add APPWRITE_API_KEY or RESEND_API_KEY here!)
  const publicBuildVars = {
    VITE_APPWRITE_ENDPOINT: endpoint,
    VITE_APPWRITE_PROJECT_ID: projectId,
    VITE_APPWRITE_DATABASE_ID: (process.env.VITE_APPWRITE_DATABASE_ID || 'portfolio_db').trim(),
    VITE_APPWRITE_FUNCTION_CONTACT_ID: (process.env.VITE_APPWRITE_FUNCTION_CONTACT_ID || 'contact_handler').trim(),
    VITE_APPWRITE_ADMIN_LABEL: (process.env.VITE_APPWRITE_ADMIN_LABEL || 'admin').trim(),
    VITE_APPWRITE_BUCKET_PROFILE: (process.env.VITE_APPWRITE_BUCKET_PROFILE || 'portfolio_media').trim(),
    VITE_APPWRITE_BUCKET_PROJECT_THUMBNAILS: (
      process.env.VITE_APPWRITE_BUCKET_PROJECT_THUMBNAILS || 'portfolio_media'
    ).trim(),
    VITE_APPWRITE_BUCKET_PROJECT_SCREENSHOTS: (
      process.env.VITE_APPWRITE_BUCKET_PROJECT_SCREENSHOTS || 'portfolio_media'
    ).trim(),
    VITE_APPWRITE_BUCKET_CERTIFICATIONS: (
      process.env.VITE_APPWRITE_BUCKET_CERTIFICATIONS || 'portfolio_media'
    ).trim(),
    VITE_APPWRITE_BUCKET_BLOG: (process.env.VITE_APPWRITE_BUCKET_BLOG || 'portfolio_media').trim(),
    VITE_APPWRITE_BUCKET_RESUME: (process.env.VITE_APPWRITE_BUCKET_RESUME || 'portfolio_media').trim(),
    VITE_SITE_URL: siteUrl,
  };

  for (const [key, value] of Object.entries(publicBuildVars)) {
    await upsertSiteVariable(key, value, false);
  }
  console.log(`✓ Configured ${Object.keys(publicBuildVars).length} public VITE_* build variables on Appwrite Site`);

  // Package clean frontend build inputs into a tar.gz (excludes .env, node_modules, dist, .git, and secrets)
  const tmpArchive = path.join(os.tmpdir(), `mj-portfolio-site-${Date.now()}.tar.gz`);
  const entries = ['package.json', 'package-lock.json', 'index.html', 'vite.config.js', 'src', 'public', 'scripts'];

  execFileSync('tar', ['-czf', tmpArchive, '-C', process.cwd(), ...entries], { stdio: 'inherit' });

  try {
    const stat = await fs.stat(tmpArchive);
    console.log(`✓ Packaged source archive (${(stat.size / 1024).toFixed(1)} KB)`);

    const deployment = await sites.createDeployment({
      siteId,
      code: InputFile.fromPath(tmpArchive, 'code.tar.gz'),
      activate: true,
      installCommand: 'npm install',
      buildCommand: 'npm run build',
      outputDirectory: 'dist',
    });
    console.log(`✓ Uploaded deployment ${deployment.$id} (status: ${deployment.status})`);

    // Poll until Appwrite Cloud finishes building and activating the site
    for (let i = 0; i < 90; i += 1) {
      await new Promise((r) => setTimeout(r, 3000));
      const latest = await sites.getDeployment({ siteId, deploymentId: deployment.$id });
      if (latest.status === 'ready') {
        console.log(`✓ Appwrite Site deployment ${latest.$id} is READY and LIVE!`);
        console.log(`✓ Live URL: ${siteUrl}`);
        console.log(`✓ Build duration: ${latest.buildDuration ?? '?'}s`);
        return;
      }
      if (latest.status === 'failed') {
        console.error('--- Appwrite Build Logs ---');
        if (latest.buildLogs) console.error(latest.buildLogs);
        if (latest.buildStderr) console.error(latest.buildStderr);
        throw new Error(`Site deployment ${latest.$id} failed.`);
      }
      if (i % 5 === 0) {
        console.log(`  ... building (${latest.status}) [${(i + 1) * 3}s]`);
      }
    }
    throw new Error('Timed out waiting for Appwrite Site build to complete.');
  } finally {
    await fs.rm(tmpArchive, { force: true }).catch(() => {});
  }
}

main().catch((err) => {
  console.error('Appwrite Site deployment failed:', err.message || err);
  process.exit(1);
});

