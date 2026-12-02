"use client";

import { useEffect, useState, useCallback, useSyncExternalStore } from "react";
import {
  Monitor,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const ZOOM_STORAGE_KEY = "hotel_billing_zoom";
const PRESET_ZOOMS = [80, 90, 100, 110, 125, 140, 150];
const emptySubscribe = () => () => {};

export function DisplaySettingsCard() {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoom, setZoom] = useState(100);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const applyZoom = useCallback((newZoom: number, notify = true) => {
    const clamped = Math.min(150, Math.max(70, newZoom));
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
        console.error("Zoom error:", err);
      }
    }

    if (notify) {
      toast.info(`Display zoom updated to ${clamped}%`);
    }
  }, []);

  useEffect(() => {
    if (!mounted) return;

    try {
      const stored = localStorage.getItem(ZOOM_STORAGE_KEY);
      if (stored) {
        const parsed = parseInt(stored, 10);
        if (!isNaN(parsed) && parsed >= 70 && parsed <= 150) {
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
      // ignore
    }

    const checkFull = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    checkFull();
    document.addEventListener("fullscreenchange", checkFull);
    document.addEventListener("webkitfullscreenchange", checkFull);

    return () => {
      document.removeEventListener("fullscreenchange", checkFull);
      document.removeEventListener("webkitfullscreenchange", checkFull);
    };
  }, [mounted]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        } else if (
          (
            document.documentElement as unknown as {
              webkitRequestFullscreen?: () => Promise<void>;
            }
          ).webkitRequestFullscreen
        ) {
          await (
            document.documentElement as unknown as {
              webkitRequestFullscreen: () => Promise<void>;
            }
          ).webkitRequestFullscreen();
        }
        toast.success("Full Screen Mode Activated", {
          description: "Covering entire display. Press Esc to exit.",
        });
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (
          (
            document as unknown as {
              webkitExitFullscreen?: () => Promise<void>;
            }
          ).webkitExitFullscreen
        ) {
          await (
            document as unknown as {
              webkitExitFullscreen: () => Promise<void>;
            }
          ).webkitExitFullscreen();
        }
        toast.info("Exited Full Screen");
      }
    } catch (err) {
      toast.error("Could not toggle Full Screen", {
        description:
          "Browser prevented full screen without explicit user gesture.",
      });
      console.error(err);
    }
  };

  if (!mounted) {
    return null;
  }

  return (
    <Card className="stat-card-erp gap-0 overflow-hidden py-0">
      <CardHeader className="border-b border-slate-200/80 px-5 py-4 dark:border-[#343A40]">
        <div className="flex flex-wrap items-start justify-between gap-2.5">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-200/80 bg-red-50 text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
              <Monitor size={17} />
            </div>
            <div className="min-w-0">
              <CardTitle className="text-base font-bold text-slate-900 dark:text-white">
                Display &amp; Screen Scale Settings
              </CardTitle>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Maximize POS terminal space and fine-tune UI zoom for your counter monitor.
              </p>
            </div>
          </div>

          <Badge variant={isFullscreen ? "success" : "secondary"}>
            {isFullscreen ? "Full Screen Active" : "Normal Window"}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 p-5 text-sm">
        {/* Full Screen Toggle Row */}
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200/90 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#343A40] dark:bg-[#141619]">
          <div className="min-w-0">
            <p className="font-bold text-slate-900 dark:text-white">
              Full Screen Mode
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Expand EveryKadai across the full monitor for focused restaurant billing.
            </p>
          </div>

          <Button
            type="button"
            onClick={toggleFullscreen}
            variant={isFullscreen ? "secondary" : "default"}
            className={cn(
              "h-9 shrink-0 gap-2 px-3.5 text-xs font-semibold focus-visible:ring-[#A11D20]",
              !isFullscreen &&
                "bg-[#A11D20] text-white hover:bg-[#7A1216] dark:bg-[#B91C1C] dark:hover:bg-[#DC2626]"
            )}
          >
            {isFullscreen ? (
              <>
                <Minimize2 size={15} />
                <span>Exit Full Screen</span>
              </>
            ) : (
              <>
                <Maximize2 size={15} />
                <span>Enter Full Screen</span>
              </>
            )}
          </Button>
        </div>

        {/* Display Zoom Controls Section */}
        <div className="space-y-3.5 rounded-xl border border-slate-200/90 bg-slate-50/70 p-4 dark:border-[#343A40] dark:bg-[#141619]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-bold text-slate-900 dark:text-white">
                Display Zoom Size
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Scale POS food cards, navigation, and billing tables immediately.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span
                aria-label={`Current zoom ${zoom}%`}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-sm font-extrabold text-slate-900 financial-value shadow-2xs dark:border-[#343A40] dark:bg-[#1E2226] dark:text-white"
              >
                {zoom}%
              </span>

              {zoom !== 100 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => applyZoom(100)}
                  className="h-8 gap-1 border-red-200 text-xs font-semibold text-[#A11D20] hover:bg-red-50 focus-visible:ring-[#A11D20] dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/40"
                >
                  <RotateCcw size={12} />
                  <span>Reset 100%</span>
                </Button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Stepper Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => applyZoom(zoom - 10)}
                disabled={zoom <= 70}
                className="h-8 gap-1.5 px-3 text-xs font-semibold focus-visible:ring-[#A11D20]"
              >
                <ZoomOut size={14} />
                <span>Zoom Out (-10%)</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => applyZoom(zoom + 10)}
                disabled={zoom >= 150}
                className="h-8 gap-1.5 px-3 text-xs font-semibold focus-visible:ring-[#A11D20]"
              >
                <ZoomIn size={14} />
                <span>Zoom In (+10%)</span>
              </Button>
            </div>
          </div>

          {/* Preset Zoom Levels */}
          <div>
            <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Preset Zoom Sizes
            </p>
            <div className="flex flex-wrap gap-2">
              {PRESET_ZOOMS.map((preset) => {
                const isActive = zoom === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => applyZoom(preset)}
                    className={cn(
                      "cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-bold financial-value transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] motion-reduce:transition-none",
                      isActive
                        ? "border-[#A11D20] bg-[#A11D20] text-white shadow-xs dark:border-[#B91C1C] dark:bg-[#B91C1C]"
                        : "border-slate-200 bg-white text-slate-700 hover:border-red-200 hover:bg-red-50/70 hover:text-[#A11D20] dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-200 dark:hover:border-red-900/50 dark:hover:text-red-400"
                    )}
                  >
                    {preset}% {preset === 100 ? "(Default)" : ""}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
