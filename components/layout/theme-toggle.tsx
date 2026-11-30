"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon, Laptop } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div
        className={cn(
          "flex h-8 w-[92px] items-center rounded-lg border border-orange-200 bg-orange-50/60 p-0.5",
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
        "flex items-center rounded-lg border border-orange-200 bg-orange-50/60 p-0.5 shadow-xs transition-colors dark:border-zinc-800 dark:bg-zinc-900/80",
        className
      )}
      role="group"
      aria-label="Theme selection"
    >
      {/* Light Button */}
      <button
        type="button"
        onClick={() => handleSetTheme("light")}
        className={cn(
          "flex size-7 items-center justify-center rounded-md transition-all",
          theme === "light"
            ? "bg-white text-[#FF7A00] shadow-xs font-bold dark:bg-zinc-800 dark:text-[#FF7A00]"
            : "text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-white"
        )}
        title="Light Mode"
        aria-label="Light mode"
      >
        <Sun size={14} />
      </button>

      {/* Dark Button */}
      <button
        type="button"
        onClick={() => handleSetTheme("dark")}
        className={cn(
          "flex size-7 items-center justify-center rounded-md transition-all",
          theme === "dark"
            ? "bg-white text-[#FF7A00] shadow-xs font-bold dark:bg-zinc-800 dark:text-[#FF7A00]"
            : "text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-white"
        )}
        title="Dark Mode"
        aria-label="Dark mode"
      >
        <Moon size={14} />
      </button>

      {/* System Button */}
      <button
        type="button"
        onClick={() => handleSetTheme("system")}
        className={cn(
          "flex size-7 items-center justify-center rounded-md transition-all",
          theme === "system"
            ? "bg-white text-[#FF7A00] shadow-xs font-bold dark:bg-zinc-800 dark:text-[#FF7A00]"
            : "text-gray-500 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-white"
        )}
        title="System Preference"
        aria-label="System preference"
      >
        <Laptop size={14} />
      </button>
    </div>
  );
}

