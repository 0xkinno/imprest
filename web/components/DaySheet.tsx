// The day sheet in SVG: one row per card or supplier, a bar for what they
// spent or received today. No charts library.

import { gnot } from "@/lib/format";

export type Row = { key: string; label: string; value: number; note?: string };

export function DaySheet({ rows, title, empty }: { rows: Row[]; title: string; empty: string }) {
  if (rows.length === 0) return <p className="text-sm text-ink-faint">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.value), 1);
  const rowH = 44;
  return (
    <svg viewBox={`0 0 600 ${rows.length * rowH}`} className="block w-full" role="img" aria-label={title}>
      <title>{title}</title>
      {rows.map((r, i) => {
        const y = i * rowH;
        const w = Math.max(4, (r.value / max) * 330);
        return (
          <g key={r.key} transform={`translate(0 ${y})`}>
            <text x="0" y="18" className="fill-ink" style={{ font: "500 15px var(--font-sans)" }}>
              {r.label.length > 26 ? r.label.slice(0, 25) + "…" : r.label}
            </text>
            {r.note && (
              <text x="0" y="35" className="fill-ink-faint" style={{ font: "11px var(--font-mono)" }}>
                {r.note}
              </text>
            )}
            <rect x="210" y="10" width="330" height="12" rx="6" className="fill-paper-deep" />
            <rect x="210" y="10" width={w} height="12" rx="6" className="fill-navy-500" />
            <text x="600" y="21" textAnchor="end" className="fill-ink" style={{ font: "13px var(--font-mono)" }}>
              {gnot(r.value)}
            </text>
            <line x1="0" x2="600" y1={rowH - 0.5} y2={rowH - 0.5} className="stroke-hairline" />
          </g>
        );
      })}
    </svg>
  );
}
