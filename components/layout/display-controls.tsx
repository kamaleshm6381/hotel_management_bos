"use client";

import { useEffect, useState, useCallback } from "react";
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

const ZOOM_STORAGE_KEY = "hotel_billing_zoom";
const DEFAULT_ZOOM = 100;
const MIN_ZOOM = 75;
const MAX_ZOOM = 150;
const ZOOM_STEP = 10;

export function DisplayControls() {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const [isClient, setIsClient] = useState(false);

  // Apply zoom to document root
  const applyZoom = useCallback((newZoom: number, showToast = false) => {
    const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, newZoom));
    setZoom(clamped);

    if (typeof window !== "undefined") {
      try {
        const factor = clamped / 100;
        document.documentElement.style.setProperty("--zoom-factor", String(factor));
        (document.documentElement.style as unknown as Record<string, string>).zoom = `${clamped}%`;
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

  // Initialize zoom and fullscreen listener on mount
  useEffect(() => {
    setIsClient(true);

    // Read stored zoom
    try {
      const stored = localStorage.getItem(ZOOM_STORAGE_KEY);
      if (stored) {
        const parsed = parseInt(stored, 10);
        if (!isNaN(parsed) && parsed >= MIN_ZOOM && parsed <= MAX_ZOOM) {
          applyZoom(parsed);
        }
      }
    } catch {
      // ignore
    }

    // Check initial fullscreen state
    if (typeof document !== "undefined") {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }

    const handleFullscreenChange = () => {
      const full = Boolean(
        document.fullscreenElement ||
        (document as unknown as Record<string, unknown>).webkitFullscreenElement ||
        (document as unknown as Record<string, unknown>).mozFullScreenElement ||
        (document as unknown as Record<string, unknown>).msFullscreenElement
      );
      setIsFullscreen(full);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    document.addEventListener("mozfullscreenchange", handleFullscreenChange);
    document.addEventListener("MSFullscreenChange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
      document.removeEventListener("mozfullscreenchange", handleFullscreenChange);
      document.removeEventListener("MSFullscreenChange", handleFullscreenChange);
    };
  }, [applyZoom]);

  // Toggle Full Screen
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
        toast.success("Full Screen Mode enabled (Cover Display)", {
          description: "Press Esc or the exit button to return.",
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

  const handleZoomIn = () => {
    applyZoom(zoom + ZOOM_STEP, true);
  };

  const handleZoomOut = () => {
    applyZoom(zoom - ZOOM_STEP, true);
  };

  const handleResetZoom = () => {
    applyZoom(DEFAULT_ZOOM, true);
  };

  if (!isClient) {
    return null;
  }

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      {/* Theme Selector: Light / Dark / System */}
      <ThemeToggle />

      {/* Zoom Controls Pill */}
      <div
        className="flex items-center rounded-lg border border-orange-200 bg-orange-50/60 p-0.5 shadow-xs transition-colors hover:border-orange-300 dark:border-zinc-800 dark:bg-zinc-900/80 dark:hover:border-zinc-700"
        title="Adjust application display size"
      >
        <button
          type="button"
          onClick={handleZoomOut}
          disabled={zoom <= MIN_ZOOM}
          aria-label="Zoom out"
          title={`Zoom out (-${ZOOM_STEP}%)`}
          className="flex size-7 items-center justify-center rounded-md text-gray-700 transition-colors hover:bg-white hover:text-black hover:shadow-xs disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
        >
          <ZoomOut size={14} />
        </button>

        <button
          type="button"
          onClick={handleResetZoom}
          aria-label="Reset zoom to 100%"
          title="Click to reset zoom to 100%"
          className="flex min-w-[42px] items-center justify-center px-1 text-xs font-bold text-black transition-colors hover:text-[#FF7A00] dark:text-zinc-100 dark:hover:text-orange-400"
        >
          {zoom}%
        </button>

        <button
          type="button"
          onClick={handleZoomIn}
          disabled={zoom >= MAX_ZOOM}
          aria-label="Zoom in"
          title={`Zoom in (+${ZOOM_STEP}%)`}
          className="flex size-7 items-center justify-center rounded-md text-gray-700 transition-colors hover:bg-white hover:text-black hover:shadow-xs disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
        >
          <ZoomIn size={14} />
        </button>

        {zoom !== DEFAULT_ZOOM && (
          <button
            type="button"
            onClick={handleResetZoom}
            aria-label="Reset zoom"
            title="Reset to 100%"
            className="flex size-6 items-center justify-center rounded-md text-orange-600 transition-colors hover:bg-white hover:text-[#FF7A00] dark:text-orange-400 dark:hover:bg-zinc-800"
          >
            <RotateCcw size={11} />
          </button>
        )}
      </div>

      {/* Full Screen Toggle Button */}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={toggleFullscreen}
        aria-label={isFullscreen ? "Exit Full Screen" : "Enter Full Screen"}
        title={
          isFullscreen
            ? "Exit Full Screen mode (Esc)"
            : "Enter Full Screen to cover the whole display (F11)"
        }
        className={`h-8 gap-1.5 border font-semibold shadow-xs transition-all ${
          isFullscreen
            ? "border-[#FF7A00] bg-[#FF7A00] text-white hover:bg-[#E66E00] hover:text-white"
            : "border-orange-200 bg-white text-black hover:border-orange-300 hover:bg-orange-50 hover:text-[#FF7A00] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-orange-400"
        }`}
      >
        {isFullscreen ? (
          <>
            <Minimize2 size={14} />
            <span className="hidden sm:inline text-xs">Exit Full Screen</span>
          </>
        ) : (
          <>
            <Maximize2 size={14} />
            <span className="hidden sm:inline text-xs">Full Screen</span>
          </>
        )}
      </Button>
    </div>
  );
}
