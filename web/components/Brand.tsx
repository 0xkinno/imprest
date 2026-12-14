export function Brand() {
  return (
    <span className="flex items-center gap-2">
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
        <rect x="1" y="1" width="30" height="30" rx="8" className="fill-navy-600" />
        {/* a cash tin seen from the front: lid line, body, brass clasp */}
        <path d="M8 12 H24" stroke="#f6f5f1" strokeWidth="2" strokeLinecap="round" />
        <rect x="8" y="14" width="16" height="10" rx="2" fill="none" stroke="#f6f5f1" strokeWidth="2" />
        <rect x="14" y="16.5" width="4" height="3" rx="1" className="fill-brass" />
      </svg>
      <span className="font-display text-[1.45rem] leading-none text-ink">Imprest</span>
    </span>
  );
}
