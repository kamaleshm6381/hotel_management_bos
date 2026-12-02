"use client";

import { useEffect, useState, useCallback, useSyncExternalStore } from "react";
import {
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { cn } from "@/lib/utils";

const ZOOM_STORAGE_KEY = "hotel_billing_zoom";
const DEFAULT_ZOOM = 100;
const MIN_ZOOM = 75;
const MAX_ZOOM = 150;
const ZOOM_STEP = 10;

const emptySubscribe = () => () => {};

export function DisplayControls() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);

  const applyZoom = useCallback((newZoom: number, showToast = false) => {
    const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, newZoom));
    setZoom(clamped);

    if (typeof window !== "undefined") {
      try {
        const factor = clamped / 100;
        document.documentElement.style.setProperty(
          "--zoom-factor",
          String(factor)
        );
        (
          document.documentElement.style as unknown as Record<string, string>
        ).zoom = `${clamped}%`;
        localStorage.setItem(ZOOM_STORAGE_KEY, String(clamped));
      } catch (err) {
        console.error("Failed to apply zoom:", err);
      }
    }

    if (showToast) {
      if (clamped === DEFAULT_ZOOM) {
        toast.info("Display zoom reset to 100%");
      } else {
        toast.info(`Display zoom set to ${clamped}%`);
      }
    }
  }, []);

  useEffect(() => {
    if (!isClient) return;

    try {
      const stored = localStorage.getItem(ZOOM_STORAGE_KEY);
      if (stored) {
        const parsed = parseInt(stored, 10);
        if (!isNaN(parsed) && parsed >= MIN_ZOOM && parsed <= MAX_ZOOM) {
          const factor = parsed / 100;
          document.documentElement.style.setProperty(
            "--zoom-factor",
            String(factor)
          );
          (
            document.documentElement.style as unknown as Record<string, string>
          ).zoom = `${parsed}%`;
          queueMicrotask(() => setZoom(parsed));
        }
      }
    } catch {
      // ignore storage errors
    }

    const handleFullscreenChange = () => {
      const full = Boolean(
        document.fullscreenElement ||
          (document as unknown as Record<string, unknown>)
            .webkitFullscreenElement ||
          (document as unknown as Record<string, unknown>)
            .mozFullScreenElement ||
          (document as unknown as Record<string, unknown>).msFullscreenElement
      );
      setIsFullscreen(full);
    };

    handleFullscreenChange();
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    document.addEventListener("mozfullscreenchange", handleFullscreenChange);
    document.addEventListener("MSFullscreenChange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener(
        "webkitfullscreenchange",
        handleFullscreenChange
      );
      document.removeEventListener("mozfullscreenchange", handleFullscreenChange);
      document.removeEventListener("MSFullscreenChange", handleFullscreenChange);
    };
  }, [isClient]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        const docEl = document.documentElement as unknown as {
          requestFullscreen?: () => Promise<void>;
          webkitRequestFullscreen?: () => Promise<void>;
          mozRequestFullScreen?: () => Promise<void>;
          msRequestFullscreen?: () => Promise<void>;
        };

        if (docEl.requestFullscreen) {
          await docEl.requestFullscreen();
        } else if (docEl.webkitRequestFullscreen) {
          await docEl.webkitRequestFullscreen();
        } else if (docEl.mozRequestFullScreen) {
          await docEl.mozRequestFullScreen();
        } else if (docEl.msRequestFullscreen) {
          await docEl.msRequestFullscreen();
        }
        toast.success("Full Screen Mode enabled", {
          description: "Press Esc or click Exit Full Screen to return.",
        });
      } else {
        const doc = document as unknown as {
          exitFullscreen?: () => Promise<void>;
          webkitExitFullscreen?: () => Promise<void>;
          mozCancelFullScreen?: () => Promise<void>;
          msExitFullscreen?: () => Promise<void>;
        };

        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        } else if (doc.mozCancelFullScreen) {
          await doc.mozCancelFullScreen();
        } else if (doc.msExitFullscreen) {
          await doc.msExitFullscreen();
        }
        toast.info("Exited Full Screen Mode");
      }
    } catch (err) {
      toast.error("Could not toggle Full Screen", {
        description: "Your browser may require user gesture or permissions.",
      });
      console.error(err);
    }
  };

  if (!isClient) {
    return null;
  }

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      <ThemeToggle />

      {/* Zoom Controls Pill */}
      <div
        className="flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 shadow-xs transition-colors dark:border-[#343A40] dark:bg-[#141619]"
        title="Adjust application display size"
      >
        <button
          type="button"
          onClick={() => applyZoom(zoom - ZOOM_STEP, true)}
          disabled={zoom <= MIN_ZOOM}
          aria-label="Zoom out"
          title={`Zoom out (-${ZOOM_STEP}%)`}
          className="flex size-7 cursor-pointer items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-white hover:text-slate-900 hover:shadow-xs disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-[#252A30] dark:hover:text-white"
        >
          <ZoomOut size={14} />
        </button>

        <button
          type="button"
          onClick={() => applyZoom(DEFAULT_ZOOM, true)}
          aria-label="Reset zoom to 100%"
          title="Click to reset zoom to 100%"
          className="flex min-w-[42px] cursor-pointer items-center justify-center px-1 text-xs font-bold text-slate-800 financial-value transition-colors hover:text-[#991B1B] dark:text-slate-100 dark:hover:text-red-400"
        >
          {zoom}%
        </button>

        <button
          type="button"
          onClick={() => applyZoom(zoom + ZOOM_STEP, true)}
          disabled={zoom >= MAX_ZOOM}
          aria-label="Zoom in"
          title={`Zoom in (+${ZOOM_STEP}%)`}
          className="flex size-7 cursor-pointer items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-white hover:text-slate-900 hover:shadow-xs disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-[#252A30] dark:hover:text-white"
        >
          <ZoomIn size={14} />
        </button>

        {zoom !== DEFAULT_ZOOM && (
          <button
            type="button"
            onClick={() => applyZoom(DEFAULT_ZOOM, true)}
            aria-label="Reset zoom"
            title="Reset to 100%"
            className="flex size-6 cursor-pointer items-center justify-center rounded-md text-[#991B1B] transition-colors hover:bg-white dark:text-red-400 dark:hover:bg-[#252A30]"
          >
            <RotateCcw size={11} />
          </button>
        )}
      </div>

      {/* Full Screen Toggle */}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={toggleFullscreen}
        aria-label={isFullscreen ? "Exit Full Screen" : "Enter Full Screen"}
        title={
          isFullscreen
            ? "Exit Full Screen mode (Esc)"
            : "Enter Full Screen mode (F11)"
        }
        className={cn(
          "h-8 gap-1.5 font-semibold shadow-xs transition-all",
          isFullscreen
            ? "border-[#991B1B] bg-[#991B1B] text-white hover:bg-[#7A1216] hover:text-white dark:border-[#B91C1C] dark:bg-[#B91C1C]"
            : "border-slate-200 bg-white text-slate-700 hover:border-red-200 hover:bg-red-50/70 hover:text-[#991B1B] dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-200 dark:hover:border-red-900/50 dark:hover:bg-[#252A30] dark:hover:text-red-400"
        )}
      >
        {isFullscreen ? (
          <>
            <Minimize2 size={14} />
            <span className="hidden xl:inline text-xs">Exit Full Screen</span>
          </>
        ) : (
          <>
            <Maximize2 size={14} />
            <span className="hidden xl:inline text-xs">Full Screen</span>
          </>
        )}
      </Button>
    </div>
  );
}
