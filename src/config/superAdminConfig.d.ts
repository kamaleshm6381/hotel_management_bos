export interface SuperAdminConfig {
  readonly id: string;
  readonly username: string;
  readonly password: string;
  readonly name: string;
  readonly role: string;
  readonly accountType: "super_admin";
}

export const superAdminConfig: SuperAdminConfig;

export function isSuperAdminIdentifier(identifier: string): boolean;

export function verifySuperAdminCredentials(
  identifier: string,
  password: string
): { matchedIdentifier: boolean; authenticated: boolean };
