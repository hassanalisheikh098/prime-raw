"use client";

import { useState } from "react";

// Renders the Prime Raw logo from /public/logo.png.
// Falls back to a styled text wordmark if the image isn't present yet,
// so the UI never shows a broken image.
export function Logo({ className = "" }: { className?: string }) {
  const [failed, setFailed] = useState(false);

  if (!failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/logo.png"
        alt="Prime Raw"
        onError={() => setFailed(true)}
        className={`w-auto object-contain ${className}`}
      />
    );
  }

  return (
    <span className={`inline-flex select-none items-center text-xl font-extrabold tracking-tight sm:text-2xl ${className}`}>
      <span className="text-brand-orange">PRIME</span>
      <span className="text-brand-teal">&nbsp;RAW</span>
    </span>
  );
}
