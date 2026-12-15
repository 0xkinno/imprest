"use client";

// Day and night: the market at noon, or before dawn with the lamps lit.

import { useMode } from "@/lib/mode";

export function ModeToggle() {
  const [mode, setMode] = useMode();
  const night = mode === "night";
  return (
    <button
      type="button"
      onClick={() => setMode(night ? "day" : "night")}
      aria-label={night ? "Switch to day" : "Switch to night"}
      title={night ? "Day" : "Night"}
      className="group relative inline-grid size-10 place-items-center overflow-hidden rounded-[var(--radius-control)] border border-hairline bg-paper text-ink transition-colors duration-300 hover:border-ink"
    >
      <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden focusable="false">
        {/* sun: a coin with rays */}
        <g className={`origin-center transition-[transform,opacity] duration-500 ${night ? "rotate-90 scale-50 opacity-0" : "opacity-100"}`}>
          <circle cx="12" cy="12" r="4.2" fill="var(--color-brass)" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <path key={a} d="M12 2.6v2.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" transform={`rotate(${a} 12 12)`} />
          ))}
        </g>
        {/* moon */}
        <path
          d="M19.5 14.6A7.6 7.6 0 0 1 9.4 4.5a7.6 7.6 0 1 0 10.1 10.1Z"
          fill="var(--color-brass)"
          className={`origin-center transition-[transform,opacity] duration-500 ${night ? "opacity-100" : "-rotate-90 scale-50 opacity-0"}`}
        />
      </svg>
    </button>
  );
}
