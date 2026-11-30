"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon, Laptop, Check, Palette } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function ThemeSettingsCard() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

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
      desc: "Clean bright interface with warm accents for daytime usage.",
      icon: Sun,
      previewBg: "bg-white border-gray-200 text-gray-900",
      accent: "text-amber-500",
    },
    {
      id: "dark",
      name: "Dark Mode",
      desc: "Deep dark interface for reduced eye strain and night counters.",
      icon: Moon,
      previewBg: "bg-zinc-900 border-zinc-700 text-white",
      accent: "text-indigo-400",
    },
    {
      id: "system",
      name: "System Default",
      desc: "Automatically adapts to your computer or tablet system appearance.",
      icon: Laptop,
      previewBg: "bg-gradient-to-r from-white to-zinc-900 border-gray-300 text-gray-800 dark:text-white",
      accent: "text-emerald-500",
    },
  ] as const;

  return (
    <Card className="border-[#FFEDD5] bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <CardHeader>
        <CardTitle className="text-base font-bold text-black flex items-center gap-2 dark:text-white">
          <Palette size={18} className="text-[#FF7A00]" />
          Theme & Visual Appearance
        </CardTitle>
        <p className="text-xs text-gray-500 dark:text-zinc-400">
          Customize the interface theme to Light, Dark, or System mode to suit your counter lighting.
        </p>
      </CardHeader>

      <CardContent>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {options.map((opt) => {
            const Icon = opt.icon;
            const isSelected = theme === opt.id;

            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelect(opt.id)}
                className={cn(
                  "relative flex flex-col items-start rounded-xl border p-4 text-left transition-all",
                  isSelected
                    ? "border-[#FF7A00] bg-orange-50/50 shadow-sm ring-2 ring-[#FF7A00]/20 dark:border-[#FF7A00] dark:bg-orange-950/20"
                    : "border-gray-200 bg-white hover:border-orange-300 hover:bg-orange-50/30 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
                )}
              >
                <div className="flex w-full items-center justify-between">
                  <div
                    className={cn(
                      "flex size-9 items-center justify-center rounded-lg border",
                      opt.previewBg
                    )}
                  >
                    <Icon size={18} className={opt.accent} />
                  </div>

                  {isSelected && (
                    <span className="flex size-5 items-center justify-center rounded-full bg-[#FF7A00] text-white">
                      <Check size={12} strokeWidth={3} />
                    </span>
                  )}
                </div>

                <div className="mt-3">
                  <p className="text-sm font-bold text-gray-900 dark:text-white">
                    {opt.name}
                  </p>
                  <p className="mt-1 text-xs text-gray-500 dark:text-zinc-400 leading-relaxed">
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

