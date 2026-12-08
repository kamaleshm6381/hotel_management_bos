export const SESSION_REVOCATIONS_STORAGE_KEY =
  "everykadai-session-revocations";

export const ACCOUNT_REVOKED_MESSAGE =
  "Your account has been deleted or deactivated. Please contact your administrator.";

export interface SessionRevocationRegistry {
  /** Maps userId -> ISO timestamp when user was deleted or deactivated */
  byUserId: Record<string, string>;
  /** Maps lowercase username -> ISO timestamp when that staff username was deleted */
  deletedUsernames: Record<string, string>;
}

const EMPTY_REGISTRY: SessionRevocationRegistry = {
  byUserId: {},
  deletedUsernames: {},
};

export function readSessionRevocations(): SessionRevocationRegistry {
  if (typeof window === "undefined") return { byUserId: {}, deletedUsernames: {} };
  try {
    const raw = localStorage.getItem(SESSION_REVOCATIONS_STORAGE_KEY);
    if (!raw) return { byUserId: {}, deletedUsernames: {} };
    const parsed = JSON.parse(raw) as Partial<SessionRevocationRegistry>;
    return {
      byUserId:
        parsed.byUserId && typeof parsed.byUserId === "object"
          ? { ...parsed.byUserId }
          : {},
      deletedUsernames:
        parsed.deletedUsernames && typeof parsed.deletedUsernames === "object"
          ? { ...parsed.deletedUsernames }
          : {},
    };
  } catch {
    return { ...EMPTY_REGISTRY, byUserId: {}, deletedUsernames: {} };
  }
}

function writeSessionRevocations(registry: SessionRevocationRegistry): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      SESSION_REVOCATIONS_STORAGE_KEY,
      JSON.stringify(registry)
    );
  } catch (e) {
    console.error("Error writing session revocations:", e);
  }
}

export function markUserSessionRevoked(
  userId: string,
  options?: { deletedUsername?: string }
): string {
  const now = new Date().toISOString();
  const registry = readSessionRevocations();
  registry.byUserId[userId] = now;
  if (options?.deletedUsername) {
    registry.deletedUsernames[options.deletedUsername.trim().toLowerCase()] =
      now;
  }
  writeSessionRevocations(registry);
  return now;
}

export function clearDeletedUsernameMarker(username: string): void {
  const clean = username.trim().toLowerCase();
  if (!clean) return;
  const registry = readSessionRevocations();
  if (clean in registry.deletedUsernames) {
    delete registry.deletedUsernames[clean];
    writeSessionRevocations(registry);
  }
}

export function isUsernameDeleted(username: string): boolean {
  const clean = username.trim().toLowerCase();
  if (!clean) return false;
  const registry = readSessionRevocations();
  return Boolean(registry.deletedUsernames[clean]);
}

export function isSessionRevokedForUser(
  userId: string,
  username: string,
  loginAt?: string
): boolean {
  const registry = readSessionRevocations();
  const revokedAt = registry.byUserId[userId];
  const deletedAt = registry.deletedUsernames[username.trim().toLowerCase()];

  const checkTimestamp = (markerIso: string | undefined): boolean => {
    if (!markerIso) return false;
    if (!loginAt) return true;
    const loginMs = Date.parse(loginAt);
    const markerMs = Date.parse(markerIso);
    if (Number.isNaN(loginMs) || Number.isNaN(markerMs)) return true;
    return loginMs <= markerMs;
  };

  return checkTimestamp(revokedAt) || checkTimestamp(deletedAt);
}
