import crypto from 'node:crypto';
import { Client, TablesDB, ID, Permission, Query, Role } from 'node-appwrite';
import nodemailer from 'nodemailer';

/**
 * Appwrite Function: Secure Contact Form Handler & Email Delivery (Appwrite 1.8+ TablesDB)
 *
 * Security & reliability controls implemented server-side:
 * 1. Strict input validation & sanitization (length limits, email regex, control-char stripping).
 * 2. Honeypot trap check + minimum submission timing check against automated bots.
 * 3. Server-side duplicate-submission protection (rejects identical message repeats within 5 min).
 * 4. Persistent rate limiting via Appwrite TablesDB (max 3 distinct submissions per 15 min).
 * 5. Admin-only row permissions (public visitors can NEVER read contact_messages).
 * 6. Direct server-side email delivery to configured email (Resend API, SMTP via Nodemailer, or Brevo API),
 *    automatically falling back to the owner's profile.email in Appwrite when CONTACT_NOTIFY_EMAIL is unset.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_PER_WINDOW = 3;
const WINDOW_MINUTES = 15;
const DUPLICATE_WINDOW_MINUTES = 5;

function cleanText(value, maxLen) {
  return Array.from(String(value ?? ''))
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code === 9 || code === 10 || code === 13 || (code >= 32 && code !== 127);
    })
    .join('')
    .trim()
    .slice(0, maxLen);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function hashIdentifier(value, salt) {
  return crypto
    .createHmac('sha256', salt || 'mj-portfolio-rate-limit')
    .update(String(value).toLowerCase())
    .digest('hex');
}

function buildEmailTemplates({ name, email, subject, message, submittedAt }) {
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeSubject = escapeHtml(subject);
  const safeMessage = escapeHtml(message).replace(/\r?\n/g, '<br />');
  const replyHref = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(`Re: ${subject}`)}`;
  const dateObj = new Date(submittedAt);
  const formattedTime = Number.isNaN(dateObj.getTime())
    ? String(submittedAt)
    : `${dateObj.toUTCString()} (${dateObj.toISOString()})`;

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>New Portfolio Inquiry – ${safeName}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#18181b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f4f4f5;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e4e4e7;">
            <!-- Header Banner -->
            <tr>
              <td style="background-color:#09090b;padding:24px 28px;border-bottom:3px solid #ff5c00;">
                <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:#ff7a29;">
                  MJ Portfolio · Contact Notification
                </p>
                <h1 style="margin:8px 0 0;font-size:22px;line-height:1.3;font-weight:700;color:#ffffff;">
                  New Portfolio Inquiry – ${safeName}
                </h1>
              </td>
            </tr>

            <!-- Visitor Metadata -->
            <tr>
              <td style="padding:24px 28px 16px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#fafafa;border:1px solid #e4e4e7;border-radius:12px;">
                  <tr>
                    <td style="padding:14px 18px;border-bottom:1px solid #e4e4e7;font-size:13px;color:#71717a;width:120px;"><strong>Visitor Name</strong></td>
                    <td style="padding:14px 18px;border-bottom:1px solid #e4e4e7;font-size:14px;color:#09090b;font-weight:600;">${safeName}</td>
                  </tr>
                  <tr>
                    <td style="padding:14px 18px;border-bottom:1px solid #e4e4e7;font-size:13px;color:#71717a;"><strong>Email</strong></td>
                    <td style="padding:14px 18px;border-bottom:1px solid #e4e4e7;font-size:14px;">
                      <a href="mailto:${safeEmail}" style="color:#ea580c;text-decoration:none;font-weight:600;">${safeEmail}</a>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:14px 18px;border-bottom:1px solid #e4e4e7;font-size:13px;color:#71717a;"><strong>Topic / Subject</strong></td>
                    <td style="padding:14px 18px;border-bottom:1px solid #e4e4e7;font-size:14px;color:#18181b;">${safeSubject}</td>
                  </tr>
                  <tr>
                    <td style="padding:14px 18px;font-size:13px;color:#71717a;"><strong>Submitted</strong></td>
                    <td style="padding:14px 18px;font-size:13px;color:#3f3f46;">${escapeHtml(formattedTime)}</td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Message Body -->
            <tr>
              <td style="padding:8px 28px 24px;">
                <p style="margin:0 0 10px;font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#71717a;">
                  Message
                </p>
                <div style="background-color:#ffffff;border:1px solid #e4e4e7;border-left:4px solid #ff5c00;border-radius:10px;padding:18px 20px;font-size:15px;line-height:1.68;color:#18181b;word-break:break-word;">
                  ${safeMessage}
                </div>
              </td>
            </tr>

            <!-- Quick Reply Action -->
            <tr>
              <td style="padding:0 28px 28px;">
                <a href="${replyHref}" style="display:inline-block;background-color:#ff5c00;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;padding:12px 22px;border-radius:9999px;">
                  Reply to ${safeName}
                </a>
                <p style="margin:14px 0 0;font-size:12px;line-height:1.5;color:#71717a;">
                  Clicking <strong>Reply</strong> in your email client will respond directly to <span style="color:#27272a;">${safeEmail}</span>.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `New Portfolio Inquiry – ${name}`,
    '==========================================',
    `Visitor Name: ${name}`,
    `Visitor Email: ${email}`,
    `Subject: ${subject}`,
    `Submitted: ${formattedTime}`,
    '',
    'Message:',
    message,
    '',
    `Reply directly to ${email} to respond.`,
  ].join('\n');

  return { html, text };
}

function buildVisitorConfirmationTemplates({ name, subject, message, submittedAt, ownerEmail }) {
  const safeName = escapeHtml(name);
  const safeSubject = escapeHtml(subject);
  const safeMessage = escapeHtml(message).replace(/\r?\n/g, '<br />');
  const safeOwnerEmail = escapeHtml(ownerEmail);
  const dateObj = new Date(submittedAt);
  const formattedTime = Number.isNaN(dateObj.getTime()) ? String(submittedAt) : dateObj.toUTCString();

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Message Received — Confirmation</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#18181b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f4f4f5;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e4e4e7;">
            <tr>
              <td style="background-color:#09090b;padding:24px 28px;border-bottom:3px solid #ff5c00;">
                <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:#ff7a29;">
                  Confirmation · Message Delivered
                </p>
                <h1 style="margin:8px 0 0;font-size:21px;line-height:1.3;font-weight:700;color:#ffffff;">
                  Thanks for reaching out, ${safeName}!
                </h1>
              </td>
            </tr>
            <tr>
              <td style="padding:24px 28px;font-size:15px;line-height:1.65;color:#27272a;">
                <p style="margin:0 0 14px;">
                  This is an automatic confirmation that your message was successfully received. I will review it and get back to you shortly.
                </p>
                <div style="background-color:#fafafa;border:1px solid #e4e4e7;border-left:4px solid #ff5c00;border-radius:10px;padding:16px 18px;margin:18px 0;">
                  <p style="margin:0 0 6px;font-size:12px;color:#71717a;"><strong>Subject:</strong> ${safeSubject}</p>
                  <p style="margin:0 0 12px;font-size:12px;color:#71717a;"><strong>Sent:</strong> ${escapeHtml(formattedTime)}</p>
                  <div style="font-size:14px;line-height:1.6;color:#18181b;word-break:break-word;">${safeMessage}</div>
                </div>
                <p style="margin:14px 0 0;font-size:13px;color:#71717a;">
                  Need to add something? Simply reply to this email or write directly to
                  <a href="mailto:${safeOwnerEmail}" style="color:#ea580c;text-decoration:none;font-weight:600;">${safeOwnerEmail}</a>.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `Hi ${name},`,
    '',
    'Thank you for reaching out! This confirms your portfolio contact message was received successfully.',
    '',
    `Subject: ${subject}`,
    `Sent: ${formattedTime}`,
    '',
    'Your message:',
    message,
    '',
    `I will reply to you shortly. You can also reach me directly at ${ownerEmail}.`,
  ].join('\n');

  return { html, text };
}

async function sendVisitorConfirmationEmail({ notifyEmail, name, email, subject, message, submittedAt, log }) {
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  if (!resendKey || !email) return { sent: false, emailId: null };

  const emailFrom = (process.env.EMAIL_FROM || 'Portfolio Contact <onboarding@resend.dev>').trim();
  const isSandboxSender = /@resend\.dev\b/i.test(emailFrom);
  // Resend sandbox sender (onboarding@resend.dev) can only deliver to the account owner's email;
  // automatically send visitor confirmation emails once a verified custom domain EMAIL_FROM is set
  // (or when self-testing with the owner's own address).
  if (isSandboxSender && email.toLowerCase() !== notifyEmail.toLowerCase()) {
    return { sent: false, emailId: null, skippedReason: 'sandbox_sender' };
  }

  const { html, text } = buildVisitorConfirmationTemplates({
    name,
    subject,
    message,
    submittedAt,
    ownerEmail: notifyEmail,
  });

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: emailFrom,
        to: [email],
        reply_to: notifyEmail,
        subject: `Message Received: ${subject}`,
        html,
        text,
      }),
    });
    const json = await res.json().catch(() => null);
    if (res.ok) {
      log(`Confirmation email sent via Resend (id: ${json?.id || 'ok'}) to visitor ${email}`);
      return { sent: true, emailId: json?.id || null };
    }
    log(`Visitor confirmation skipped (HTTP ${res.status}): ${json?.message || 'Resend restriction'}`);
    return { sent: false, emailId: null };
  } catch (err) {
    log(`Visitor confirmation email error: ${err.message}`);
    return { sent: false, emailId: null };
  }
}

async function resolveRecipientEmail(tablesDB, databaseId) {
  const candidates = [process.env.CONTACT_EMAIL, process.env.CONTACT_NOTIFY_EMAIL];
  for (const raw of candidates) {
    const configured = cleanText(raw || '', 160).toLowerCase();
    if (configured && EMAIL_RE.test(configured)) {
      return configured;
    }
  }

  try {
    const profileRes = await tablesDB.listRows({
      databaseId,
      tableId: process.env.PROFILE_COLLECTION_ID || 'profile',
      queries: [Query.limit(1)],
    });
    const profileEmail = cleanText(profileRes.rows?.[0]?.email || '', 160).toLowerCase();
    if (profileEmail && EMAIL_RE.test(profileEmail) && !profileEmail.endsWith('@yourdomain.com')) {
      return profileEmail;
    }
  } catch {
    // Ignore lookup error and return empty
  }
  return '';
}

async function sendEmailNotification({ notifyEmail, name, email, subject, message, submittedAt, log, error }) {
  if (!notifyEmail) {
    log('No recipient email configured (set CONTACT_EMAIL or profile.email).');
    return { attempted: false, sent: false, provider: 'none' };
  }

  const { html, text } = buildEmailTemplates({ name, email, subject, message, submittedAt });
  const mailSubject = `New Portfolio Inquiry – ${name}`;

  // Provider 1: Resend Transactional API (Primary)
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  if (resendKey) {
    const emailFrom = (process.env.EMAIL_FROM || 'Portfolio Contact <onboarding@resend.dev>').trim();
    try {
      const mailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: emailFrom,
          to: [notifyEmail],
          reply_to: email,
          subject: mailSubject,
          html,
          text,
        }),
      });

      const resBodyText = await mailRes.text().catch(() => '');
      let resJson = null;
      try {
        resJson = resBodyText ? JSON.parse(resBodyText) : null;
      } catch {
        resJson = null;
      }

      if (mailRes.ok) {
        log(`Email delivered via Resend (id: ${resJson?.id || 'ok'}) to ${notifyEmail} (reply_to: ${email})`);
        return { attempted: true, sent: true, provider: 'resend', emailId: resJson?.id || null };
      }

      const detail = resJson?.message || resBodyText.slice(0, 240) || `HTTP ${mailRes.status}`;
      error(`Resend API error (HTTP ${mailRes.status}): ${detail}`);
      return { attempted: true, sent: false, provider: 'resend', errorDetail: detail };
    } catch (err) {
      error(`Resend request failed: ${err.message}`);
      return { attempted: true, sent: false, provider: 'resend', errorDetail: err.message };
    }
  }

  // Provider 2: SMTP via Nodemailer (Gmail App Password, Outlook/Hotmail, Brevo, Zoho, custom SMTP)
  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').trim();
  let smtpHost = (process.env.SMTP_HOST || '').trim();
  if (!smtpHost && smtpUser) {
    const lowerUser = smtpUser.toLowerCase();
    if (lowerUser.endsWith('@gmail.com') || lowerUser.endsWith('@googlemail.com')) {
      smtpHost = 'smtp.gmail.com';
    } else if (
      lowerUser.endsWith('@hotmail.com') ||
      lowerUser.endsWith('@outlook.com') ||
      lowerUser.endsWith('@live.com')
    ) {
      smtpHost = 'smtp-mail.outlook.com';
    }
  }
  if (smtpHost && smtpUser && smtpPass) {
    const smtpPort = Number(process.env.SMTP_PORT || (smtpHost === 'smtp.gmail.com' ? 465 : 587));
    const smtpSecure = process.env.SMTP_SECURE === 'true' || smtpPort === 465;
    const emailFrom = (process.env.EMAIL_FROM || `Portfolio Contact <${smtpUser}>`).trim();

    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        auth: { user: smtpUser, pass: smtpPass },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 10000,
      });

      await transporter.sendMail({
        from: emailFrom,
        to: notifyEmail,
        replyTo: `${name} <${email}>`,
        subject: mailSubject,
        text,
        html,
      });

      log(`Email delivered via SMTP (${smtpHost}) to ${notifyEmail}`);
      return { attempted: true, sent: true, provider: 'smtp' };
    } catch (err) {
      error(`SMTP delivery failed: ${err.message}`);
      return { attempted: true, sent: false, provider: 'smtp' };
    }
  }

  // Provider 3: Brevo Transactional Email API
  const brevoKey = (process.env.BREVO_API_KEY || '').trim();
  if (brevoKey) {
    const senderEmail = (process.env.EMAIL_FROM_ADDRESS || notifyEmail).trim();
    const senderName = (process.env.EMAIL_FROM_NAME || 'Portfolio Contact').trim();
    try {
      const brevoRes = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': brevoKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          sender: { name: senderName, email: senderEmail },
          to: [{ email: notifyEmail }],
          replyTo: { email, name },
          subject: mailSubject,
          htmlContent: html,
          textContent: text,
        }),
      });

      if (brevoRes.ok) {
        log(`Email delivered via Brevo to ${notifyEmail}`);
        return { attempted: true, sent: true, provider: 'brevo' };
      }

      const detail = await brevoRes.text().catch(() => '');
      error(`Brevo API error (HTTP ${brevoRes.status}): ${detail.slice(0, 240)}`);
      return { attempted: true, sent: false, provider: 'brevo' };
    } catch (err) {
      error(`Brevo request failed: ${err.message}`);
      return { attempted: true, sent: false, provider: 'brevo' };
    }
  }

  log('No server email provider configured (set RESEND_API_KEY, SMTP_USER/SMTP_PASS, or BREVO_API_KEY in Appwrite Function variables). Message stored safely in contact_messages.');
  return { attempted: false, sent: false, provider: 'none' };
}

function detectConfiguredProvider() {
  if ((process.env.RESEND_API_KEY || '').trim()) return 'resend';
  if ((process.env.SMTP_USER || '').trim() && (process.env.SMTP_PASS || '').trim()) return 'smtp';
  if ((process.env.BREVO_API_KEY || '').trim()) return 'brevo';
  return 'none';
}

export default async ({ req, res, log, error }) => {
  if (req.method === 'GET' && (req.path === '/health' || req.path === '/status')) {
    const provider = detectConfiguredProvider();
    const recipientConfigured = Boolean(
      (process.env.CONTACT_EMAIL || process.env.CONTACT_NOTIFY_EMAIL || '').trim(),
    );
    return res.json(
      {
        ok: true,
        emailConfigured: provider !== 'none',
        provider,
        recipientConfigured,
      },
      200,
    );
  }

  if (req.method !== 'POST') {
    return res.json({ ok: false, message: 'Method not allowed.' }, 405);
  }

  let payload;
  try {
    payload = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  } catch {
    return res.json({ ok: false, message: 'Invalid JSON request payload.' }, 400);
  }

  // 1. Spam Honeypot & timing check
  if (payload.website || payload.companyTrap) {
    return res.json({ ok: true, message: 'Message received.' }, 200);
  }

  if (typeof payload.elapsedMs === 'number' && payload.elapsedMs < 700) {
    return res.json({ ok: false, message: 'Please take a moment before submitting your message.' }, 429);
  }

  // 2. Strict Server-Side Validation
  const name = cleanText(payload.name, 120);
  const email = cleanText(payload.email, 160).toLowerCase();
  const subject = cleanText(payload.subject, 200);
  const message = cleanText(payload.message, 5000);

  if (name.length < 2) {
    return res.json({ ok: false, message: 'Please provide your name (at least 2 characters).' }, 400);
  }
  if (!EMAIL_RE.test(email)) {
    return res.json({ ok: false, message: 'Please provide a valid email address.' }, 400);
  }
  if (subject.length < 3) {
    return res.json({ ok: false, message: 'Please provide a clear subject (at least 3 characters).' }, 400);
  }
  if (message.length < 10) {
    return res.json({ ok: false, message: 'Message must be at least 10 characters long.' }, 400);
  }

  const endpoint = process.env.APPWRITE_FUNCTION_API_ENDPOINT;
  const projectId = process.env.APPWRITE_FUNCTION_PROJECT_ID;
  const apiKey = process.env.APPWRITE_API_KEY;
  const databaseId = process.env.DATABASE_ID || 'portfolio_db';
  const tableId = process.env.CONTACT_COLLECTION_ID || 'contact_messages';
  const adminLabel = process.env.ADMIN_LABEL || 'admin';
  const adminTeamId = process.env.ADMIN_TEAM_ID || 'admins';

  if (!endpoint || !projectId || !apiKey) {
    error('Missing server Appwrite environment variables inside function.');
    return res.json({ ok: false, message: 'Contact service is temporarily unavailable.' }, 500);
  }

  const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
  const tablesDB = new TablesDB(client);

  // 3. Server-side Duplicate Submission & Rate Limiting
  const forwardedFor = req.headers?.['x-forwarded-for'] || req.headers?.['x-real-ip'] || 'unknown';
  const clientIp = String(forwardedFor).split(',')[0].trim();
  const senderHash = hashIdentifier(`${clientIp}:${email}`, process.env.RATE_LIMIT_SALT || projectId);
  const windowStartIso = new Date(Date.now() - WINDOW_MINUTES * 60 * 1000).toISOString();
  const duplicateCutoffMs = Date.now() - DUPLICATE_WINDOW_MINUTES * 60 * 1000;

  try {
    const recent = await tablesDB.listRows({
      databaseId,
      tableId,
      queries: [
        Query.equal('senderHash', senderHash),
        Query.greaterThanEqual('submittedAt', windowStartIso),
        Query.limit(MAX_PER_WINDOW + 2),
      ],
    });

    const isDuplicate = (recent.rows || []).some((row) => {
      const rowTime = Date.parse(row.submittedAt || row.$createdAt || '');
      if (Number.isFinite(rowTime) && rowTime < duplicateCutoffMs) return false;
      return (
        String(row.subject || '').trim().toLowerCase() === subject.toLowerCase() &&
        String(row.message || '').trim().toLowerCase() === message.toLowerCase()
      );
    });

    if (isDuplicate) {
      return res.json(
        {
          ok: false,
          duplicate: true,
          message: 'This message was already submitted recently. Thank you for reaching out!',
        },
        409,
      );
    }

    if (recent.total >= MAX_PER_WINDOW) {
      return res.json(
        {
          ok: false,
          message: `Too many messages sent recently. Please try again in ${WINDOW_MINUTES} minutes.`,
        },
        429,
      );
    }

    // 4. Persist securely with strict admin-only row permissions
    const submittedAt = new Date().toISOString();
    const row = await tablesDB.createRow({
      databaseId,
      tableId,
      rowId: ID.unique(),
      data: {
        name,
        email,
        subject,
        message,
        status: 'unread',
        senderHash,
        submittedAt,
        adminNotes: '',
      },
      permissions: [
        Permission.read(Role.label(adminLabel)),
        Permission.update(Role.label(adminLabel)),
        Permission.delete(Role.label(adminLabel)),
        Permission.read(Role.team(adminTeamId)),
        Permission.update(Role.team(adminTeamId)),
        Permission.delete(Role.team(adminTeamId)),
      ],
    });

    log(`Stored contact message ${row.$id}`);

    // 5. Direct Server-Side Email Notification (Resend / SMTP / Brevo — no frontend secrets)
    const notifyEmail = await resolveRecipientEmail(tablesDB, databaseId);
    const mailResult = await sendEmailNotification({
      notifyEmail,
      name,
      email,
      subject,
      message,
      submittedAt,
      log,
      error,
    });

    if (mailResult.attempted && !mailResult.sent && process.env.REQUIRE_EMAIL_DELIVERY !== 'false') {
      return res.json(
        {
          ok: false,
          id: row.$id,
          saved: true,
          emailSent: false,
          provider: mailResult.provider,
          message:
            'Your message was saved in our inbox, but the email notification could not be sent right now. Please try again later or email directly.',
        },
        502,
      );
    }

    let confirmationResult = { sent: false, emailId: null };
    if (mailResult.sent) {
      confirmationResult = await sendVisitorConfirmationEmail({
        notifyEmail,
        name,
        email,
        subject,
        message,
        submittedAt,
        log,
      });
    }

    return res.json(
      {
        ok: true,
        id: row.$id,
        emailId: mailResult.emailId || null,
        saved: true,
        emailSent: mailResult.sent,
        confirmationSent: confirmationResult.sent,
        confirmationEmailId: confirmationResult.emailId || null,
        provider: mailResult.provider,
        submittedAt,
        message: mailResult.sent
          ? confirmationResult.sent
            ? `Thank you, ${name}! Your message has been sent and a confirmation email was delivered to ${email}.`
            : `Thank you, ${name}! Your message has been sent directly to my inbox.`
          : 'Thank you! Your message has been received and saved.',
      },
      201,
    );
  } catch (err) {
    error(`Contact submission error: ${err.message}`);
    return res.json({ ok: false, message: 'Unable to process your message right now. Please try again later.' }, 500);
  }
};
