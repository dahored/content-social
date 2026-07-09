"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { Image, Layers, LayoutGrid, ArrowLeft, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AspectRatioSelector } from "@/components/editor/AspectRatioSelector";
import type { AspectRatio, ContentKind } from "@/types/carousel";

interface TemplateGeneratorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type Step = "kind" | "form";

export function TemplateGeneratorDialog({ open, onOpenChange }: TemplateGeneratorDialogProps) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("kind");
  const [kind, setKind] = useState<ContentKind>("post");
  const [name, setName] = useState("");
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("4:5");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!open) { setStep("kind"); setName(""); setCreating(false); }
  }, [open]);

  const chooseKind = (k: ContentKind) => { setKind(k); setStep("form"); };

  const handleCreate = async () => {
    const trimmed = name.trim();
    if (!trimmed || creating) return;
    setCreating(true);
    // No accountId — template drafts are unscoped, which the gallery already
    // treats as "global" (visible to every account) once saved as a template.
    // Explicit theme: "default" — without it, computeSlideRendererProps() has no
    // branding intent to go on and falls back to detecting light/dark from the
    // blank slide's placeholder background color, which can never resolve to
    // "default" (only light or dark), so it'd land on whichever of those the
    // placeholder's brightness happens to match.
    const res = await fetch("/api/carousels", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: trimmed, aspectRatio, kind, brandingOverride: { theme: "default" } }),
    });
    if (res.ok) {
      const carousel = await res.json();
      onOpenChange(false);
      router.push(`/carousel/${carousel.id}?from=/templates/plantillas&mode=blocks`);
    } else {
      setCreating(false);
    }
  };

  const title = step === "kind" ? "Generar plantilla" : kind === "post" ? "Nueva plantilla de post" : "Nueva plantilla de carousel";

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay data-oc-overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
        <Dialog.Content data-oc-dialog className="fixed left-1/2 top-1/2 z-50 w-full max-w-lg rounded-xl bg-surface border border-border shadow-2xl overflow-hidden">
          <div className="flex items-center gap-3 px-6 py-5 border-b border-border">
            {step !== "kind" && (
              <button
                onClick={() => setStep("kind")}
                className="h-7 w-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <Dialog.Title className="text-base font-semibold flex-1">{title}</Dialog.Title>
            <Dialog.Close asChild>
              <button className="h-7 w-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </div>

          {step === "kind" && (
            <div className="p-6 grid grid-cols-3 gap-3">
              <button
                onClick={() => chooseKind("post")}
                className="flex flex-col items-center gap-3 p-5 rounded-xl border-2 border-border hover:border-accent hover:bg-accent/5 transition-colors cursor-pointer group"
              >
                <div className="h-12 w-12 rounded-xl bg-accent/10 flex items-center justify-center group-hover:bg-accent/20 transition-colors">
                  <Image className="h-6 w-6 text-accent" />
                </div>
                <div className="text-center">
                  <p className="font-semibold text-sm">Post</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Un slide</p>
                </div>
              </button>
              <button
                onClick={() => chooseKind("carousel")}
                className="flex flex-col items-center gap-3 p-5 rounded-xl border-2 border-border hover:border-accent hover:bg-accent/5 transition-colors cursor-pointer group"
              >
                <div className="h-12 w-12 rounded-xl bg-accent/10 flex items-center justify-center group-hover:bg-accent/20 transition-colors">
                  <Layers className="h-6 w-6 text-accent" />
                </div>
                <div className="text-center">
                  <p className="font-semibold text-sm">Carousel</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Varios slides</p>
                </div>
              </button>
              <button
                disabled
                title="Próximamente"
                className="flex flex-col items-center gap-3 p-5 rounded-xl border-2 border-dashed border-border opacity-50 cursor-not-allowed"
              >
                <div className="h-12 w-12 rounded-xl bg-muted flex items-center justify-center">
                  <LayoutGrid className="h-6 w-6 text-muted-foreground" />
                </div>
                <div className="text-center">
                  <p className="font-semibold text-sm">Desde plantillas</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Próximamente</p>
                </div>
              </button>
            </div>
          )}

          {step === "form" && (
            <div className="p-6 space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Nombre de la plantilla</label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={kind === "post" ? "Ej. Anuncio de producto" : "Ej. Carrusel educativo"}
                  autoFocus
                  onKeyDown={(e) => { if (e.key === "Enter") handleCreate(); }}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Relación de aspecto</label>
                <AspectRatioSelector value={aspectRatio} onChange={setAspectRatio} />
              </div>
              <p className="text-xs text-muted-foreground">
                Vas a armar el contenido con el editor de bloques (arrastrar y soltar), y al terminar la guardás como plantilla global — disponible para todas las cuentas.
              </p>
              <Button variant="accent" className="w-full mt-2" disabled={!name.trim() || creating} onClick={handleCreate}>
                {creating ? "Creando…" : "Crear y abrir editor de bloques"}
              </Button>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
