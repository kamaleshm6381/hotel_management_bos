import type {
  BillPaymentMethod,
  CompletedBillRecord,
} from "@/features/billing/bill.types";
import type { FoodItem } from "@/features/billing/menu.types";
import type {
  InventoryItem,
  StockMovementRecord,
} from "@/features/inventory/inventory.types";
import {
  formatCompactChartDate,
  formatMonthLabel,
  formatShortDateLabel,
  getLocalDateKey,
  getLocalMonthKey,
  isTimestampWithinBounds,
  type ResolvedDateBounds,
} from "./report-filters";

export interface DailySalesPoint {
  dateKey: string;
  shortLabel: string;
  dateLabel: string;
  paidBills: number;
  pendingBills: number;
  cancelledBills: number;
  totalBills: number;
  sales: number;
  avgBillValue: number;
}

export interface MonthlySalesPoint {
  monthKey: string;
  monthLabel: string;
  paidBills: number;
  sales: number;
  avgBillValue: number;
}

export interface PaymentReportRow {
  method: BillPaymentMethod;
  label: string;
  collectedAmount: number;
  collectedCount: number;
  pendingAmount: number;
  pendingCount: number;
  totalTransactions: number;
  sharePercent: number;
}

export interface ItemSalesRow {
  key: string;
  name: string;
  category: string;
  quantitySold: number;
  totalSales: number;
  averageSellingPrice: number;
}

export interface CategorySalesRow {
  category: string;
  itemsSold: number;
  totalSales: number;
  sharePercent: number;
  billCount: number;
}

export interface DashboardReportData {
  totalSales: number;
  totalBills: number;
  paidBillsCount: number;
  averageBillValue: number;
  totalPaymentsReceived: number;
  pendingAmount: number;
  pendingBillsCount: number;
  cancelledAmount: number;
  cancelledBillsCount: number;
  dailyTrend: DailySalesPoint[];
  paymentDistribution: PaymentReportRow[];
  topSellingItems: ItemSalesRow[];
  categoryDistribution: CategorySalesRow[];
}

const PAYMENT_METHOD_META: {
  id: BillPaymentMethod;
  label: string;
}[] = [
  { id: "cash", label: "Cash" },
  { id: "upi", label: "UPI" },
  { id: "card", label: "Card" },
  { id: "split", label: "Split Payment" },
];

function buildCategoryLookup(menuItems: FoodItem[]): {
  byId: Map<string, string>;
  byName: Map<string, string>;
} {
  const byId = new Map<string, string>();
  const byName = new Map<string, string>();
  for (const dish of menuItems) {
    if (dish.category) {
      byId.set(String(dish.id), dish.category);
      byName.set(dish.name.trim().toLowerCase(), dish.category);
    }
  }
  return { byId, byName };
}

function resolveItemCategory(
  item: { id: number | string; name: string; category?: string },
  lookup: { byId: Map<string, string>; byName: Map<string, string> }
): string {
  const explicit = item.category?.trim();
  if (explicit) return explicit;
  return (
    lookup.byId.get(String(item.id)) ||
    lookup.byName.get(item.name.trim().toLowerCase()) ||
    "Uncategorized"
  );
}

export function filterBillsByDateBounds(
  bills: CompletedBillRecord[],
  bounds: ResolvedDateBounds
): CompletedBillRecord[] {
  return bills.filter((bill) => isTimestampWithinBounds(bill.createdAt, bounds));
}

export function computeDailySalesSeries(
  bills: CompletedBillRecord[]
): DailySalesPoint[] {
  const buckets = new Map<
    string,
    {
      paidBills: number;
      pendingBills: number;
      cancelledBills: number;
      sales: number;
    }
  >();

  for (const bill of bills) {
    const parsed = new Date(bill.createdAt);
    if (Number.isNaN(parsed.getTime())) continue;
    const key = getLocalDateKey(parsed);
    const existing = buckets.get(key) ?? {
      paidBills: 0,
      pendingBills: 0,
      cancelledBills: 0,
      sales: 0,
    };

    if (bill.status === "Paid") {
      existing.paidBills += 1;
      existing.sales += Number(bill.total) || 0;
    } else if (bill.status === "Pending") {
      existing.pendingBills += 1;
    } else if (bill.status === "Cancelled") {
      existing.cancelledBills += 1;
    }

    buckets.set(key, existing);
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateKey, agg]) => ({
      dateKey,
      shortLabel: formatCompactChartDate(dateKey),
      dateLabel: formatShortDateLabel(dateKey),
      paidBills: agg.paidBills,
      pendingBills: agg.pendingBills,
      cancelledBills: agg.cancelledBills,
      totalBills: agg.paidBills + agg.pendingBills + agg.cancelledBills,
      sales: Math.round(agg.sales * 100) / 100,
      avgBillValue:
        agg.paidBills > 0
          ? Math.round((agg.sales / agg.paidBills) * 100) / 100
          : 0,
    }));
}

