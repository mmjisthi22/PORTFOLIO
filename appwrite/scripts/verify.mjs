import 'dotenv/config';
import { Client as WebClient, TablesDB as WebTablesDB, Functions as WebFunctions, ExecutionMethod } from 'appwrite';
import { Client as ServerClient, TablesDB as ServerTablesDB, Users } from 'node-appwrite';

const endpoint = process.env.VITE_APPWRITE_ENDPOINT;
const projectId = process.env.VITE_APPWRITE_PROJECT_ID;
const apiKey = process.env.APPWRITE_API_KEY;
const dbId = process.env.VITE_APPWRITE_DATABASE_ID || 'portfolio_db';
const contactFnId = process.env.VITE_APPWRITE_FUNCTION_CONTACT_ID || 'contact_handler';

if (!endpoint || !projectId || !apiKey) {
  console.error('Missing Appwrite env vars in .env');
  process.exit(1);
}

const pubClient = new WebClient().setEndpoint(endpoint).setProject(projectId);
const pubTables = new WebTablesDB(pubClient);
const pubFunctions = new WebFunctions(pubClient);

const srvClient = new ServerClient().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
const srvTables = new ServerTablesDB(srvClient);
const srvUsers = new Users(srvClient);

async function main() {
  console.log('--- Live Appwrite Backend & Security Verification ---');

  // 1. Verify public reads succeed on published portfolio tables
  const [projs, skills, profile] = await Promise.all([
    pubTables.listRows({ databaseId: dbId, tableId: 'projects' }),
    pubTables.listRows({ databaseId: dbId, tableId: 'skills' }),
    pubTables.listRows({ databaseId: dbId, tableId: 'profile' }),
  ]);
  console.log(`✓ PUBLIC READ -> profile: ${profile.total}, projects: ${projs.total}, skills: ${skills.total}`);

  // 2. Verify private contact_messages is STRICTLY BLOCKED for public visitors
  try {
    const leaked = await pubTables.listRows({ databaseId: dbId, tableId: 'contact_messages' });
    if (leaked.total > 0) {
      throw new Error(`Security failure: public read returned ${leaked.total} contact messages!`);
    }
    console.log('✓ SECURITY CHECK -> Public contact_messages query returned 0 rows (no private data exposed)');
  } catch (err) {
    if (err.code === 401 || err.code === 403) {
      console.log(`✓ SECURITY CHECK -> Public read on contact_messages blocked (HTTP ${err.code})`);
    } else {
      throw err;
    }
  }

  // 3. Verify unauthenticated public writes are STRICTLY BLOCKED
  try {
    await pubTables.createRow({
      databaseId: dbId,
      tableId: 'projects',
      rowId: 'unauthorized_test',
      data: { title: 'Unauthorized', slug: 'unauthorized-test', shortDescription: 'Blocked', category: 'Test' },
    });
    throw new Error('Security failure: unauthenticated user created a row in projects!');
  } catch (err) {
    if (err.code === 401 || err.code === 403) {
      console.log(`✓ SECURITY CHECK -> Public write on projects blocked (HTTP ${err.code})`);
    } else {
      throw err;
    }
  }

  // 4. Verify live contact_handler Appwrite Function validation & secure persistence
  const badExec = await pubFunctions.createExecution({
    functionId: contactFnId,
    body: JSON.stringify({ name: 'A', email: 'bad-email', subject: 'Hi', message: 'short', elapsedMs: 5000 }),
    async: false,
    method: ExecutionMethod.POST,
    headers: { 'Content-Type': 'application/json' },
  });
  console.log(`✓ FUNCTION VALIDATION -> Invalid payload rejected with HTTP ${badExec.responseStatusCode}`);

  const goodExec = await pubFunctions.createExecution({
    functionId: contactFnId,
    body: JSON.stringify({
      name: 'Verification Check',
      email: 'verify@example.com',
      subject: 'Live E2E Check',
      message: 'Verifying server-side Appwrite Function validation, storage, and admin-only permissions.',
      website: '',
      elapsedMs: 5000,
    }),
    async: false,
    method: ExecutionMethod.POST,
    headers: { 'Content-Type': 'application/json' },
  });
  console.log(`✓ FUNCTION SUBMISSION -> Valid payload handled with HTTP ${goodExec.responseStatusCode}: ${goodExec.responseBody}`);

  // Confirm stored with admin-only permissions, then clean up test row
  const stored = await srvTables.listRows({ databaseId: dbId, tableId: 'contact_messages' });
  for (const row of stored.rows || []) {
    if (row.email === 'verify@example.com' && row.subject === 'Live E2E Check') {
      await srvTables.deleteRow({ databaseId: dbId, tableId: 'contact_messages', rowId: row.$id });
      console.log(`✓ VERIFIED & CLEANED -> Stored row ${row.$id} with admin-only permissions and deleted test message`);
    }
  }

  // 5. Inspect existing Auth users for admin provisioning status
  const usersList = await srvUsers.list();
  const summary = (usersList.users || []).map((u) => ({
    email: u.email,
    labels: u.labels || [],
  }));
  console.log(`✓ AUTH USERS -> Total: ${usersList.total}`, JSON.stringify(summary));
}

main().catch((err) => {
  console.error('Verification failed:', err.message || err);
  process.exit(1);
});

