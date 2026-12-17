"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type Theme = "dark" | "light";

export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>("dark");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const current = document.documentElement.dataset.theme === "light" ? "light" : "dark";
    setTheme(current);
    setMounted(true);
  }, []);

  function apply(next: Theme) {
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("pp-theme", next);
    } catch {}
  }

  return (
    <div
      role="group"
      aria-label="Color theme"
      className={cn(
        "inline-flex items-center rounded-full border border-line bg-sunk/70 p-0.5 text-[12px] font-medium backdrop-blur-xl",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => apply("dark")}
        aria-pressed={mounted && theme === "dark"}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 transition-all duration-200",
          mounted && theme === "dark"
            ? "bg-light text-white shadow-[0_4px_14px_-2px_var(--light-glow)]"
            : "text-text-2 hover:text-text",
        )}
      >
        <Moon className="size-3.5" />
        <span className="hidden sm:inline">Obsidian</span>
      </button>
      <button
        type="button"
        onClick={() => apply("light")}
        aria-pressed={mounted && theme === "light"}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 transition-all duration-200",
          mounted && theme === "light"
            ? "bg-light text-white shadow-[0_4px_14px_-2px_var(--light-glow)]"
            : "text-text-2 hover:text-text",
        )}
      >
        <Sun className="size-3.5" />
        <span className="hidden sm:inline">Sand</span>
      </button>
    </div>
  );
}
