"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";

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
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={flip}
      aria-pressed={theme === "dark"}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      className="w-full justify-start gap-2"
    >
      {theme === "light" ? <Sun className="size-4" /> : <Moon className="size-4" />}
      <span>{theme === "light" ? "Light" : "Dark"}</span>
    </Button>
  );
}
