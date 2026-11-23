"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";
import { Toaster } from "sonner";
import { DARK_MODE_QUERY, parseTheme, THEME_STORAGE_KEY, type ThemePreference } from "@/lib/theme";

const THEME_CHANGE = "cospread-pos:theme-change";
const THEME_OPTIONS = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] satisfies { value: ThemePreference; label: string }[];

function subscribe(listener: () => void) {
  window.addEventListener(THEME_CHANGE, listener);
  return () => window.removeEventListener(THEME_CHANGE, listener);
}

function getPreference() {
  return parseTheme(document.documentElement.dataset.themePreference ?? null);
}

function getServerPreference(): ThemePreference {
  return "system";
}

function applyTheme(preference: ThemePreference) {
  const root = document.documentElement;
  const theme = preference === "system" ? (window.matchMedia(DARK_MODE_QUERY).matches ? "dark" : "light") : preference;
  root.dataset.themePreference = preference;
  root.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", getComputedStyle(root).getPropertyValue("--surface").trim());
  window.dispatchEvent(new Event(THEME_CHANGE));
}

function setTheme(preference: ThemePreference) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Keep the choice for this page when storage is unavailable.
  }
  applyTheme(preference);
}

export function ThemePicker() {
  const preference = useSyncExternalStore(subscribe, getPreference, getServerPreference);

  return (
    <div className="relative shrink-0">
      <select
        aria-label="Color theme"
        title="Color theme"
        value={preference}
        onChange={(event) => setTheme(parseTheme(event.target.value))}
        className="with-chevron theme-select block size-8 cursor-pointer truncate rounded-md border bg-surface text-xs text-transparent hover:bg-background focus:border-brand focus:bg-brand-soft focus-visible:-outline-offset-2"
      >
        {THEME_OPTIONS.map(({ value, label }) => (
          <option key={value} value={value}>{label}</option>
        ))}
      </select>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center text-subtle-foreground">
        <Sun className="size-4 [html[data-theme=dark]_&]:hidden" />
        <Moon className="hidden size-4 [html[data-theme=dark]_&]:block" />
      </div>
    </div>
  );
}

export function ThemeToaster() {
  const preference = useSyncExternalStore(subscribe, getPreference, getServerPreference);

  useEffect(() => {
    const system = window.matchMedia(DARK_MODE_QUERY);
    function onSystemChange() {
      if (getPreference() === "system") applyTheme("system");
    }
    function onStorage(event: StorageEvent) {
      if (event.storageArea === localStorage && (event.key === THEME_STORAGE_KEY || event.key === null)) {
        applyTheme(parseTheme(event.newValue));
      }
    }
    applyTheme(getPreference());
    system.addEventListener("change", onSystemChange);
    window.addEventListener("storage", onStorage);
    return () => {
      system.removeEventListener("change", onSystemChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return <Toaster theme={preference} position="top-center" richColors closeButton />;
}
