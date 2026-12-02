"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon, Laptop } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!mounted) {
    return (
      <div
        className={cn(
          "flex h-8 w-[92px] items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-[#343A40] dark:bg-[#141619]",
          className
        )}
      />
    );
  }

  const handleSetTheme = (newTheme: "light" | "dark" | "system") => {
    setTheme(newTheme);
    const labels = {
      light: "Light theme activated",
      dark: "Dark theme activated",
      system: "System theme activated (matching your device)",
    };
    toast.info(labels[newTheme]);
  };

  return (
    <div
      className={cn(
        "flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 shadow-xs transition-colors dark:border-[#343A40] dark:bg-[#141619]",
        className
      )}
      role="group"
      aria-label="Theme selection"
    >
      <button
        type="button"
        onClick={() => handleSetTheme("light")}
        className={cn(
          "flex size-7 cursor-pointer items-center justify-center rounded-md transition-all",
          theme === "light"
            ? "bg-white text-[#991B1B] shadow-xs font-semibold dark:bg-[#252A30] dark:text-red-400"
            : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        )}
        title="Light Mode"
        aria-label="Light mode"
      >
        <Sun size={14} />
      </button>

      <button
        type="button"
        onClick={() => handleSetTheme("dark")}
        className={cn(
          "flex size-7 cursor-pointer items-center justify-center rounded-md transition-all",
          theme === "dark"
            ? "bg-white text-[#991B1B] shadow-xs font-semibold dark:bg-[#252A30] dark:text-red-400"
            : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        )}
        title="Dark Mode"
        aria-label="Dark mode"
      >
        <Moon size={14} />
      </button>

      <button
        type="button"
        onClick={() => handleSetTheme("system")}
        className={cn(
          "flex size-7 cursor-pointer items-center justify-center rounded-md transition-all",
          theme === "system"
            ? "bg-white text-[#991B1B] shadow-xs font-semibold dark:bg-[#252A30] dark:text-red-400"
            : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        )}
        title="System Preference"
        aria-label="System preference"
      >
        <Laptop size={14} />
      </button>
    </div>
  );
}
