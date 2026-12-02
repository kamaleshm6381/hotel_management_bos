import type { SettingsSectionId } from "./settings.types";

export type SettingsSearchEntry = {
  id: string;
  sectionId: SettingsSectionId;
  sectionLabel: string;
  title: string;
  keywords: string[];
  targetElementId?: string;
};

export const SETTINGS_SEARCH_INDEX: SettingsSearchEntry[] = [
  {
    id: "search-language",
    sectionId: "general",
    sectionLabel: "General",
    title: "Application Language & Region",
    keywords: ["language", "locale", "english", "region"],
    targetElementId: "general-language",
  },
  {
    id: "search-currency",
    sectionId: "general",
    sectionLabel: "General",
    title: "Currency (Indian Rupee ₹)",
    keywords: ["currency", "inr", "rupee", "money", "₹"],
    targetElementId: "general-currency",
  },
  {
    id: "search-date-time",
    sectionId: "general",
    sectionLabel: "General",
    title: "Date Format & 12h/24h Time Format",
    keywords: ["date format", "time format", "12-hour", "24-hour"],
    targetElementId: "general-date-format",
  },
  {
    id: "search-startup",
    sectionId: "general",
    sectionLabel: "General",
    title: "Startup Page, Confirmations & Sound Feedback",
    keywords: ["startup", "dashboard", "billing screen", "confirm", "delete", "cancel bill", "sound"],
    targetElementId: "general-startup",
  },
  {
    id: "search-shop-name",
    sectionId: "restaurant-profile",
    sectionLabel: "Restaurant Profile",
    title: "Restaurant Name, Tagline & Logo",
    keywords: ["restaurant name", "shop name", "logo", "tagline", "brand", "emblem"],
    targetElementId: "profile-shop-name",
  },
  {
    id: "search-address-tax",
    sectionId: "restaurant-profile",
    sectionLabel: "Restaurant Profile",
    title: "Address, Phone, Email, GSTIN & FSSAI",
    keywords: ["address", "city", "state", "pin", "phone", "email", "gstin", "fssai", "license"],
    targetElementId: "profile-gstin",
  },
  {
    id: "search-invoice-prefix",
    sectionId: "billing-invoice",
    sectionLabel: "Billing & Invoice",
    title: "Invoice Prefix, Numbering & Starting Number",
    keywords: ["invoice", "prefix", "bill number", "sequence", "numbering"],
    targetElementId: "invoice-prefix",
  },
  {
    id: "search-invoice-notes",
    sectionId: "billing-invoice",
    sectionLabel: "Billing & Invoice",
    title: "Invoice Notes, Footer, Layout & Discounts",
    keywords: ["footer", "notes", "terms", "customer", "discount", "layout", "non-gst", "billing"],
    targetElementId: "invoice-notes",
  },
  {
    id: "search-tax-gst",
    sectionId: "tax-gst",
    sectionLabel: "Tax & GST",
    title: "GST Mode, Rate Preference & Tax Breakdown",
    keywords: ["gst", "tax", "cgst", "sgst", "inclusive", "exclusive", "slab"],
    targetElementId: "tax-default-gst",
  },
  {
    id: "search-payment-methods",
    sectionId: "payment-methods",
    sectionLabel: "Payment Methods",
    title: "Cash, UPI, Card & Split Payment Controls",
    keywords: ["payment", "cash", "upi", "card", "split", "default method", "order"],
    targetElementId: "payment-upi-id",
  },
  {
    id: "search-upi-config",
    sectionId: "payment-methods",
    sectionLabel: "Payment Methods",
    title: "UPI ID (VPA) & Payment Instructions",
    keywords: ["upi id", "vpa", "qr", "instructions", "display name"],
    targetElementId: "payment-upi-id",
  },
  {
    id: "search-receipt-print",
    sectionId: "receipt-printing",
    sectionLabel: "Receipt & Printing",
    title: "Receipt Paper Size (58mm / 80mm / A4) & Printer",
    keywords: ["printer", "receipt", "print", "58mm", "80mm", "a4", "thermal", "copies", "auto print"],
    targetElementId: "receipt-paper-size",
  },
  {
    id: "search-inventory-alerts",
    sectionId: "inventory-alerts",
    sectionLabel: "Inventory & Alerts",
    title: "Low-Stock Threshold & Stock Notifications",
    keywords: ["inventory", "alerts", "low stock", "out of stock", "threshold", "notifications", "stock"],
    targetElementId: "inv-default-threshold",
  },
  {
    id: "search-theme",
    sectionId: "appearance-display",
    sectionLabel: "Appearance & Display",
    title: "Theme (Light / Dark / System Default)",
    keywords: ["theme", "dark mode", "light mode", "system", "appearance"],
  },
  {
    id: "search-zoom-fullscreen",
    sectionId: "appearance-display",
    sectionLabel: "Appearance & Display",
    title: "Display Zoom, Presets, Fullscreen & Density",
    keywords: ["zoom", "scale", "fullscreen", "screen", "density", "compact", "animation", "reduced motion"],
    targetElementId: "appearance-density",
  },
  {
    id: "search-data-management",
    sectionId: "data-management",
    sectionLabel: "Data Management",
    title: "Export JSON, Restore Backup & Clear Demo Data",
    keywords: ["export", "import", "backup", "restore", "reset", "clear data", "localstorage", "storage"],
  },
  {
    id: "search-security-access",
    sectionId: "security-access",
    sectionLabel: "Security & Access",
    title: "Counter Session, Roles & Permissions",
    keywords: ["security", "access", "role", "admin", "password", "pin", "session", "timeout", "login"],
  },
  {
    id: "search-about",
    sectionId: "about",
    sectionLabel: "About & System Info",
    title: "Platform Version & Developer Details",
    keywords: ["about", "version", "code blaza", "everykadai", "system info", "developer"],
  },
];

export function filterSettingsSearch(query: string): SettingsSearchEntry[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return [];

  const tokens = trimmed.split(/\s+/).filter(Boolean);
  return SETTINGS_SEARCH_INDEX.filter((entry) => {
    const haystack = [
      entry.title,
      entry.sectionLabel,
      ...entry.keywords,
    ]
      .join(" ")
      .toLowerCase();
    return tokens.every((token) => haystack.includes(token));
  });
}
