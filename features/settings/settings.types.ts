export type SettingsSectionId =
  | "general"
  | "restaurant-profile"
  | "billing-invoice"
  | "tax-gst"
  | "payment-methods"
  | "receipt-printing"
  | "inventory-alerts"
  | "appearance-display"
  | "data-management"
  | "security-access"
  | "about";

export type AppLanguageOption = "en-IN" | "en-US";
export type DateFormatOption = "DD/MM/YYYY" | "DD MMM YYYY" | "YYYY-MM-DD";
export type TimeFormatOption = "12h" | "24h";
export type DefaultDashboardViewOption = "/overview" | "/";
export type DefaultBillingScreenOption = "pos-split" | "menu-focus";
export type StartupPreferenceOption = "counter-ready" | "overview-first";

export interface GeneralSettings {
  language: AppLanguageOption;
  currency: "INR";
  dateFormat: DateFormatOption;
  timeFormat: TimeFormatOption;
  defaultDashboardView: DefaultDashboardViewOption;
  defaultBillingScreen: DefaultBillingScreenOption;
  startupPreference: StartupPreferenceOption;
  confirmBeforeDelete: boolean;
  confirmBeforeCancelBill: boolean;
  soundFeedback: boolean;
}

export interface RestaurantProfileSettings {
  shopName: string;
  tagline: string;
  logoDataUrl: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  phone: string;
  email: string;
  gstin: string;
  fssaiNumber: string;
}

export type InvoiceNumberFormatOption =
  | "PREFIX-TIMESTAMP"
  | "PREFIX-YYYYMMDD-SEQ"
  | "PREFIX-SEQ";
export type DefaultBillingTypeOption = "non-gst" | "gst";
export type DiscountBehaviorOption = "none" | "item" | "bill" | "both";
export type InvoiceLayoutOption = "thermal-compact" | "standard-a4" | "detailed";

export interface BillingInvoiceSettings {
  invoicePrefix: string;
  invoiceNumberFormat: InvoiceNumberFormatOption;
  startingInvoiceNumber: number;
  defaultBillingType: DefaultBillingTypeOption;
  invoiceLayout: InvoiceLayoutOption;
  defaultDiscountBehavior: DiscountBehaviorOption;
  allowItemDiscounts: boolean;
  allowBillDiscounts: boolean;
  showCustomerDetails: boolean;
  showGstBreakdown: boolean;
  defaultInvoiceNotes: string;
  invoiceFooterMessage: string;
  termsAndConditions: string;
}

export type DefaultGstSlabOption = "non-gst" | "gst-5" | "gst-12" | "gst-18";
export type PriceTaxModeOption = "exclusive" | "inclusive";

export interface TaxGstSettings {
  gstEnabled: boolean;
  defaultGstBehavior: DefaultGstSlabOption;
  priceTaxMode: PriceTaxModeOption;
  displayGstBreakdown: boolean;
}

export type PaymentMethodId = "cash" | "upi" | "card" | "split";

export interface PaymentMethodConfig {
  id: PaymentMethodId;
  label: string;
  description: string;
  enabled: boolean;
  order: number;
}

export interface PaymentMethodsSettings {
  defaultMethod: PaymentMethodId;
  methods: PaymentMethodConfig[];
  upiId: string;
  upiDisplayName: string;
  paymentInstructions: string;
}

export type ReceiptPaperSizeOption = "58mm" | "80mm" | "a4";
export type PrinterPreferenceOption = "browser-default";

export interface ReceiptPrintingSettings {
  paperSize: ReceiptPaperSizeOption;
  printerPreference: PrinterPreferenceOption;
  autoPrintAfterBilling: boolean;
  confirmBeforePrint: boolean;
  receiptHeaderText: string;
  showLogo: boolean;
  showAddressAndContact: boolean;
  showGstDetails: boolean;
  showPaymentMethod: boolean;
  showCustomerInfo: boolean;
  showFooter: boolean;
  copies: 1 | 2 | 3;
}

export type DefaultMinStockBehaviorOption = "fixed" | "category-default" | "manual";
export type StockAlertDisplayOption =
  | "badge-and-bell"
  | "badge-only"
  | "notifications-page";

export interface InventoryAlertSettings {
  defaultMinStockBehavior: DefaultMinStockBehaviorOption;
  defaultMinStockThreshold: number;
  enableLowStockNotifications: boolean;
  enableOutOfStockNotifications: boolean;
  notificationSound: boolean;
  stockAlertDisplay: StockAlertDisplayOption;
}

