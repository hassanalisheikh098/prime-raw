// Text-based Prime Raw wordmark in the brand colours (orange PRIME / teal RAW).
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`select-none font-extrabold tracking-tight ${className}`}>
      <span className="text-brand-orange">PRIME</span>
      <span className="text-brand-teal"> RAW</span>
    </span>
  );
}
