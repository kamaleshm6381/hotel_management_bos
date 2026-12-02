"use client";

import React from "react";

export function AppFooter() {
  return (
    <footer className="mt-auto shrink-0 border-t border-slate-200/80 bg-white/75 px-4 py-2.5 text-xs text-slate-500 dark:border-[#343A40] dark:bg-[#1A1D21] dark:text-slate-400 sm:px-6">
      <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            EveryKadai
          </span>
          <span className="text-slate-300 dark:text-slate-600">•</span>
          <span>Restaurant Billing &amp; ERP System</span>
        </div>

        <p className="text-center sm:text-right">
          Developed by{" "}
          <span className="font-semibold text-[#991B1B] dark:text-red-400">
            Code Blaza Technology
          </span>
        </p>
      </div>
    </footer>
  );
}
