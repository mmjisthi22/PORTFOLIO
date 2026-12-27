import 'dotenv/config';
import { Client, ExecutionMethod, Functions, TablesDB } from 'node-appwrite';

const endpoint = (process.env.VITE_APPWRITE_ENDPOINT || '').trim();
const projectId = (process.env.VITE_APPWRITE_PROJECT_ID || '').trim();
const apiKey = (process.env.APPWRITE_API_KEY || '').trim();
const databaseId = (process.env.VITE_APPWRITE_DATABASE_ID || 'portfolio_db').trim();
const functionId = (process.env.VITE_APPWRITE_FUNCTION_CONTACT_ID || 'contact_handler').trim();

if (!endpoint || !projectId || !apiKey) {
  console.error('Missing Appwrite environment variables in .env');
  process.exit(1);
}

const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
const functions = new Functions(client);
const tablesDB = new TablesDB(client);

async function main() {
  console.log(`--- Testing live email delivery via Appwrite Function "${functionId}" ---`);

  // 1. Check /health status
  const healthExec = await functions.createExecution({
    functionId,
    async: false,
    xpath: '/health',
    method: ExecutionMethod.GET,
  });
  let health = null;
  try {
    health = JSON.parse(healthExec.responseBody || '{}');
  } catch {
    health = null;
  }
  console.log('Health check:', health || healthExec.responseBody);

  if (!health?.emailConfigured) {
    console.error(
      '\n✗ Email delivery is NOT configured on Appwrite Function "contact_handler".\n' +
        '  Set RESEND_API_KEY and CONTACT_EMAIL in .env (server-side only, never VITE_) and run `npm run appwrite:deploy-fn`.\n',
    );
    process.exit(1);
  }

  // 2. Execute live POST test and clean up the test row from contact_messages
  const nonce = Date.now().toString(36);
  const exec = await functions.createExecution({
    functionId,
    body: JSON.stringify({
      name: 'Portfolio Verification Visitor',
      email: 'visitor-reply-check@example.com',
      subject: `Resend Integration Check (${nonce})`,
      message: `Automated verification confirming Resend + Appwrite Cloud Function delivery with Reply-To support (ref: ${nonce}).`,
      website: '',
      elapsedMs: 3500,
    }),
    async: false,
    xpath: '/',
    method: ExecutionMethod.POST,
    headers: { 'Content-Type': 'application/json' },
  });

  const body = JSON.parse(exec.responseBody || '{}');
  if (body.id) {
    await tablesDB.deleteRow({ databaseId, tableId: 'contact_messages', rowId: body.id }).catch(() => {});
  }

  const detail = await functions.getExecution({ functionId, executionId: exec.$id });
  console.log('HTTP Status:', exec.responseStatusCode);
  console.log('Response:', body);
  if (detail.logs) console.log('Function logs:\n' + detail.logs.trim());
  if (detail.errors) console.error('Function errors:\n' + detail.errors.trim());

  if (body.ok && body.emailSent) {
    console.log('\n✓ SUCCESS: Resend accepted and processed the email delivery!');
  } else {
    console.error('\n✗ FAILED: Email was not delivered. Inspect the Resend error details above.');
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Email test failed:', err.message || err);
  process.exit(1);
});

