/**
 * Centralized Super Admin Configuration (Frontend Prototype Only)
 *
 * IMPORTANT SECURITY NOTICE:
 * This is a temporary frontend prototype implementation. Code-level credentials
 * are NOT production-secure and must be replaced with backend authentication
 * (server-side verification, HTTP-only session cookies, and hashed passwords)
 * before production deployment.
 *
 * Rules:
 * - Do NOT store Super Admin credentials in Local Storage.
 * - Do NOT allow Super Admin accounts to be created or modified via User Management.
 * - Configurable via environment variables for development across machines.
 */

export const superAdminConfig = Object.freeze({
  id: "super-admin-root",
  username:
    process.env.NEXT_PUBLIC_SUPER_ADMIN_USERNAME?.trim() || "superadmin",
  password:
    process.env.NEXT_PUBLIC_SUPER_ADMIN_PASSWORD || "superadmin",
  name: "Super Admin",
  role: "Super Admin",
  accountType: "super_admin",
});

/**
 * Checks whether an identifier matches the configured Super Admin username
 * (case-insensitive).
 *
 * @param {string} identifier
 * @returns {boolean}
 */
export function isSuperAdminIdentifier(identifier) {
  const clean = String(identifier || "").trim().toLowerCase();
  return clean.length > 0 && clean === superAdminConfig.username.toLowerCase();
}

/**
 * Verifies Super Admin credentials against the code-level prototype config.
 * Never persists or returns the password.
 *
 * @param {string} identifier
 * @param {string} password
 * @returns {{ matchedIdentifier: boolean; authenticated: boolean }}
 */
export function verifySuperAdminCredentials(identifier, password) {
  const matchedIdentifier = isSuperAdminIdentifier(identifier);
  if (!matchedIdentifier) {
    return { matchedIdentifier: false, authenticated: false };
  }

  const authenticated = password === superAdminConfig.password;
  return { matchedIdentifier: true, authenticated };
}
