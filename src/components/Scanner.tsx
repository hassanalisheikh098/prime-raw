"use client";

import { useEffect, useRef, useState } from "react";
import { IconScan } from "@/components/icons";

// Camera barcode scanner using html5-qrcode. Calls onScan with the decoded value.
// A per-code cooldown prevents the same barcode firing many times per second
// while the camera stays pointed at it.
export function Scanner({
  onScan,
  cooldownMs = 2500,
  paused = false,
}: {
  onScan: (code: string) => void;
  cooldownMs?: number;
  // When true, the camera stays live but detections are ignored (e.g. while a
  // confirmation dialog is open). Prevents the same box firing repeatedly.
  paused?: boolean;
}) {
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manual, setManual] = useState("");
  const scannerRef = useRef<any>(null);
  const lastRef = useRef<{ code: string; at: number }>({ code: "", at: 0 });
  const pausedRef = useRef(paused);
  const regionId = "scanner-region";

  // Keep the ref in sync so the (once-created) decode callback sees the latest value.
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;

    (async () => {
      try {
        const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import("html5-qrcode");
        if (cancelled) return;
        const scanner = new Html5Qrcode(regionId, {
          formatsToSupport: [
            Html5QrcodeSupportedFormats.EAN_13,
            Html5QrcodeSupportedFormats.EAN_8,
            Html5QrcodeSupportedFormats.UPC_A,
            Html5QrcodeSupportedFormats.UPC_E,
            Html5QrcodeSupportedFormats.CODE_128,
            Html5QrcodeSupportedFormats.QR_CODE,
          ],
          verbose: false,
        });
        scannerRef.current = scanner;
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 250, height: 160 } },
          (decoded: string) => {
            if (pausedRef.current) return; // a confirmation is open — ignore
            const now = Date.now();
            const last = lastRef.current;
            if (decoded === last.code && now - last.at < cooldownMs) return;
            lastRef.current = { code: decoded, at: now };
            onScan(decoded.trim());
          },
          () => {}
        );
      } catch (e: any) {
        setError(e?.message ?? "Unable to start the camera.");
        setActive(false);
      }
    })();

    return () => {
      cancelled = true;
      const s = scannerRef.current;
      if (s) {
        s.stop().then(() => s.clear()).catch(() => {});
        scannerRef.current = null;
      }
    };
  }, [active, cooldownMs, onScan]);

  function submitManual(e: React.FormEvent) {
    e.preventDefault();
    const code = manual.trim();
    if (code) {
      onScan(code);
      setManual("");
    }
  }

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-2xl bg-brand-ink">
        <div id={regionId} className="mx-auto w-full [&_video]:!w-full [&_video]:!object-cover" />
        {!active && (
          <button
            onClick={() => {
              setError(null);
              setActive(true);
            }}
            className="flex aspect-[3/2] w-full flex-col items-center justify-center gap-2 text-white/80"
          >
            <IconScan className="h-10 w-10" />
            <span className="font-bold">Tap to start camera</span>
          </button>
        )}
      </div>

      {active && (
        <button onClick={() => setActive(false)} className="btn-ghost w-full">
          Stop camera
        </button>
      )}

      {error && (
        <p className="rounded-xl bg-brand-orange/10 px-3 py-2 text-sm font-semibold text-brand-orange-dark">
          {error}
        </p>
      )}

      {/* Manual entry fallback — always available */}
      <form onSubmit={submitManual} className="flex gap-2">
        <input
          className="field"
          inputMode="numeric"
          placeholder="Enter barcode manually"
          value={manual}
          onChange={(e) => setManual(e.target.value)}
        />
        <button type="submit" className="btn-primary shrink-0">
          Enter
        </button>
      </form>
    </div>
  );
}
