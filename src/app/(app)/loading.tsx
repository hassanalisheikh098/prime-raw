// Shown instantly on every navigation while the server renders the real page.
// Without this, a click waits on a blank screen until the full response is ready.
export default function Loading() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-8 w-44 rounded-lg bg-brand-ink/10" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-24 rounded-2xl bg-brand-line" />
        <div className="h-24 rounded-2xl bg-brand-line" />
      </div>
      <div className="h-4 w-32 rounded bg-brand-ink/10" />
      <div className="h-28 rounded-2xl bg-brand-line" />
      <div className="h-28 rounded-2xl bg-brand-line" />
    </div>
  );
}
