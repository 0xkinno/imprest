"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

/** A QR code drawn as inline SVG, ink on paper. */
export function QR({ text, label, size = 184 }: { text: string; label: string; size?: number }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    QRCode.toString(text, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#121a2e", light: "#fffcf5" } })
      .then(setSvg)
      .catch(() => setSvg(""));
  }, [text]);
  return (
    <div
      role="img"
      aria-label={label}
      className="overflow-hidden rounded-[var(--radius-control)] border border-hairline bg-paper-raised p-2 [&_svg]:block [&_svg]:h-full [&_svg]:w-full"
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
