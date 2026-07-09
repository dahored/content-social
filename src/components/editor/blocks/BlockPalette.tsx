"use client";

import { useDraggable } from "@dnd-kit/core";
import { Tag, AlignLeft, MousePointerClick, Sparkles, List, Rows3 } from "lucide-react";
import type { SlideBlockType } from "@/types/slide-block";

const PALETTE_ITEMS: { type: SlideBlockType; label: string; icon: React.ElementType }[] = [
  { type: "title", label: "Título", icon: Tag },
  { type: "body", label: "Texto", icon: AlignLeft },
  { type: "cta", label: "CTA", icon: MousePointerClick },
  { type: "list", label: "Lista", icon: List },
  { type: "grid", label: "Filas", icon: Rows3 },
  { type: "decoration", label: "Decoración", icon: Sparkles },
];

function PaletteItem({
  type,
  label,
  icon: Icon,
  compact,
  disabled,
}: {
  type: SlideBlockType;
  label: string;
  icon: React.ElementType;
  compact?: boolean;
  disabled?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `palette-${type}`,
    data: { fromPalette: true, blockType: type },
    disabled,
  });

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 50 }
    : undefined;

  const title = disabled ? `${label} — ya agregado (máximo 1 por slide)` : label;

  if (compact) {
    return (
      <button
        ref={setNodeRef}
        style={style}
        {...(disabled ? {} : { ...listeners, ...attributes })}
        title={title}
        disabled={disabled}
        className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-border bg-surface transition-colors ${
          disabled
            ? "opacity-40 cursor-not-allowed"
            : "hover:border-accent hover:bg-accent/5 cursor-grab active:cursor-grabbing"
        } ${isDragging ? "opacity-40" : ""}`}
      >
        <Icon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
        <span className="text-[11px] font-medium text-foreground whitespace-nowrap">{label}</span>
      </button>
    );
  }

  return (
    <button
      ref={setNodeRef}
      style={style}
      {...(disabled ? {} : { ...listeners, ...attributes })}
      title={title}
      disabled={disabled}
      className={`flex flex-col items-center gap-1.5 p-3 rounded-lg border border-border bg-surface transition-colors ${
        disabled
          ? "opacity-40 cursor-not-allowed"
          : "hover:border-accent hover:bg-accent/5 cursor-grab active:cursor-grabbing"
      } ${isDragging ? "opacity-40" : ""}`}
    >
      <Icon className="h-4 w-4 text-muted-foreground" />
      <span className="text-[11px] font-medium text-foreground">{label}</span>
    </button>
  );
}

export function BlockPalette({ compact, disabledTypes }: { compact?: boolean; disabledTypes?: Set<SlideBlockType> }) {
  if (compact) {
    return (
      <div className="flex flex-wrap gap-1.5 p-2">
        {PALETTE_ITEMS.map((item) => (
          <PaletteItem key={item.type} {...item} compact disabled={disabledTypes?.has(item.type)} />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-2 p-3">
      {PALETTE_ITEMS.map((item) => (
        <PaletteItem key={item.type} {...item} disabled={disabledTypes?.has(item.type)} />
      ))}
    </div>
  );
}
