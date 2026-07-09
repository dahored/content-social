"use client";

import { useState, useEffect } from "react";
import { Copy, Loader2, Check, AlertCircle, CopyX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/context";

interface CopyImageButtonProps {
  carouselId: string;
  slideIndex: number;
  disabled?: boolean;
}

async function fetchSlideBlob(carouselId: string, slideIndex: number): Promise<Blob> {
  const response = await fetch(`/api/carousels/${carouselId}/export?format=json`, { method: "POST" });
  if (!response.ok) throw new Error("Export failed");
  const { files } = await response.json() as { files: { name: string; data: string }[] };
  const file = files[slideIndex];
  if (!file) throw new Error("Slide not found");
  const bytes = Uint8Array.from(atob(file.data), (c) => c.charCodeAt(0));
  return new Blob([bytes], { type: "image/png" });
}

export function CopyImageButton({ carouselId, slideIndex, disabled }: CopyImageButtonProps) {
  const { t } = useI18n();
  const [copying, setCopying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // navigator.clipboard is only exposed in a secure context (https, or exactly
  // http://localhost/127.0.0.1) — it's `undefined` over plain http on a LAN IP or
  // custom hostname (e.g. testing from a phone via the dev machine's LAN address),
  // or inside an iframe without clipboard-write delegated. Checked once on mount so
  // the button shows as disabled instead of failing after the user clicks it.
  const [clipboardSupported, setClipboardSupported] = useState(true);
  useEffect(() => {
    setClipboardSupported(!!navigator.clipboard?.write);
  }, []);

  const handleCopy = () => {
    if (copying || !clipboardSupported) return;
    setCopying(true);
    setError(null);

    // navigator.clipboard.write() must be invoked synchronously inside the click handler —
    // browsers tie clipboard-write permission to the user gesture. Awaiting the fetch first
    // (the previous implementation) meant write() ran after the gesture window closed and
    // was silently rejected. Passing a Promise<Blob> lets the slow part resolve afterwards
    // while the write() call itself still happens in the gesture.
    const blobPromise = fetchSlideBlob(carouselId, slideIndex);

    navigator.clipboard
      .write([new ClipboardItem({ "image/png": blobPromise })])
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch((err) => {
        console.error("Copy image error:", err);
        setError(err instanceof Error ? err.message : "Copy failed");
        setTimeout(() => setError(null), 4000);
      })
      .finally(() => setCopying(false));
  };

  if (!clipboardSupported) {
    return (
      <Button
        disabled
        variant="ghost"
        size="sm"
        className="shrink-0 text-muted-foreground/40"
        aria-label={t("copyToClipboardUnavailable")}
        title={t("copyToClipboardUnavailable")}
      >
        <CopyX className="h-3.5 w-3.5" />
      </Button>
    );
  }

  return (
    <Button
      onClick={handleCopy}
      disabled={disabled || copying}
      variant="ghost"
      size="sm"
      className={`shrink-0 ${error ? "text-destructive" : "text-muted-foreground"}`}
      aria-label={t("copyToClipboard")}
      title={error ?? t("copyToClipboard")}
    >
      {copying ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : copied ? (
        <Check className="h-3.5 w-3.5 text-green-500" />
      ) : error ? (
        <AlertCircle className="h-3.5 w-3.5" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
    </Button>
  );
}
