export type BillDateTimeParts = {
  dateLabel: string;
  timeLabel: string;
  rawLabel: string;
};

/**
 * Formats a numeric rupee amount with Indian digit grouping (`en-IN`)
 * and fixed two-decimal precision.
 */
export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `₹${safe.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Normalizes payment method keys into concise badge labels for tables. */
export function formatPaymentMethodBadgeLabel(method: string): string {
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

/** Formats payment method keys into detailed descriptive modal labels. */
export function formatPaymentMethodDetailLabel(method: string): string {
  switch (method.toLowerCase()) {
    case "cash":
      return "Cash";
    case "upi":
      return "UPI";
    case "card":
      return "Card";
    case "split":
      return "Cash + UPI (Split)";
    default:
      return method.toUpperCase();
  }
}

/**
 * Splits a bill timestamp into consistently formatted date and time parts
 * while retaining the original stored timestamp as a tooltip fallback.
 */
export function formatBillDateTime(
  createdAt?: string,
  fallbackDate?: string
): BillDateTimeParts {
  const rawLabel = fallbackDate || createdAt || "—";

  if (createdAt) {
    const parsed = new Date(createdAt);
    if (!Number.isNaN(parsed.getTime())) {
      return {
        dateLabel: parsed.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
        timeLabel: parsed
          .toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          })
          .toUpperCase(),
        rawLabel,
      };
    }
  }

  if (fallbackDate) {
    const commaIdx = fallbackDate.indexOf(",");
    if (commaIdx > -1) {
      return {
        dateLabel: fallbackDate.slice(0, commaIdx).trim() || fallbackDate,
        timeLabel: fallbackDate.slice(commaIdx + 1).trim().toUpperCase(),
        rawLabel,
      };
    }
  }

  return {
    dateLabel: rawLabel,
    timeLabel: "",
    rawLabel,
  };
}
