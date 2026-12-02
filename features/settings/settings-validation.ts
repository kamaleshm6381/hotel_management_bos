import type {
  BillingInvoiceSettings,
  InventoryAlertSettings,
  PaymentMethodsSettings,
  PosSettingsConfig,
  RestaurantProfileSettings,
} from "./settings.types";

export type SettingsValidationResult = {
  restaurantProfile: Partial<Record<keyof RestaurantProfileSettings, string>>;
  billingInvoice: Partial<Record<keyof BillingInvoiceSettings, string>>;
  paymentMethods: Partial<Record<keyof PaymentMethodsSettings, string>>;
  inventoryAlerts: Partial<Record<keyof InventoryAlertSettings, string>>;
  hasAnyErrors: boolean;
  errorSections: Set<
    | "restaurant-profile"
    | "billing-invoice"
    | "payment-methods"
    | "inventory-alerts"
  >;
};

/**
 * Validates optional format-sensitive fields and required short codes
 * across editable Settings sections without blocking optional business details.
 */
export function validatePosSettings(
  settings: PosSettingsConfig
): SettingsValidationResult {
  const restaurantProfile: SettingsValidationResult["restaurantProfile"] = {};
  const billingInvoice: SettingsValidationResult["billingInvoice"] = {};
  const paymentMethods: SettingsValidationResult["paymentMethods"] = {};
  const inventoryAlerts: SettingsValidationResult["inventoryAlerts"] = {};

  const p = settings.restaurantProfile;
  if (p.shopName.trim().length > 80) {
    restaurantProfile.shopName = "Shop name must be 80 characters or fewer.";
  }
  if (p.tagline.trim().length > 100) {
    restaurantProfile.tagline = "Tagline must be 100 characters or fewer.";
  }
  if (p.pinCode.trim() !== "" && !/^\d{6}$/.test(p.pinCode.trim())) {
    restaurantProfile.pinCode = "PIN Code must be a valid 6-digit number.";
  }
  if (
    p.phone.trim() !== "" &&
    !/^[+]?[\d\s()-]{7,16}$/.test(p.phone.trim())
  ) {
    restaurantProfile.phone = "Enter a valid phone number (7–16 digits).";
  }
  if (
    p.email.trim() !== "" &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email.trim())
  ) {
    restaurantProfile.email = "Enter a valid email address.";
  }
  if (
    p.gstin.trim() !== "" &&
    !/^[0-9A-Z]{15}$/.test(p.gstin.trim().toUpperCase())
  ) {
    restaurantProfile.gstin = "GSTIN must be 15 alphanumeric characters.";
  }
  if (
    p.fssaiNumber.trim() !== "" &&
    !/^\d{14}$/.test(p.fssaiNumber.trim())
  ) {
    restaurantProfile.fssaiNumber =
      "FSSAI license number must be 14 digits.";
  }

  const b = settings.billingInvoice;
  const cleanPrefix = b.invoicePrefix.trim();
  if (!cleanPrefix) {
    billingInvoice.invoicePrefix = "Invoice prefix cannot be empty.";
  } else if (!/^[A-Za-z0-9-_]{1,10}$/.test(cleanPrefix)) {
    billingInvoice.invoicePrefix =
      "Use 1–10 letters, numbers, '-' or '_'.";
  }
  if (
    !Number.isInteger(b.startingInvoiceNumber) ||
    b.startingInvoiceNumber < 1
  ) {
    billingInvoice.startingInvoiceNumber =
      "Starting number must be a positive whole number.";
  }

  const pm = settings.paymentMethods;
  const cleanUpi = pm.upiId.trim();
  if (cleanUpi && !/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$/.test(cleanUpi)) {
    paymentMethods.upiId = "Enter a valid UPI ID (e.g. restaurant@okaxis).";
  }

  const inv = settings.inventoryAlerts;
  if (
    !Number.isFinite(inv.defaultMinStockThreshold) ||
    inv.defaultMinStockThreshold < 0 ||
    inv.defaultMinStockThreshold > 10000
  ) {
    inventoryAlerts.defaultMinStockThreshold =
      "Enter a threshold between 0 and 10,000.";
  }

  const errorSections: SettingsValidationResult["errorSections"] = new Set();
  if (Object.keys(restaurantProfile).length > 0) {
    errorSections.add("restaurant-profile");
  }
  if (Object.keys(billingInvoice).length > 0) {
    errorSections.add("billing-invoice");
  }
  if (Object.keys(paymentMethods).length > 0) {
    errorSections.add("payment-methods");
  }
  if (Object.keys(inventoryAlerts).length > 0) {
    errorSections.add("inventory-alerts");
  }

  return {
    restaurantProfile,
    billingInvoice,
    paymentMethods,
    inventoryAlerts,
    hasAnyErrors: errorSections.size > 0,
    errorSections,
  };
}

/** Trims and normalizes editable fields prior to LocalStorage persistence. */
export function normalizePosSettings(
  settings: PosSettingsConfig
): PosSettingsConfig {
  return {
    ...settings,
    restaurantProfile: {
      ...settings.restaurantProfile,
      shopName: settings.restaurantProfile.shopName.trim(),
      tagline: settings.restaurantProfile.tagline.trim(),
      address: settings.restaurantProfile.address.trim(),
      city: settings.restaurantProfile.city.trim(),
      state: settings.restaurantProfile.state.trim(),
      pinCode: settings.restaurantProfile.pinCode.trim(),
      phone: settings.restaurantProfile.phone.trim(),
      email: settings.restaurantProfile.email.trim(),
      gstin: settings.restaurantProfile.gstin.trim().toUpperCase(),
      fssaiNumber: settings.restaurantProfile.fssaiNumber.trim(),
    },
    billingInvoice: {
      ...settings.billingInvoice,
      invoicePrefix: settings.billingInvoice.invoicePrefix.trim().toUpperCase(),
      defaultInvoiceNotes: settings.billingInvoice.defaultInvoiceNotes.trim(),
      invoiceFooterMessage: settings.billingInvoice.invoiceFooterMessage.trim(),
      termsAndConditions: settings.billingInvoice.termsAndConditions.trim(),
    },
    paymentMethods: {
      ...settings.paymentMethods,
      upiId: settings.paymentMethods.upiId.trim(),
      upiDisplayName: settings.paymentMethods.upiDisplayName.trim(),
      paymentInstructions: settings.paymentMethods.paymentInstructions.trim(),
    },
    receiptPrinting: {
      ...settings.receiptPrinting,
      receiptHeaderText: settings.receiptPrinting.receiptHeaderText.trim(),
    },
  };
}
