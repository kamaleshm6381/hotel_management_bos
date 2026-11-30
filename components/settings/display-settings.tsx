"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Monitor,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const ZOOM_STORAGE_KEY = "hotel_billing_zoom";
const PRESET_ZOOMS = [80, 90, 100, 110, 125, 140, 150];

export function DisplaySettingsCard() {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [mounted, setMounted] = useState(false);

  const applyZoom = useCallback((newZoom: number, notify = true) => {
    const clamped = Math.min(150, Math.max(70, newZoom));
    setZoom(clamped);

    if (typeof window !== "undefined") {
      try {
        const factor = clamped / 100;
        document.documentElement.style.setProperty("--zoom-factor", String(factor));
        (document.documentElement.style as unknown as Record<string, string>).zoom = `${clamped}%`;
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
    setMounted(true);

    try {
      const stored = localStorage.getItem(ZOOM_STORAGE_KEY);
      if (stored) {
        const parsed = parseInt(stored, 10);
        if (!isNaN(parsed) && parsed >= 70 && parsed <= 150) {
          applyZoom(parsed, false);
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
  }, [applyZoom]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        } else if ((document.documentElement as unknown as { webkitRequestFullscreen?: () => Promise<void> }).webkitRequestFullscreen) {
          await (document.documentElement as unknown as { webkitRequestFullscreen: () => Promise<void> }).webkitRequestFullscreen();
        }
        toast.success("Full Screen Mode Activated", {
          description: "Covering entire display. Press Esc to exit.",
        });
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as unknown as { webkitExitFullscreen?: () => Promise<void> }).webkitExitFullscreen) {
          await (document as unknown as { webkitExitFullscreen: () => Promise<void> }).webkitExitFullscreen();
        }
        toast.info("Exited Full Screen");
      }
    } catch (err) {
      toast.error("Could not toggle Full Screen", {
        description: "Browser prevented full screen without explicit user gesture.",
      });
      console.error(err);
    }
  };

  if (!mounted) {
    return null;
  }

  return (
    <Card className="border-[#FFEDD5] bg-white shadow-sm">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base font-bold text-black flex items-center gap-2">
            <Monitor size={18} className="text-[#FF7A00]" />
            Display & Screen Scale Settings
          </CardTitle>

          <Badge
            variant="outline"
            className={
              isFullscreen
                ? "border-emerald-300 bg-emerald-50 text-emerald-800 font-semibold"
                : "border-gray-200 bg-gray-50 text-gray-700 font-medium"
            }
          >
            {isFullscreen ? "Full Screen Active" : "Normal Window"}
          </Badge>
        </div>
        <p className="text-xs text-gray-500">
          Maximize screen view for billing counters and scale the interface for any monitor size.
        </p>
      </CardHeader>

      <CardContent className="space-y-6 text-sm">
        {/* Full Screen Section */}
        <div className="flex flex-col gap-3 rounded-xl border border-orange-100 bg-orange-50/40 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-bold text-black flex items-center gap-1.5">
              Full Screen Mode
              <Sparkles size={14} className="text-[#FF7A00]" />
            </p>
            <p className="text-xs text-gray-600 mt-0.5">
              Hides the browser address bar and tabs to cover the whole monitor screen like a dedicated POS terminal.
            </p>
          </div>

          <Button
            type="button"
            onClick={toggleFullscreen}
            className={`font-semibold shadow-xs shrink-0 gap-2 ${
              isFullscreen
                ? "bg-gray-800 text-white hover:bg-gray-900"
                : "bg-[#FF7A00] text-white hover:bg-[#E66E00]"
            }`}
          >
            {isFullscreen ? (
              <>
                <Minimize2 size={16} />
                Exit Full Screen
              </>
            ) : (
              <>
                <Maximize2 size={16} />
                Enter Full Screen
              </>
            )}
          </Button>
        </div>

        {/* Zoom Size Controls Section */}
        <div className="space-y-3 rounded-xl border border-gray-100 p-4 bg-gray-50/50">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-bold text-black">Display Zoom Size</p>
              <p className="text-xs text-gray-600">
                Scale the text, menu buttons, and bill elements up or down for touchscreens or counter distances.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-lg font-extrabold text-black bg-white px-3 py-1 rounded-md border border-gray-200 shadow-xs">
                {zoom}%
              </span>

              {zoom !== 100 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => applyZoom(100)}
                  className="h-8 gap-1 border-orange-200 text-[#FF7A00] hover:bg-orange-50 text-xs font-semibold"
                >
                  <RotateCcw size={12} />
                  Reset to 100%
                </Button>
              )}
            </div>
          </div>

          {/* Stepper Buttons */}
          <div className="flex items-center gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => applyZoom(zoom - 10)}
              disabled={zoom <= 70}
              className="border-gray-200 bg-white font-semibold text-black hover:bg-gray-100 gap-1"
            >
              <ZoomOut size={15} />
              Zoom Out (-10%)
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => applyZoom(zoom + 10)}
              disabled={zoom >= 150}
              className="border-gray-200 bg-white font-semibold text-black hover:bg-gray-100 gap-1"
            >
              <ZoomIn size={15} />
              Zoom In (+10%)
            </Button>
          </div>

          {/* Preset Zoom Levels */}
          <div className="pt-2">
            <p className="text-xs font-semibold text-gray-700 mb-2">Preset Zoom Sizes:</p>
            <div className="flex flex-wrap gap-2">
              {PRESET_ZOOMS.map((preset) => {
                const isActive = zoom === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => applyZoom(preset)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                      isActive
                        ? "bg-[#FF7A00] text-white shadow-xs"
                        : "border border-gray-200 bg-white text-gray-800 hover:border-orange-300 hover:bg-orange-50/60"
                    }`}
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
