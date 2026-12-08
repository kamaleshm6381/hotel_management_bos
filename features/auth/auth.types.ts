export type AccountType = "super_admin" | "restaurant_user";

export interface AuthUser {
  id: string;
  username: string;
  name?: string;
  role?: string;
  roleId?: string;
  accountType: AccountType;
  counter?: string;
  loginAt?: string;
  rememberMe?: boolean;
}

export interface AuthActionResult {
  success: boolean;
  message: string;
  user?: AuthUser;
  redirectTo?: string;
}
