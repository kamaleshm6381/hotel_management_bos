"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon, Laptop, Check, Palette } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

export function ThemeSettingsCard() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!mounted) {
    return null;
  }

  const handleSelect = (val: "light" | "dark" | "system") => {
    setTheme(val);
    const messages = {
      light: "Light theme enabled",
      dark: "Dark theme enabled",
      system: "System theme enabled (syncs with OS settings)",
    };
    toast.success(messages[val]);
  };

  const options = [
    {
      id: "light",
      name: "Light Mode",
      desc: "Crisp white cards and neutral slate surfaces for bright counter lighting.",
      icon: Sun,
      previewBg: "bg-white border-slate-200 text-amber-500",
    },
    {
      id: "dark",
      name: "Dark Mode",
      desc: "Deep slate workspace to reduce glare and eye fatigue during evening shifts.",
      icon: Moon,
      previewBg: "bg-[#141619] border-[#343A40] text-indigo-400",
    },
    {
      id: "system",
      name: "System Default",
      desc: "Automatically follows your operating system appearance preference.",
      icon: Laptop,
      previewBg:
        "bg-gradient-to-r from-white to-[#1E2226] border-slate-300 text-emerald-600 dark:border-[#343A40]",
    },
  ] as const;

  return (
    <Card className="stat-card-erp gap-0 overflow-hidden py-0">
      <CardHeader className="border-b border-slate-200/80 px-5 py-4 dark:border-[#343A40]">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-200/80 bg-red-50 text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
            <Palette size={17} />
          </div>
          <div className="min-w-0">
            <CardTitle className="text-base font-bold text-slate-900 dark:text-white">
              Theme &amp; Visual Appearance
            </CardTitle>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Choose Light, Dark, or System appearance to match your restaurant counter lighting.
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-5">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          {options.map((opt) => {
            const Icon = opt.icon;
            const isSelected = theme === opt.id;

            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleSelect(opt.id)}
                className={cn(
                  "relative flex h-full cursor-pointer flex-col items-start rounded-xl border p-4 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] focus-visible:ring-offset-1 motion-reduce:transition-none",
                  isSelected
                    ? "border-[#A11D20] bg-red-50/45 shadow-xs ring-2 ring-[#A11D20]/15 dark:border-red-500 dark:bg-red-950/25 dark:ring-red-500/20"
                    : "border-slate-200 bg-white hover:border-red-200 hover:bg-slate-50/80 dark:border-[#343A40] dark:bg-[#1E2226] dark:hover:border-slate-600 dark:hover:bg-[#252A30]"
                )}
              >
                <div className="flex w-full items-center justify-between">
                  <div
                    className={cn(
                      "flex size-9 items-center justify-center rounded-lg border shadow-2xs",
                      opt.previewBg
                    )}
                  >
                    <Icon size={18} />
                  </div>

                  {isSelected && (
                    <span className="flex size-5 items-center justify-center rounded-full bg-[#A11D20] text-white dark:bg-[#B91C1C]">
                      <Check size={12} strokeWidth={3} />
                    </span>
                  )}
                </div>

                <div className="mt-3">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {opt.name}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {opt.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
