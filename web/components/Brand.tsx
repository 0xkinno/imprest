export function Brand() {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <defs>
          <linearGradient id="brand-tin" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#36578f" />
            <stop offset="1" stopColor="#1b2c4a" />
          </linearGradient>
        </defs>
        <rect x="1" y="1" width="30" height="30" rx="8" fill="url(#brand-tin)" />
        <rect x="1.5" y="1.5" width="29" height="29" rx="7.5" fill="none" stroke="#c99a36" strokeOpacity="0.55" />
        {/* a cash tin seen from the front: lid line, body, brass clasp */}
        <path d="M8 12 H24" stroke="#fbf5e6" strokeWidth="2" strokeLinecap="round" />
        <rect x="8" y="14" width="16" height="10" rx="2" fill="none" stroke="#fbf5e6" strokeWidth="2" />
        <rect x="14" y="16.5" width="4" height="3" rx="1" fill="#d9a94a" />
      </svg>
      <span className="font-display text-[1.5rem] leading-none tracking-[-0.02em] text-ink">
        Imprest<span className="text-brass">.</span>
      </span>
    </span>
  );
}
