import { ExecutionMethod } from 'appwrite';
import { functions } from '../appwrite/client';
import { APPWRITE_CONFIG, isAppwriteConfigured } from '../appwrite/config';
import { contactFormSchema } from '@/utils/validation';
import { checkClientRateLimit, recordClientRateLimitHit } from '@/utils/security';

const RATE_LIMIT_KEY = 'mj_portfolio_contact_ts';
const DUPLICATE_COOLDOWN_MS = 2 * 60 * 1000;

let inFlightSubmission = null;
let lastSubmitted = { fingerprint: '', at: 0 };

function createPayloadFingerprint(data) {
  return [data.email, data.subject, data.message]
    .map((v) => String(v || '').trim().toLowerCase())
    .join('||');
}

/**
 * Submits a contact form payload securely through the server-side Appwrite Cloud Function (`contact_handler`).
 * - Never embeds Resend API keys or email credentials in frontend code.
 * - Prevents duplicate concurrent and identical back-to-back submissions.
 */
export const contactService = {
  resetDuplicateGuard() {
    inFlightSubmission = null;
    lastSubmitted = { fingerprint: '', at: 0 };
  },

  async submitMessage(rawPayload, { formLoadedAt } = {}) {
    // 1. Prevent concurrent duplicate clicks before state updates
    if (inFlightSubmission) {
      throw new Error('Your message is already being sent. Please wait a moment.');
    }

    // 2. Client-side Zod validation
    const parsed = contactFormSchema.safeParse(rawPayload);
    if (!parsed.success) {
      const firstError = parsed.error.issues?.[0]?.message || 'Please check the form fields.';
      throw new Error(firstError);
    }

    // 3. Prevent duplicate identical submission within cooldown window
    const fingerprint = createPayloadFingerprint(parsed.data);
    if (
      lastSubmitted.fingerprint &&
      lastSubmitted.fingerprint === fingerprint &&
      Date.now() - lastSubmitted.at < DUPLICATE_COOLDOWN_MS
    ) {
      throw new Error('This message was already sent. Please modify your message or wait a moment before sending again.');
    }

    // 4. Client-side cooldown guard (server enforces its own persistent rate limit too)
    const rateCheck = checkClientRateLimit(RATE_LIMIT_KEY, 3, 15 * 60 * 1000);
    if (!rateCheck.allowed) {
      const mins = Math.max(1, Math.ceil(rateCheck.retryAfterSec / 60));
      throw new Error(`You have reached the submission limit. Please try again in ~${mins} minute(s).`);
    }

    if (!isAppwriteConfigured()) {
      throw new Error(
        'The contact form backend is currently unavailable in preview mode. Please use the direct email link instead.',
      );
    }

    const elapsedMs = formLoadedAt ? Math.max(0, Date.now() - formLoadedAt) : 3000;

    const run = (async () => {
      let execution;
      try {
        execution = await functions.createExecution({
          functionId: APPWRITE_CONFIG.functions.contactHandler,
          body: JSON.stringify({
            name: parsed.data.name,
            email: parsed.data.email,
            subject: parsed.data.subject,
            message: parsed.data.message,
            website: parsed.data.website || '',
            elapsedMs,
          }),
          async: false,
          xpath: '/',
          method: ExecutionMethod.POST,
          headers: {
            'Content-Type': 'application/json',
          },
        });
      } catch (err) {
        if (err?.code === 429) {
          throw new Error('Too many requests. Please wait a moment and try again.');
        }
        throw new Error(
          'Could not reach the contact service. Please check your connection or use the email address listed here.',
        );
      }

      let responseData = null;
      try {
        responseData = execution.responseBody ? JSON.parse(execution.responseBody) : null;
      } catch {
        responseData = null;
      }

      if (execution.status === 'failed' || execution.responseStatusCode >= 400 || responseData?.ok === false) {
        if (responseData?.duplicate) {
          lastSubmitted = { fingerprint, at: Date.now() };
        }
        throw new Error(responseData?.message || 'Unable to send your message right now. Please try again.');
      }

      recordClientRateLimitHit(RATE_LIMIT_KEY);
      lastSubmitted = { fingerprint, at: Date.now() };
      return {
        ok: true,
        saved: Boolean(responseData?.saved ?? true),
        emailSent: Boolean(responseData?.emailSent),
        confirmationSent: Boolean(responseData?.confirmationSent),
        emailId: responseData?.emailId || null,
        submittedAt: responseData?.submittedAt || new Date().toISOString(),
        message: responseData?.message || 'Thank you! Your message has been sent directly to my inbox.',
      };
    })();

    inFlightSubmission = run;
    try {
      return await run;
    } finally {
      inFlightSubmission = null;
    }
  },
};
