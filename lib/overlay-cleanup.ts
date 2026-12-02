/**
 * Clears orphaned modal scroll-lock, pointer-events, and aria-hidden attributes
 * when no active dialog, alert-dialog, or sheet layer remains open.
 */
export function restoreBodyInteractiveState(): void {
  if (typeof document === "undefined") return;

  const hasOpenLayer = document.querySelector(
    '[data-slot="dialog-content"][data-state="open"], [data-slot="alert-dialog-content"][data-state="open"], [data-slot="sheet-content"][data-state="open"]'
  );
  if (hasOpenLayer) return;

  if (document.body.style.pointerEvents === "none") {
    document.body.style.removeProperty("pointer-events");
  }
  if (document.body.style.overflow === "hidden") {
    document.body.style.removeProperty("overflow");
  }
  document.body.removeAttribute("data-scroll-locked");

  const shell = document.getElementById("app-shell-root");
  if (shell) {
    shell.removeAttribute("aria-hidden");
    shell.removeAttribute("data-aria-hidden");
  }
}
