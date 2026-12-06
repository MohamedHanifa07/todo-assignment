"use client";

import * as React from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { useUIPreferences } from "@/components/ui-preferences-provider";
import { cn } from "@/lib/utils";

export function WorkspaceControls({ className }: { className?: string }) {
  const { lang, setLang } = useUIPreferences();

  return (
    <div
      className={cn("flex flex-wrap items-center gap-2", className)}
    >
      {/* Dark / Light Theme Toggle */}
      <ThemeToggle />

      {/* EN | AR Mode Toggle */}
      <div
        role="group"
        aria-label="Language mode"
        dir="ltr"
        className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold dark:border-slate-800 dark:bg-[#1E293B]"
      >
        <button
          type="button"
          onClick={() => setLang("en")}
          aria-pressed={lang === "en"}
          className={cn(
            "rounded-md px-2.5 py-1 text-[11px] leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]",
            lang === "en"
              ? "bg-[#6366F1] text-white shadow-sm"
              : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
          )}
        >
          EN
        </button>
        <button
          type="button"
          onClick={() => setLang("ar")}
          aria-pressed={lang === "ar"}
          className={cn(
            "rounded-md px-2.5 py-1 text-[11px] leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]",
            lang === "ar"
              ? "bg-[#6366F1] text-white shadow-sm"
              : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
          )}
        >
          AR
        </button>
      </div>
    </div>
  );
}
