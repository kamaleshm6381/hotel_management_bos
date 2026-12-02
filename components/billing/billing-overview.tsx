"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  IndianRupee,
  ReceiptText,
  TrendingUp,
  Wallet,
  Plus,
  ArrowRight,
  ArrowUpRight,
  Eye,
  Calendar,
  Layers,
  CheckCircle2,
  XCircle,
  Boxes,
  AlertTriangle,
  Utensils,
  History,
  PackageCheck,
} from "lucide-react";

import { useBillingStore } from "@/stores/billing.store";
import { useInventoryStore } from "@/stores/inventory.store";
import { Button } from "@/components/ui/button";
import { BillDetailModal } from "@/components/billing/bill-detail-modal";
import { SalesPerformanceChart } from "@/components/billing/dashboard/sales-performance-chart";
import { PaymentAnalyticsCard } from "@/components/billing/dashboard/payment-analytics-card";
import { TopSellingItemsCard } from "@/components/billing/dashboard/top-selling-items-card";
import { PageHeader } from "@/components/common/page-header";
import { StatCard } from "@/components/common/stat-card";
import { StatusBadge } from "@/components/common/status-badge";
import {
  DataTableContainer,
  ErpTable,
  TableEmptyState,
  TablePagination,
  TableScrollWrapper,
} from "@/components/common/data-table";
import type { CompletedBillRecord } from "@/features/billing/bill.types";

const emptySubscribe = () => () => {};

