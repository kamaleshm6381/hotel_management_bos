"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { Keyboard, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

function getIsApplePlatform(): boolean {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & {
    userAgentData?: { platform?: string };
  };
  const platform =
    nav.userAgentData?.platform ||
    navigator.platform ||
    navigator.userAgent ||
    "";
  return /mac|iphone|ipad|ipod/i.test(platform);
}

/**
 * Returns `"⌘"` on macOS after hydration and `"Ctrl"` on Windows/Linux (SSR-safe).
 */
export function useModifierKeyLabel(): "Ctrl" | "⌘" {
  const isApple = useSyncExternalStore(
    emptySubscribe,
    getIsApplePlatform,
    () => false
  );
  return isApple ? "⌘" : "Ctrl";
}

/**
 * Returns true if keyboard event target is a text-entry / editable element
 * where counter shortcuts must stay dormant.
 */
export function isEditableKeyboardTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;

  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
    return true;
  }

  if (target.isContentEditable) return true;

  return Boolean(
    target.closest("[contenteditable='true'], [contenteditable='']")
  );
}

/**
 * Returns true when a Radix modal, sheet, alert-dialog, or select listbox is open.
 */
export function hasOpenBlockingOverlay(): boolean {
  if (typeof document === "undefined") return false;
  return Boolean(
    document.querySelector(
      '[data-slot="dialog-content"][data-state="open"], [data-slot="alert-dialog-content"][data-state="open"], [data-slot="sheet-content"][data-state="open"], [role="listbox"][data-state="open"]'
    )
  );
}

type ShortcutHintProps = {
  keys: string[];
  variant?: "default" | "primary" | "subtle";
  className?: string;
};

/**
 * Small, uniform `<kbd>` shortcut badge aligned to light, subtle, or primary CTA surfaces.
 */
export function ShortcutHint({
  keys,
  variant = "default",
  className,
}: ShortcutHintProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none inline-flex shrink-0 items-center gap-0.5 select-none",
        className
      )}
    >
      {keys.map((keyLabel, index) => (
        <kbd
          key={`${keyLabel}-${index}`}
          className={cn(
            "inline-flex h-[18px] min-w-[1.25rem] items-center justify-center rounded border px-1.5 font-mono text-[10px] font-semibold leading-none tabular-nums",
            variant === "primary"
              ? "border-white/30 bg-white/15 text-white/95"
              : variant === "subtle"
              ? "border-slate-200/90 bg-white/90 text-slate-600 shadow-[0_1px_0_rgba(15,23,42,0.06)] dark:border-[#3F4750] dark:bg-[#252A30] dark:text-slate-300 dark:shadow-[0_1px_0_rgba(0,0,0,0.4)]"
              : "border-slate-200 bg-slate-100/95 text-slate-700 shadow-[0_1px_0_rgba(15,23,42,0.08)] dark:border-[#3F4750] dark:bg-[#252A30] dark:text-slate-200 dark:shadow-[0_1px_0_rgba(0,0,0,0.45)]"
          )}
        >
          {keyLabel}
        </kbd>
      ))}
    </span>
  );
}

type ShortcutDocItem = {
  id: string;
  label: string;
  context?: string;
  keyGroups: {
    keys: string[];
    separatorAfter?: "/" | "+";
  }[];
};

const BILLING_SHORTCUT_ITEMS: ShortcutDocItem[] = [
  {
    id: "focus-search",
    label: "Focus dish search",
    keyGroups: [{ keys: ["/"] }],
  },
  {
    id: "clear-or-close",
    label: "Clear search or dismiss dialogs",
    keyGroups: [{ keys: ["Esc"] }],
  },
  {
    id: "complete-billing",
    label: "Proceed checkout / complete billing",
    keyGroups: [
      { keys: ["Ctrl"], separatorAfter: "/" },
      { keys: ["⌘"], separatorAfter: "+" },
      { keys: ["Enter"] },
    ],
  },
  {
    id: "confirm-amount",
    label: "Submit cash or split amount",
    context: "Amount input",
    keyGroups: [{ keys: ["Enter"] }],
  },
  {
    id: "toggle-payment",
    label: "Switch payment method (Cash / UPI / Split)",
    context: "Payment stage",
    keyGroups: [{ keys: ["F4"] }],
  },
  {
    id: "print-receipt",
    label: "Print completed receipt / invoice",
    context: "Receipt view",
    keyGroups: [
      { keys: ["Ctrl"], separatorAfter: "/" },
      { keys: ["⌘"], separatorAfter: "+" },
      { keys: ["P"] },
    ],
  },
  {
    id: "toggle-help",
    label: "Open or close shortcuts help",
    keyGroups: [{ keys: ["?"] }],
  },
];

type PosShortcutsHelpProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  className?: string;
};

/**
 * Non-blocking anchored popover displaying cross-platform (Windows & macOS) POS shortcuts.
 */
export function PosShortcutsHelp({
  open,
  onOpenChange,
  className,
}: PosShortcutsHelpProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        onOpenChange(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onOpenChange(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onOpenChange]);

  return (
    <div ref={containerRef} className={cn("relative inline-block", className)}>
      <Button
        ref={triggerRef}
        id="pos-shortcuts-trigger"
        type="button"
        variant="outline"
        size="sm"
        aria-expanded={open}
        aria-controls="pos-shortcuts-panel"
        aria-haspopup="dialog"
        onClick={() => onOpenChange(!open)}
        title="View Billing Counter keyboard shortcuts (?)"
        className={cn(
          "h-8.5 gap-1.5 rounded-lg border-slate-200 px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-[#A11D20]/40 hover:bg-red-50/60 hover:text-[#A11D20] focus-visible:ring-2 focus-visible:ring-[#A11D20] dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-200 dark:hover:border-red-500/50 dark:hover:bg-red-950/30 dark:hover:text-red-300",
          open &&
            "border-[#A11D20]/60 bg-red-50/70 text-[#A11D20] dark:border-red-500/60 dark:bg-red-950/35 dark:text-red-300"
        )}
      >
        <Keyboard
          size={14}
          className="text-[#A11D20] dark:text-red-400"
          aria-hidden="true"
        />
        <span>Shortcuts</span>
        <ShortcutHint keys={["?"]} className="hidden sm:inline-flex" />
      </Button>

      {open && (
        <div
          id="pos-shortcuts-panel"
          role="dialog"
          aria-modal="false"
          aria-label="Billing counter keyboard shortcuts"
          className="animate-panel-enter erp-scroll absolute left-0 top-full z-40 mt-2 max-h-[calc(100dvh-8rem)] w-[352px] max-w-[calc(100vw-2rem)] overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white shadow-xl sm:left-auto sm:right-0 dark:border-[#343A40] dark:bg-[#1E2226]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 dark:border-[#343A40] dark:bg-[#191C20]">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md border border-red-200/80 bg-red-50 text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
                <Keyboard size={13} aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  POS Keyboard Shortcuts
                </p>
                <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                  Windows (Ctrl) · macOS (⌘)
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onOpenChange(false);
                triggerRef.current?.focus();
              }}
              aria-label="Close keyboard shortcuts help"
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] dark:hover:bg-[#252A30] dark:hover:text-slate-200"
            >
              <X size={14} />
            </button>
          </div>

          {/* Shortcut List */}
          <div className="divide-y divide-slate-100 px-3.5 py-1.5 dark:divide-[#343A40]/70">
            {BILLING_SHORTCUT_ITEMS.map((shortcut) => (
              <div
                key={shortcut.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-medium text-slate-800 dark:text-slate-100">
                    {shortcut.label}
                  </p>
                  {shortcut.context && (
                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                      {shortcut.context}
                    </p>
                  )}
                </div>

                <div
                  aria-hidden="true"
                  className="flex shrink-0 items-center justify-end gap-1"
                >
                  {shortcut.keyGroups.map((group, idx) => (
                    <span key={idx} className="inline-flex items-center gap-1">
                      <ShortcutHint keys={group.keys} />
                      {group.separatorAfter && (
                        <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500">
                          {group.separatorAfter}
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Guard Note */}
          <div className="border-t border-slate-200/80 bg-slate-50/70 px-3.5 py-2 text-[10.5px] text-slate-500 dark:border-[#343A40] dark:bg-[#191C20] dark:text-slate-400">
            Paused automatically while typing inside inputs, textareas, or open
            dialogs.
          </div>
        </div>
      )}
    </div>
  );
}
