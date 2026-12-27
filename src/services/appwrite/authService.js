import { account, teams } from './client';
import { APPWRITE_CONFIG, isAppwriteConfigured } from './config';

/**
 * Verifies whether an authenticated Appwrite user is authorized as a portfolio administrator.
 * Checks either Appwrite User Labels (`admin`) or Team Membership (`admins`).
 * Note: Real enforcement ALSO happens server-side via Appwrite collection & bucket permissions.
 */
async function isUserAuthorizedAdmin(user) {
  if (!user) return false;

  const expectedLabel = APPWRITE_CONFIG.adminLabel;
  if (Array.isArray(user.labels) && user.labels.includes(expectedLabel)) {
    return true;
  }

  try {
    const teamList = await teams.list();
    return Boolean(
      teamList?.teams?.some(
        (t) => t.$id === APPWRITE_CONFIG.adminTeamId || t.name?.toLowerCase() === 'portfolio administrators',
      ),
    );
  } catch {
    return false;
  }
}

export const authService = {
  /**
   * Authenticates an administrator using Appwrite Email/Password session.
   * Public registration is intentionally omitted; provision admins via Appwrite Console only.
   */
  async login(email, password) {
    if (!isAppwriteConfigured()) {
      throw new Error(
        'Appwrite is not configured. Add VITE_APPWRITE_ENDPOINT and VITE_APPWRITE_PROJECT_ID in .env to sign in.',
      );
    }

    // Clear any stale session cleanly before creating a new one
    try {
      await account.deleteSession({ sessionId: 'current' });
    } catch {
      // No existing session — expected
    }

    await account.createEmailPasswordSession({
      email: email.trim(),
      password,
    });

    const user = await account.get();
    const authorized = await isUserAuthorizedAdmin(user);

    if (!authorized) {
      try {
        await account.deleteSession({ sessionId: 'current' });
      } catch {
        // Ignore cleanup failure
      }
      const err = new Error('This account is not authorized to access the administrator dashboard.');
      err.code = 403;
      throw err;
    }

    return user;
  },

  /**
   * Verifies the active Appwrite session and confirms admin privileges.
   */
  async getCurrentAdmin() {
    if (!isAppwriteConfigured()) {
      return null;
    }

    try {
      const user = await account.get();
      const authorized = await isUserAuthorizedAdmin(user);
      if (!authorized) {
        return null;
      }
      return user;
    } catch {
      return null;
    }
  },

  /**
   * Ends the current administrator session cleanly.
   */
  async logout() {
    if (!isAppwriteConfigured()) return;
    try {
      await account.deleteSession({ sessionId: 'current' });
    } catch {
      // Session may already be expired
    }
  },

  /**
   * Initiates Appwrite password recovery email pointing strictly back to this origin's /admin/login.
   */
  async requestPasswordRecovery(email) {
    if (!isAppwriteConfigured()) {
      throw new Error('Appwrite is not configured yet.');
    }
    const redirectUrl = `${window.location.origin}/admin/login?mode=reset`;
    return account.createRecovery({
      email: email.trim(),
      url: redirectUrl,
    });
  },

  /**
   * Completes password recovery using userId and secret from Appwrite recovery link.
   */
  async completePasswordRecovery(userId, secret, password) {
    if (!isAppwriteConfigured()) {
      throw new Error('Appwrite is not configured yet.');
    }
    return account.updateRecovery({
      userId,
      secret,
      password,
    });
  },
};

