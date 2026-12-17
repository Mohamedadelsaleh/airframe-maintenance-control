"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const t = (document.documentElement.dataset.theme as Theme) || "light";
    setTheme(t === "dark" ? "dark" : "light");
  }, []);

  const next: Theme = theme === "light" ? "dark" : "light";

  function flip() {
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("af-theme", next);
    } catch {}
  }

  return (
    <button
      type="button"
      className="theme"
      onClick={flip}
      aria-pressed={theme === "dark"}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
    >
      {theme === "light" ? (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19" />
        </svg>
      ) : (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z" />
        </svg>
      )}
      <span>{theme === "light" ? "Light" : "Dark"}</span>
    </button>
  );
}
