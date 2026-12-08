import { toast } from "sonner";
import { isFeatureEnabledInStorage } from "@/features/features/feature-storage";

/** Escapes a single CSV field cleanly per RFC 4180. */
function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return "";
  const raw = String(value);
  if (/[",\r\n]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

/**
 * Generates and downloads a UTF-8 CSV file (with Excel-friendly BOM)
 * using all provided filtered rows. Blocked if Super Admin disabled CSV Export.
 */
export function exportRowsToCsv(
  filenameBase: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): boolean {
  if (!isFeatureEnabledInStorage("csv_export")) {
    toast.error("CSV export disabled", {
      description:
        "CSV export has been disabled by the installation Super Admin.",
    });
    return false;
  }

  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }

  try {
    const csvLines = [
      headers.map(escapeCsvCell).join(","),
      ...rows.map((row) => row.map(escapeCsvCell).join(",")),
    ];
    const csvContent = `\uFEFF${csvLines.join("\r\n")}`;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const dateStamp = new Date().toISOString().slice(0, 10);
    const cleanName = filenameBase.replace(/[^a-zA-Z0-9-_]/g, "-");

    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${cleanName}-${dateStamp}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Guarded PDF export helper. Blocks PDF downloads when Super Admin disables
 * PDF Export, without affecting unrelated native printing.
 */
export function exportDocumentToPdf(onGeneratePdf?: () => void): boolean {
  if (!isFeatureEnabledInStorage("pdf_export")) {
    toast.error("PDF export disabled", {
      description:
        "PDF export has been disabled by the installation Super Admin.",
    });
    return false;
  }

  if (onGeneratePdf) {
    onGeneratePdf();
  }
  return true;
}

/** Triggers native browser print for the active report page. */
export function triggerReportPrint(): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  document.documentElement.removeAttribute("data-receipt-printing");
  window.print();
}
