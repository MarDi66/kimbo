"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

const STORAGE_KEY = "kimbo-theme";
type KimboTheme = "emerald" | "kimbo";

function resolveTheme(): KimboTheme {
  if (typeof window === "undefined") {
    return "emerald";
  }

  const storedTheme = window.localStorage.getItem(STORAGE_KEY);
  if (storedTheme === "emerald" || storedTheme === "kimbo") {
    return storedTheme;
  }

  const htmlTheme = document.documentElement.getAttribute("data-theme");
  if (htmlTheme === "emerald" || htmlTheme === "kimbo") {
    return htmlTheme;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "kimbo"
    : "emerald";
}

function applyTheme(theme: KimboTheme) {
  document.documentElement.setAttribute("data-theme", theme);
  window.localStorage.setItem(STORAGE_KEY, theme);
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<KimboTheme>(() => resolveTheme());

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const isDark = theme === "kimbo";

  return (
    <label
      className="btn btn-ghost btn-circle swap swap-rotate"
      aria-label="Toggle theme"
      title="Toggle theme"
    >
      <input
        type="checkbox"
        checked={isDark}
        onChange={(event) => {
          const nextTheme = event.target.checked ? "kimbo" : "emerald";
          setTheme(nextTheme);
          applyTheme(nextTheme);
        }}
      />
      <Sun className="swap-off h-5 w-5" />
      <Moon className="swap-on h-5 w-5" />
    </label>
  );
}