export function computeMonthlySalesSeries(
  bills: CompletedBillRecord[]
): MonthlySalesPoint[] {
  const buckets = new Map<string, { paidBills: number; sales: number }>();

  for (const bill of bills) {
    if (bill.status !== "Paid") continue;
    const parsed = new Date(bill.createdAt);
    if (Number.isNaN(parsed.getTime())) continue;
    const key = getLocalMonthKey(parsed);
    const existing = buckets.get(key) ?? { paidBills: 0, sales: 0 };
    existing.paidBills += 1;
    existing.sales += Number(bill.total) || 0;
    buckets.set(key, existing);
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monthKey, agg]) => ({
      monthKey,
      monthLabel: formatMonthLabel(monthKey),
      paidBills: agg.paidBills,
      sales: Math.round(agg.sales * 100) / 100,
      avgBillValue:
        agg.paidBills > 0
          ? Math.round((agg.sales / agg.paidBills) * 100) / 100
          : 0,
    }));
}

export function computePaymentReportRows(bills: CompletedBillRecord[]): {
  rows: PaymentReportRow[];
  totalCollected: number;
  totalPending: number;
  splitCashTotal: number;
  splitUpiTotal: number;
} {
  const acc = new Map<
    BillPaymentMethod,
    {
      collectedAmount: number;
      collectedCount: number;
      pendingAmount: number;
      pendingCount: number;
    }
  >();

  for (const meta of PAYMENT_METHOD_META) {
    acc.set(meta.id, {
      collectedAmount: 0,
      collectedCount: 0,
      pendingAmount: 0,
      pendingCount: 0,
    });
  }

  let totalCollected = 0;
  let totalPending = 0;
  let splitCashTotal = 0;
  let splitUpiTotal = 0;

  for (const bill of bills) {
    if (bill.status === "Cancelled") continue;
    const amount = Number(bill.total) || 0;
    const method: BillPaymentMethod =
      bill.paymentMethod === "upi" ||
      bill.paymentMethod === "card" ||
      bill.paymentMethod === "split"
        ? bill.paymentMethod
        : "cash";

    const bucket = acc.get(method)!;
    if (bill.status === "Paid") {
      bucket.collectedAmount += amount;
      bucket.collectedCount += 1;
      totalCollected += amount;

      if (method === "split" && bill.paymentDetails) {
        splitCashTotal += Number(bill.paymentDetails.cashAmount) || 0;
        splitUpiTotal += Number(bill.paymentDetails.upiAmount) || 0;
      }
    } else if (bill.status === "Pending") {
      bucket.pendingAmount += amount;
      bucket.pendingCount += 1;
      totalPending += amount;
    }
  }

  const rows: PaymentReportRow[] = PAYMENT_METHOD_META.map((meta) => {
    const bucket = acc.get(meta.id)!;
    const collectedAmount = Math.round(bucket.collectedAmount * 100) / 100;
    const pendingAmount = Math.round(bucket.pendingAmount * 100) / 100;
    return {
      method: meta.id,
      label: meta.label,
      collectedAmount,
      collectedCount: bucket.collectedCount,
      pendingAmount,
      pendingCount: bucket.pendingCount,
      totalTransactions: bucket.collectedCount + bucket.pendingCount,
      sharePercent:
        totalCollected > 0
          ? Math.round((collectedAmount / totalCollected) * 1000) / 10
          : 0,
    };
  });

  return {
    rows,
    totalCollected: Math.round(totalCollected * 100) / 100,
    totalPending: Math.round(totalPending * 100) / 100,
    splitCashTotal: Math.round(splitCashTotal * 100) / 100,
    splitUpiTotal: Math.round(splitUpiTotal * 100) / 100,
  };
}

export function computeItemSalesRows(
  bills: CompletedBillRecord[],
  menuItems: FoodItem[]
): ItemSalesRow[] {
  const lookup = buildCategoryLookup(menuItems);
  const itemMap = new Map<
    string,
    { name: string; category: string; quantitySold: number; totalSales: number }
  >();

  for (const bill of bills) {
    if (bill.status !== "Paid") continue;
    for (const item of bill.items || []) {
      const name = item.name?.trim() || "Unknown Item";
      const category = resolveItemCategory(item, lookup);
      const qty = Math.max(0, Number(item.quantity) || 0);
      const price = Math.max(0, Number(item.price) || 0);
      const lineTotal = qty * price;
      const key = `${name.toLowerCase()}::${category.toLowerCase()}`;

      const existing = itemMap.get(key) ?? {
        name,
        category,
        quantitySold: 0,
        totalSales: 0,
      };
      existing.quantitySold += qty;
      existing.totalSales += lineTotal;
      itemMap.set(key, existing);
    }
  }

  return Array.from(itemMap.entries())
    .map(([key, agg]) => ({
      key,
      name: agg.name,
      category: agg.category,
      quantitySold: agg.quantitySold,
      totalSales: Math.round(agg.totalSales * 100) / 100,
      averageSellingPrice:
        agg.quantitySold > 0
          ? Math.round((agg.totalSales / agg.quantitySold) * 100) / 100
          : 0,
    }))
    .sort((a, b) => b.totalSales - a.totalSales || b.quantitySold - a.quantitySold);
}

