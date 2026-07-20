"use client";

// Re-mounts on every navigation, so each page gets a subtle enter animation.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="animate-page">{children}</div>;
}
