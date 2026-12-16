"use client";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [theme, setTheme] = useState<"day" | "night">("day");
  useEffect(() => {
    const t = (document.documentElement.dataset.theme as "day" | "night") || "day";
    setTheme(t);
  }, []);
  function flip() {
    const next = theme === "day" ? "night" : "day";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("af-theme", next); } catch {}
  }
  return (
    <button className="ghost num" onClick={flip} aria-label="Switch theme">
      {theme === "day" ? "DAY" : "NIGHT"}
    </button>
  );
}