export function computeCategorySalesRows(
  bills: CompletedBillRecord[],
  menuItems: FoodItem[]
): CategorySalesRow[] {
  const lookup = buildCategoryLookup(menuItems);
  const catMap = new Map<
    string,
    { itemsSold: number; totalSales: number; billSet: Set<string> }
  >();

  let grandTotal = 0;

  for (const bill of bills) {
    if (bill.status !== "Paid") continue;
    for (const item of bill.items || []) {
      const category = resolveItemCategory(item, lookup);
      const qty = Math.max(0, Number(item.quantity) || 0);
      const price = Math.max(0, Number(item.price) || 0);
      const lineTotal = qty * price;

      const existing = catMap.get(category) ?? {
        itemsSold: 0,
        totalSales: 0,
        billSet: new Set<string>(),
      };
      existing.itemsSold += qty;
      existing.totalSales += lineTotal;
      existing.billSet.add(bill.billNumber);
      catMap.set(category, existing);
      grandTotal += lineTotal;
    }
  }

  return Array.from(catMap.entries())
    .map(([category, agg]) => ({
      category,
      itemsSold: agg.itemsSold,
      totalSales: Math.round(agg.totalSales * 100) / 100,
      sharePercent:
        grandTotal > 0
          ? Math.round((agg.totalSales / grandTotal) * 1000) / 10
          : 0,
      billCount: agg.billSet.size,
    }))
    .sort((a, b) => b.totalSales - a.totalSales);
}

export function computeDashboardReport(
  bills: CompletedBillRecord[],
  menuItems: FoodItem[],
  bounds: ResolvedDateBounds
): DashboardReportData {
  const scopedBills = filterBillsByDateBounds(bills, bounds);

  let totalSales = 0;
  let paidBillsCount = 0;
  let pendingAmount = 0;
  let pendingBillsCount = 0;
  let cancelledAmount = 0;
  let cancelledBillsCount = 0;

  for (const bill of scopedBills) {
    const amount = Number(bill.total) || 0;
    if (bill.status === "Paid") {
      totalSales += amount;
      paidBillsCount += 1;
    } else if (bill.status === "Pending") {
      pendingAmount += amount;
      pendingBillsCount += 1;
    } else if (bill.status === "Cancelled") {
      cancelledAmount += amount;
      cancelledBillsCount += 1;
    }
  }

  const roundedSales = Math.round(totalSales * 100) / 100;
  const paymentAgg = computePaymentReportRows(scopedBills);

  return {
    totalSales: roundedSales,
    totalBills: scopedBills.length,
    paidBillsCount,
    averageBillValue:
      paidBillsCount > 0
        ? Math.round((roundedSales / paidBillsCount) * 100) / 100
        : 0,
    totalPaymentsReceived: paymentAgg.totalCollected,
    pendingAmount: Math.round(pendingAmount * 100) / 100,
    pendingBillsCount,
    cancelledAmount: Math.round(cancelledAmount * 100) / 100,
    cancelledBillsCount,
    dailyTrend: computeDailySalesSeries(scopedBills),
    paymentDistribution: paymentAgg.rows,
    topSellingItems: computeItemSalesRows(scopedBills, menuItems),
    categoryDistribution: computeCategorySalesRows(scopedBills, menuItems),
  };
}

export function computeTaxGstReport(bills: CompletedBillRecord[]) {
  const nonCancelled = bills.filter((b) => b.status !== "Cancelled");
  const gstBills = nonCancelled.filter(
    (b) => (Number(b.tax) || 0) > 0 || (Number(b.taxRate) || 0) > 0
  );
  const nonGstBills = nonCancelled.filter(
    (b) => (Number(b.tax) || 0) === 0 && (Number(b.taxRate) || 0) === 0
  );

  const gstTaxableSales = gstBills.reduce(
    (sum, b) => sum + (Number(b.subtotal) || 0),
    0
  );
  const totalGstCollected = gstBills.reduce(
    (sum, b) => sum + (Number(b.tax) || 0),
    0
  );
  const nonGstSales = nonGstBills.reduce(
    (sum, b) => sum + (Number(b.total) || 0),
    0
  );

  return {
    totalActiveBills: nonCancelled.length,
    gstBillsCount: gstBills.length,
    nonGstBillsCount: nonGstBills.length,
    gstTaxableSales: Math.round(gstTaxableSales * 100) / 100,
    totalGstCollected: Math.round(totalGstCollected * 100) / 100,
    nonGstSales: Math.round(nonGstSales * 100) / 100,
    rows: nonCancelled,
  };
}

export function computeInventorySummary(ingredients: InventoryItem[]) {
  let inStockCount = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;

  for (const item of ingredients) {
    if (item.status === "Out of Stock") outOfStockCount += 1;
    else if (item.status === "Low Stock") lowStockCount += 1;
    else inStockCount += 1;
  }

  return {
    totalCount: ingredients.length,
    inStockCount,
    lowStockCount,
    outOfStockCount,
  };
}

export function filterStockMovementsByBounds(
  history: StockMovementRecord[],
  bounds: ResolvedDateBounds
): StockMovementRecord[] {
  return history.filter((rec) => isTimestampWithinBounds(rec.createdAt, bounds));
}
