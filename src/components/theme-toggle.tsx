"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useUIPreferences } from "@/components/ui-preferences-provider";
import { COPY } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const { lang } = useUIPreferences();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted ? resolvedTheme === "dark" : true;
  const label = isDark
    ? lang === "ar"
      ? COPY.darkLabel.ar
      : COPY.darkLabel.en
    : lang === "ar"
      ? COPY.lightLabel.ar
      : COPY.lightLabel.en;

  return (
    <button
      type="button"
      aria-label="Toggle dark and light theme"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1] dark:border-slate-800 dark:bg-[#1E293B] dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white",
        className
      )}
    >
      {isDark ? (
        <Moon className="h-3.5 w-3.5 text-[#6366F1] dark:text-indigo-400" />
      ) : (
        <Sun className="h-3.5 w-3.5 text-[#3B82F6]" />
      )}
      <span>{label}</span>
    </button>
  );
}