function formatINR(value: number): string {
  return `₹${value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatPaymentLabel(method: string): string {
  switch (method.toLowerCase()) {
    case "cash":
      return "Cash";
    case "upi":
      return "UPI";
    case "card":
      return "Card";
    case "split":
      return "Split";
    default:
      return method;
  }
}

export function BillingOverview() {
  const bills = useBillingStore((state) => state.bills);
  const billsLoaded = useBillingStore((state) => state.billsLoaded);
  const loadBills = useBillingStore((state) => state.loadBills);

  const ingredients = useInventoryStore((state) => state.ingredients);
  const inventoryLoaded = useInventoryStore((state) => state.loaded);
  const loadInventory = useInventoryStore((state) => state.loadInventory);

  const [selectedBill, setSelectedBill] =
    useState<CompletedBillRecord | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  const [recentPage, setRecentPage] = useState(1);
  const [recentPageSize, setRecentPageSize] = useState(5);

  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  useEffect(() => {
    if (!billsLoaded) {
      loadBills();
    }
    if (!inventoryLoaded) {
      loadInventory();
    }
  }, [billsLoaded, loadBills, inventoryLoaded, loadInventory]);

  // Inventory summary metrics (Total, In Stock, Low Stock, Out of Stock)
  const inventoryMetrics = useMemo(() => {
    const total = ingredients.length;
    const inStock = ingredients.filter((i) => i.status === "In Stock").length;
    const lowStock = ingredients.filter((i) => i.status === "Low Stock").length;
    const outOfStock = ingredients.filter(
      (i) => i.status === "Out of Stock"
    ).length;
    return { total, inStock, lowStock, outOfStock };
  }, [ingredients]);

  // Watchlist prioritized with Out of Stock first, then Low Stock
  const lowStockIngredients = useMemo(() => {
    return ingredients
      .filter((i) => i.status === "Low Stock" || i.status === "Out of Stock")
      .sort((a, b) => {
        if (a.status === b.status) return a.currentStock - b.currentStock;
        return a.status === "Out of Stock" ? -1 : 1;
      })
      .slice(0, 5);
  }, [ingredients]);

  // Today's KPI & Payment Channel metrics
  const todayMetrics = useMemo(() => {
    if (!isClient) {
      return {
        totalSalesToday: 0,
        paidCountToday: 0,
        avgBillValueToday: 0,
        cashToday: 0,
        upiToday: 0,
        cardToday: 0,
        otherToday: 0,
      };
    }

    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    const dayOfMonth = today.getDate();
    const todayStart = new Date(year, month, dayOfMonth, 0, 0, 0, 0).getTime();
    const todayEnd = new Date(year, month, dayOfMonth, 23, 59, 59, 999).getTime();

    const todayPaidBills = bills.filter((b) => {
      if (b.status !== "Paid") return false;
      const t = new Date(b.createdAt).getTime();
      return !isNaN(t) && t >= todayStart && t <= todayEnd;
    });

    const totalSalesToday = todayPaidBills.reduce((sum, b) => sum + b.total, 0);
    const paidCountToday = todayPaidBills.length;
    const avgBillValueToday =
      paidCountToday > 0 ? totalSalesToday / paidCountToday : 0;

    let cashToday = 0;
    let upiToday = 0;
    let cardToday = 0;
    let otherToday = 0;

    todayPaidBills.forEach((b) => {
      const m = b.paymentMethod.toLowerCase();
      if (m === "cash") {
        cashToday += b.total;
      } else if (m === "upi") {
        upiToday += b.total;
      } else if (m === "card") {
        cardToday += b.total;
      } else if (m === "split") {
        const cash = b.paymentDetails?.cashAmount || 0;
        const upi = b.paymentDetails?.upiAmount || 0;
        const card = b.paymentDetails?.cardAmount || 0;
        cashToday += cash;
        upiToday += upi;
        cardToday += card;
        const allocated = cash + upi + card;
        if (b.total - allocated > 0.01) {
          otherToday += b.total - allocated;
        }
      } else {
        otherToday += b.total;
      }
    });

    return {
      totalSalesToday,
      paidCountToday,
      avgBillValueToday,
      cashToday,
      upiToday,
      cardToday,
      otherToday,
    };
  }, [bills, isClient]);

  // All bills sorted newest first for Recent Bills table
  const sortedBills = useMemo(() => {
    return [...bills].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [bills]);

  const recentTotalPages = Math.max(
    1,
    Math.ceil(sortedBills.length / recentPageSize)
  );
  const safeRecentPage = Math.min(recentPage, recentTotalPages);

  const recentBills = useMemo(() => {
    const start = (safeRecentPage - 1) * recentPageSize;
    return sortedBills.slice(start, start + recentPageSize);
  }, [sortedBills, safeRecentPage, recentPageSize]);

  const handleViewBill = (bill: CompletedBillRecord) => {
    setSelectedBill(bill);
    setDetailOpen(true);
  };

  const todayFormatted = useMemo(() => {
    if (!isClient) return "";
    return new Date().toLocaleDateString("en-IN", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }, [isClient]);

  const cashSharePercent =
    todayMetrics.totalSalesToday > 0
      ? ((todayMetrics.cashToday / todayMetrics.totalSalesToday) * 100).toFixed(
          0
        )
      : null;

  const inventorySummaryCards = [
    {
      key: "total",
      label: "Total Ingredients",
      value: inventoryMetrics.total,
      subtitle: "Tracked items",
      icon: Boxes,
      iconBoxClass:
        "border-slate-200 bg-slate-50 text-slate-700 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-300",
      valueClass: "text-slate-900 dark:text-white",
    },
    {
      key: "in-stock",
      label: "In Stock",
      value: inventoryMetrics.inStock,
      subtitle: "Adequate stock",
      icon: PackageCheck,
      iconBoxClass:
        "border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-400",
      valueClass: "text-emerald-700 dark:text-emerald-400",
    },
    {
      key: "low-stock",
      label: "Low Stock",
      value: inventoryMetrics.lowStock,
      subtitle: "Needs restock",
      icon: AlertTriangle,
      iconBoxClass:
        "border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-400",
      valueClass: "text-amber-600 dark:text-amber-400",
    },
    {
      key: "out-of-stock",
      label: "Out of Stock",
      value: inventoryMetrics.outOfStock,
      subtitle: "Zero remaining",
      icon: XCircle,
      iconBoxClass:
        "border-red-200/80 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400",
      valueClass: "text-red-600 dark:text-red-400",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Billing Overview Header */}
      <PageHeader
        className="pb-3.5"
        title="Billing Overview"
        description="Daily sales performance, payment breakdown, top-selling dishes, kitchen inventory, and recent bills."
        badge={
          todayFormatted ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-300">
              <Calendar
                size={12}
                className="text-[#991B1B] dark:text-red-400"
              />
              <span>{todayFormatted}</span>
            </span>
          ) : null
        }
        actions={
          <Link href="/">
            <Button className="gap-2 font-semibold shadow-xs transition-all duration-150">
              <Plus size={16} />
              Create New Bill
            </Button>
          </Link>
        }
      />

      {/* Quick Actions Strip */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/"
          className="stat-card-erp group flex items-center justify-between gap-3 p-3.5 transition-all duration-150 hover:border-[#991B1B]/45 dark:hover:border-red-500/45"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#991B1B] text-white dark:bg-[#B91C1C]">
              <ReceiptText size={17} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                POS Billing Counter
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Create bill &amp; collect payment
              </p>
            </div>
          </div>
          <ArrowRight
            size={15}
            className="text-slate-400 group-hover:text-[#991B1B] dark:group-hover:text-red-400 group-hover:translate-x-0.5 transition-all duration-150 shrink-0"
          />
        </Link>

        <Link
          href="/menu"
          className="stat-card-erp group flex items-center justify-between gap-3 p-3.5 transition-all duration-150 hover:border-[#991B1B]/45 dark:hover:border-red-500/45"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-200">
              <Utensils size={17} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                Menu Management
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Manage dishes &amp; pricing
              </p>
            </div>
          </div>
          <ArrowRight
            size={15}
            className="text-slate-400 group-hover:text-[#991B1B] dark:group-hover:text-red-400 group-hover:translate-x-0.5 transition-all duration-150 shrink-0"
          />
        </Link>

        <Link
          href="/inventory"
          className="stat-card-erp group flex items-center justify-between gap-3 p-3.5 transition-all duration-150 hover:border-[#991B1B]/45 dark:hover:border-red-500/45"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-200">
              <Boxes size={17} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                Kitchen Inventory
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Adjust stock &amp; monitor alerts
              </p>
            </div>
          </div>
          <ArrowRight
            size={15}
            className="text-slate-400 group-hover:text-[#991B1B] dark:group-hover:text-red-400 group-hover:translate-x-0.5 transition-all duration-150 shrink-0"
          />
        </Link>

        <Link
          href="/history"
          className="stat-card-erp group flex items-center justify-between gap-3 p-3.5 transition-all duration-150 hover:border-[#991B1B]/45 dark:hover:border-red-500/45"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-200">
              <History size={17} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                Bill History
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Search invoices &amp; settlements
              </p>
            </div>
          </div>
          <ArrowRight
            size={15}
            className="text-slate-400 group-hover:text-[#991B1B] dark:group-hover:text-red-400 group-hover:translate-x-0.5 transition-all duration-150 shrink-0"
          />
        </Link>
      </div>

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="animate-dashboard-enter h-full">
          <StatCard
            title="Today's Total Sales"
            value={formatINR(todayMetrics.totalSalesToday)}
            subtitle={`From ${todayMetrics.paidCountToday} completed ${
              todayMetrics.paidCountToday === 1 ? "bill" : "bills"
            }`}
            icon={IndianRupee}
            tone="brand"
          />
        </div>

        <div
          className="animate-dashboard-enter h-full"
          style={{ animationDelay: "40ms" }}
        >
          <StatCard
            title="Paid Bills Today"
            value={todayMetrics.paidCountToday}
            subtitle="Successfully settled today"
            icon={ReceiptText}
            tone="success"
          />
        </div>

        <div
          className="animate-dashboard-enter h-full"
          style={{ animationDelay: "80ms" }}
        >
          <StatCard
            title="Average Bill Value"
            value={formatINR(todayMetrics.avgBillValueToday)}
            subtitle="Average revenue per paid bill"
            icon={TrendingUp}
            tone="info"
          />
        </div>

        <div
          className="animate-dashboard-enter h-full"
          style={{ animationDelay: "120ms" }}
        >
          <StatCard
            title="Cash Received Today"
            value={formatINR(todayMetrics.cashToday)}
            subtitle={
              cashSharePercent !== null
                ? `${cashSharePercent}% of today's settled sales`
                : "Physical cash drawer intake"
            }
            icon={Wallet}
            tone="warning"
          />
        </div>
      </div>

      {/* Sales Performance & Payment Analytics Row */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <SalesPerformanceChart bills={bills} isClient={isClient} />
        </div>

        <div className="xl:col-span-5">
          <PaymentAnalyticsCard
            cashAmount={todayMetrics.cashToday}
            upiAmount={todayMetrics.upiToday}
            cardAmount={todayMetrics.cardToday}
            otherAmount={todayMetrics.otherToday}
          />
        </div>
      </div>

      {/* Top Selling Items & Kitchen Inventory Summary Row */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-5">
          <TopSellingItemsCard bills={bills} isClient={isClient} />
        </div>

        <section className="flex h-full flex-col gap-3.5 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Kitchen Inventory Summary
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Raw material stock availability and minimum threshold alerts
              </p>
            </div>
            <Link href="/inventory" className="shrink-0">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs font-semibold transition-colors duration-150"
              >
                Open Inventory
                <ArrowRight size={14} />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-2 lg:grid-cols-4">
            {inventorySummaryCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.key}
                  className="stat-card-erp flex h-full flex-col justify-between p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xl font-bold tracking-tight financial-value sm:text-2xl ${card.valueClass}`}
                    >
                      {card.value}
                    </span>
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${card.iconBoxClass}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>

                  <div className="mt-2.5 border-t border-slate-100 pt-2 dark:border-[#343A40]/70">
                    <p className="text-[11.5px] font-semibold leading-tight text-slate-800 dark:text-slate-100">
                      {card.label}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {card.subtitle}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Low Stock Watchlist */}
          <div className="stat-card-erp flex flex-1 flex-col overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 px-4 py-2.5 dark:border-[#343A40]">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  Low Stock Watchlist
                </span>
                {lowStockIngredients.length > 0 && (
                  <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10.5px] font-bold text-amber-800 financial-value dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
                    {inventoryMetrics.lowStock + inventoryMetrics.outOfStock} alert
                    {inventoryMetrics.lowStock + inventoryMetrics.outOfStock ===
                    1
                      ? ""
                      : "s"}
                  </span>
                )}
              </div>

              <Link
                href="/inventory"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#991B1B] hover:underline dark:text-red-400"
              >
                Manage Stock
                <ArrowRight size={12} />
              </Link>
            </div>

            <div className="flex-1 px-4 py-1.5">
              {lowStockIngredients.length > 0 ? (
                <div className="divide-y divide-slate-100 dark:divide-[#343A40]">
                  {lowStockIngredients.map((item) => (
                    <Link
                      key={item.id}
                      href={`/inventory?search=${encodeURIComponent(item.name)}`}
                      className="group -mx-1.5 flex flex-col gap-1.5 rounded-lg px-2 py-2 text-xs transition-colors duration-150 hover:bg-slate-50 dark:hover:bg-[#252A30]/75 lg:grid lg:grid-cols-[minmax(0,1fr)_82px_84px_74px_92px_14px] lg:items-center lg:gap-2"
                    >
                      <div className="flex items-center justify-between gap-2 lg:contents">
                        <span
                          className="truncate font-semibold text-slate-900 transition-colors group-hover:text-[#991B1B] dark:text-white dark:group-hover:text-red-400"
                          title={item.name}
                        >
                          {item.name}
                        </span>
                        <span className="inline-flex h-5 w-fit max-w-full shrink-0 items-center truncate rounded-md border border-slate-200/80 bg-slate-100 px-2 text-[10.5px] font-medium leading-none text-slate-600 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-300">
                          {item.category}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 lg:contents">
                        <span className="whitespace-nowrap text-slate-600 financial-value dark:text-slate-300 lg:text-right">
                          <span className="text-slate-400 dark:text-slate-500">
                            Stock:{" "}
                          </span>
                          <strong
                            className={
                              item.currentStock === 0
                                ? "text-red-600 dark:text-red-400"
                                : "text-amber-600 dark:text-amber-400"
                            }
                          >
                            {item.currentStock} {item.unit}
                          </strong>
                        </span>

                        <span className="whitespace-nowrap text-slate-400 financial-value dark:text-slate-500 lg:text-right">
                          Min: {item.minStockLevel} {item.unit}
                        </span>

                        <div className="flex items-center gap-1.5 lg:contents">
                          <StatusBadge
                            status={item.status}
                            size="xs"
                            className="h-5 min-w-[92px] justify-center"
                          />
                          <ArrowUpRight
                            size={13}
                            className="shrink-0 text-slate-300 transition-colors group-hover:text-[#991B1B] dark:text-slate-600 dark:group-hover:text-red-400"
                          />
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="flex h-full min-h-[104px] items-center justify-center gap-2 py-3 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 size={15} />
                  <span>
                    All raw materials are adequately stocked above minimum
                    levels.
                  </span>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Recent Bills Table */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Recent Bills
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Latest customer invoices generated at the billing counter
            </p>
          </div>
          <Link href="/history" className="shrink-0">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs font-semibold transition-colors duration-150"
            >
              View All History
              <ArrowRight size={14} />
            </Button>
          </Link>
        </div>

        <DataTableContainer>
          <TableScrollWrapper>
            <ErpTable className="[&_th]:px-3.5 [&_th]:py-2.5 [&_td]:px-3.5 [&_td]:py-2.5">
              <thead>
                <tr>
                  <th>Bill No.</th>
                  <th>Date &amp; Time</th>
                  <th className="text-center">Items Qty</th>
                  <th className="text-center">Payment Method</th>
                  <th className="text-center">Status</th>
                  <th className="text-right">Total Amount</th>
                  <th className="text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {recentBills.length > 0 ? (
                  recentBills.map((bill) => {
                    const totalQty = bill.items.reduce(
                      (sum, item) => sum + item.quantity,
                      0
                    );
                    return (
                      <tr key={bill.billNumber}>
                        <td className="text-[13px] font-semibold text-slate-900 dark:text-white financial-value whitespace-nowrap">
                          {bill.billNumber}
                        </td>
                        <td className="text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap financial-value">
                          {bill.date}
                        </td>
                        <td className="text-center text-[13px] font-medium text-slate-700 dark:text-slate-200 financial-value whitespace-nowrap">
                          {totalQty} {totalQty === 1 ? "item" : "items"}
                        </td>
                        <td className="text-center whitespace-nowrap">
                          <StatusBadge
                            status={formatPaymentLabel(bill.paymentMethod)}
                            size="xs"
                            className="h-[22px] min-w-[66px] justify-center"
                          />
                        </td>
                        <td className="text-center whitespace-nowrap">
                          <StatusBadge
                            status={bill.status}
                            size="xs"
                            className="h-[22px] min-w-[82px] justify-center"
                          />
                        </td>
                        <td className="text-right text-[13.5px] font-bold text-slate-900 dark:text-white financial-value whitespace-nowrap">
                          {formatINR(bill.total)}
                        </td>
                        <td className="text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleViewBill(bill)}
                            className="table-action-btn hover:border-[#991B1B]/45 hover:bg-red-50/60 hover:text-[#991B1B] dark:hover:border-red-500/45 dark:hover:bg-red-950/35 dark:hover:text-red-400"
                            title="View bill details"
                            aria-label={`View bill ${bill.billNumber}`}
                          >
                            <Eye size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <TableEmptyState
                    colSpan={7}
                    icon={<Layers size={22} />}
                    title="No recent bills found"
                    description="Bills created at the POS billing counter will appear here."
                    action={
                      <Link href="/">
                        <Button size="sm" className="gap-1.5">
                          <Plus size={14} />
                          Create First Bill
                        </Button>
                      </Link>
                    }
                  />
                )}
              </tbody>
            </ErpTable>
          </TableScrollWrapper>

          {sortedBills.length > 5 && (
            <TablePagination
              currentPage={safeRecentPage}
              totalPages={recentTotalPages}
              totalItems={sortedBills.length}
              pageSize={recentPageSize}
              onPageChange={setRecentPage}
              onPageSizeChange={(size) => {
                setRecentPageSize(size);
                setRecentPage(1);
              }}
              pageSizeOptions={[5, 10, 20]}
              itemLabel="bills"
            />
          )}
        </DataTableContainer>
      </section>

      {/* Bill Detail Modal */}
      <BillDetailModal
        open={detailOpen}
        onOpenChange={setDetailOpen}
        bill={selectedBill}
      />
    </div>
  );
}