export type UiDensityOption = "comfortable" | "compact";

export interface AppearancePreferencesSettings {
  density: UiDensityOption;
  reduceMotion: boolean;
}

export interface DataManagementMetadata {
  lastExportAt: string | null;
}

export interface PosSettingsConfig {
  version: number;
  general: GeneralSettings;
  restaurantProfile: RestaurantProfileSettings;
  billingInvoice: BillingInvoiceSettings;
  taxGst: TaxGstSettings;
  paymentMethods: PaymentMethodsSettings;
  receiptPrinting: ReceiptPrintingSettings;
  inventoryAlerts: InventoryAlertSettings;
  appearance: AppearancePreferencesSettings;
  dataMetadata: DataManagementMetadata;
}

export const DEFAULT_POS_SETTINGS: PosSettingsConfig = {
  version: 1,
  general: {
    language: "en-IN",
    currency: "INR",
    dateFormat: "DD/MM/YYYY",
    timeFormat: "12h",
    defaultDashboardView: "/overview",
    defaultBillingScreen: "pos-split",
    startupPreference: "counter-ready",
    confirmBeforeDelete: true,
    confirmBeforeCancelBill: true,
    soundFeedback: false,
  },
  restaurantProfile: {
    shopName: "EveryKadai Restaurant",
    tagline: "Every Shop. One Smart Platform.",
    logoDataUrl: "",
    address: "",
    city: "",
    state: "Tamil Nadu",
    pinCode: "",
    phone: "",
    email: "",
    gstin: "",
    fssaiNumber: "",
  },
  billingInvoice: {
    invoicePrefix: "BILL-",
    invoiceNumberFormat: "PREFIX-TIMESTAMP",
    startingInvoiceNumber: 1001,
    defaultBillingType: "non-gst",
    invoiceLayout: "thermal-compact",
    defaultDiscountBehavior: "none",
    allowItemDiscounts: false,
    allowBillDiscounts: false,
    showCustomerDetails: false,
    showGstBreakdown: false,
    defaultInvoiceNotes: "All prices in INR. Thank you for dining with us.",
    invoiceFooterMessage: "Thank you for dining with us! Visit again.",
    termsAndConditions:
      "Goods once sold cannot be returned. Please check your bill at the counter.",
  },
  taxGst: {
    gstEnabled: false,
    defaultGstBehavior: "non-gst",
    priceTaxMode: "exclusive",
    displayGstBreakdown: false,
  },
  paymentMethods: {
    defaultMethod: "cash",
    methods: [
      {
        id: "cash",
        label: "Cash",
        description: "Direct counter cash collection with change calculation",
        enabled: true,
        order: 1,
      },
      {
        id: "upi",
        label: "UPI / QR Code",
        description: "Instant QR scan and UPI mobile settlements",
        enabled: true,
        order: 2,
      },
      {
        id: "card",
        label: "Card Payment",
        description: "Credit / debit POS terminal settlement",
        enabled: true,
        order: 3,
      },
      {
        id: "split",
        label: "Split Payment",
        description: "Combined Cash + UPI counter payment",
        enabled: true,
        order: 4,
      },
    ],
    upiId: "",
    upiDisplayName: "EveryKadai Restaurant",
    paymentInstructions:
      "Scan counter UPI QR code and verify payment confirmation before printing receipt.",
  },
  receiptPrinting: {
    paperSize: "80mm",
    printerPreference: "browser-default",
    autoPrintAfterBilling: false,
    confirmBeforePrint: false,
    receiptHeaderText: "Restaurant & Billing Receipt",
    showLogo: true,
    showAddressAndContact: true,
    showGstDetails: true,
    showPaymentMethod: true,
    showCustomerInfo: false,
    showFooter: true,
    copies: 1,
  },
  inventoryAlerts: {
    defaultMinStockBehavior: "fixed",
    defaultMinStockThreshold: 5,
    enableLowStockNotifications: true,
    enableOutOfStockNotifications: true,
    notificationSound: false,
    stockAlertDisplay: "badge-and-bell",
  },
  appearance: {
    density: "comfortable",
    reduceMotion: false,
  },
  dataMetadata: {
    lastExportAt: null,
  },
};
