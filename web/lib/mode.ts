"use client";

// Day and night. The choice lives on <html data-mode> and in localStorage;
// a tiny script in the layout sets it before first paint so nothing flashes.
// Components that draw (the 3D scene) subscribe to changes here.

import { useEffect, useState } from "react";

export type Mode = "day" | "night";
import { MODE_KEY as KEY } from "./mode-script";
const EVT = "imprest-mode";

export function readMode(): Mode {
  if (typeof document === "undefined") return "day";
  return document.documentElement.getAttribute("data-mode") === "night" ? "night" : "day";
}

export function setMode(m: Mode) {
  document.documentElement.setAttribute("data-mode", m);
  try {
    localStorage.setItem(KEY, m);
  } catch {
    /* private mode: the choice lasts for this page */
  }
  window.dispatchEvent(new CustomEvent(EVT, { detail: m }));
}

export function useMode(): [Mode, (m: Mode) => void] {
  const [mode, set] = useState<Mode>("day");
  useEffect(() => {
    set(readMode());
    const on = (e: Event) => set((e as CustomEvent<Mode>).detail);
    window.addEventListener(EVT, on);
    return () => window.removeEventListener(EVT, on);
  }, []);
  return [mode, setMode];
}
