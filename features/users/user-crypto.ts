import type { PasswordCredential } from "./user-management.types";

const PBKDF2_ITERATIONS = 100_000;
const SALT_BYTES = 16;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const clean = hex.length % 2 === 0 ? hex : `0${hex}`;
  const buffer = new ArrayBuffer(clean.length / 2);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < clean.length; i += 2) {
    bytes[i / 2] = parseInt(clean.slice(i, i + 2), 16);
  }
  return bytes;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

/**
 * Fallback deterministic salted digest used only when Web Crypto SubtleCrypto
 * is unavailable (e.g. non-secure HTTP context or Node test runner without subtle).
 */
function fallbackSaltedDigest(password: string, salt: string): string {
  const input = `${salt}:${password}:everykadai-staff-v1`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0)
    .toString(16)
    .padStart(8, "0")}`;
}

export function generateSalt(): string {
  if (typeof globalThis !== "undefined" && globalThis.crypto?.getRandomValues) {
    const bytes = new Uint8Array(SALT_BYTES);
    globalThis.crypto.getRandomValues(bytes);
    return bytesToHex(bytes);
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 10)}`;
}

/**
 * Hashes a staff user's password for prototype Local Storage persistence.
 * Note: Client-side hashing is not a substitute for server-side authentication.
 */
export async function hashStaffPassword(
  password: string,
  providedSalt?: string
): Promise<PasswordCredential> {
  const salt = providedSalt ?? generateSalt();

  if (typeof globalThis !== "undefined" && globalThis.crypto?.subtle) {
    try {
      const encoder = new TextEncoder();
      const keyMaterial = await globalThis.crypto.subtle.importKey(
        "raw",
        encoder.encode(password),
        "PBKDF2",
        false,
        ["deriveBits"]
      );

      const derivedBits = await globalThis.crypto.subtle.deriveBits(
        {
          name: "PBKDF2",
          salt: hexToBytes(salt),
          iterations: PBKDF2_ITERATIONS,
          hash: "SHA-256",
        },
        keyMaterial,
        256
      );

      return {
        algorithm: "pbkdf2-sha256",
        salt,
        hash: bytesToHex(new Uint8Array(derivedBits)),
        iterations: PBKDF2_ITERATIONS,
      };
    } catch {
      // Fall through to salted digest fallback
    }
  }

  return {
    algorithm: "sha256-salted",
    salt,
    hash: fallbackSaltedDigest(password, salt),
  };
}

export async function verifyStaffPassword(
  password: string,
  credential: PasswordCredential
): Promise<boolean> {
  if (!credential || !credential.salt || !credential.hash) {
    return false;
  }

  if (
    credential.algorithm === "pbkdf2-sha256" &&
    typeof globalThis !== "undefined" &&
    globalThis.crypto?.subtle
  ) {
    try {
      const encoder = new TextEncoder();
      const keyMaterial = await globalThis.crypto.subtle.importKey(
        "raw",
        encoder.encode(password),
        "PBKDF2",
        false,
        ["deriveBits"]
      );

      const derivedBits = await globalThis.crypto.subtle.deriveBits(
        {
          name: "PBKDF2",
          salt: hexToBytes(credential.salt),
          iterations: credential.iterations ?? PBKDF2_ITERATIONS,
          hash: "SHA-256",
        },
        keyMaterial,
        256
      );

      const candidateHash = bytesToHex(new Uint8Array(derivedBits));
      return constantTimeEqual(candidateHash, credential.hash);
    } catch {
      return false;
    }
  }

  if (credential.algorithm === "sha256-salted") {
    const candidateHash = fallbackSaltedDigest(password, credential.salt);
    return constantTimeEqual(candidateHash, credential.hash);
  }

  return false;
}
