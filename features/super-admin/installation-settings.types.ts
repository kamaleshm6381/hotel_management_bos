export type SuperAdminSettingsSectionId =
  | "installation"
  | "account"
  | "security"
  | "preferences"
  | "data"
  | "system";

export type DefaultThemePreference = "system" | "light" | "dark";
export type DefaultLandingPagePreference = "/super-admin" | "/" | "/overview";
export type DateDisplayFormat = "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY-MM-DD";
export type TimeDisplayFormat = "12h" | "24h";
export type NumberDisplayFormat = "en-IN" | "en-US";

export interface InstallationInfoSettings {
  installationId: string;
  installationName: string;
  softwareName: string;
  deploymentType: "Single Restaurant Installation";
  createdAt: string;
  applicationVersion: string;
  status: "Active";
}

export interface SuperAdminProfileSettings {
  displayName: string;
}

export interface SessionPreferenceSettings {
  idleWarningEnabled: boolean;
  sessionTimeoutMinutes: number;
}

export interface ApplicationPreferenceSettings {
  defaultTheme: DefaultThemePreference;
  defaultLandingPage: DefaultLandingPagePreference;
  dateFormat: DateDisplayFormat;
  timeFormat: TimeDisplayFormat;
  numberFormat: NumberDisplayFormat;
}

export interface InstallationSettingsConfig {
  version: 1;
  installation: InstallationInfoSettings;
  superAdminProfile: SuperAdminProfileSettings;
  sessionPreferences: SessionPreferenceSettings;
  applicationPreferences: ApplicationPreferenceSettings;
  updatedAt: string;
}
