"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Trash2, Plus, X, AlignLeft, AlignCenter, AlignRight } from "lucide-react";
import type { LeafBlock, SlideBlock, TextAlign } from "@/types/slide-block";
import { DEFAULT_FONT_SIZE, wordsOf } from "@/lib/slide-blocks";

const BLOCK_LABELS: Record<SlideBlock["type"], string> = {
  title: "Título",
  body: "Texto",
  cta: "CTA",
  decoration: "Decoración",
  list: "Lista",
  grid: "Filas",
};

const inputBase =
  "rounded-md border border-border bg-background px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-ring";
const inputCls = `w-full ${inputBase}`;
// For inputs sharing a flex row with a sibling (delete button, label field) — w-full
// fights the sibling for space since it ignores the flex item's shrunk basis. flex-1
// min-w-0 lets it take exactly the remaining row width instead of overflowing it.
const inputFlexCls = `flex-1 min-w-0 ${inputBase}`;

/** Font-size slider — only for block types that carry a `fontSize` (title/body). */
function FontSizeControl({ block, onChange }: { block: LeafBlock; onChange: (b: SlideBlock) => void }) {
  const size = block.fontSize ?? DEFAULT_FONT_SIZE[block.type] ?? 32;
  return (
    <div className="flex items-center gap-2 mt-1.5">
      <input
        type="range"
        min={16}
        max={140}
        step={2}
        value={size}
        onChange={(e) => onChange({ ...block, fontSize: Number(e.target.value) })}
        className="flex-1 accent-accent cursor-pointer"
      />
      <span className="text-[10px] text-muted-foreground w-9 text-right shrink-0">{size}px</span>
    </div>
  );
}

const ALIGN_OPTIONS: { value: TextAlign; icon: React.ElementType }[] = [
  { value: "left", icon: AlignLeft },
  { value: "center", icon: AlignCenter },
  { value: "right", icon: AlignRight },
];

/** Text-align toggle — only for block types that carry a `textAlign` (title/body). */
function TextAlignControl({ block, onChange }: { block: LeafBlock; onChange: (b: SlideBlock) => void }) {
  const align = block.textAlign ?? "left";
  return (
    <div className="flex items-center gap-0.5 mt-1.5 p-0.5 bg-muted rounded-md w-fit">
      {ALIGN_OPTIONS.map(({ value, icon: Icon }) => (
        <button
          key={value}
          onClick={() => onChange({ ...block, textAlign: value })}
          className={`h-6 w-6 rounded flex items-center justify-center transition-colors cursor-pointer ${
            align === value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Icon className="h-3 w-3" />
        </button>
      ))}
    </div>
  );
}

/**
 * Word pills below the body textarea — click to toggle slide-accent on that word.
 * Contiguous selected words render as one merged pill group visually via touching
 * borders; the underlying HTML (slide-blocks.ts renderBodyInner) merges them into
 * one <span class="slide-accent">, one per non-contiguous group.
 */
function AccentWordPicker({ block, onChange }: { block: LeafBlock; onChange: (b: SlideBlock) => void }) {
  const words = wordsOf(block.text);
  if (!words.length) return null;
  const selected = new Set(block.accentWords ?? []);

  const toggle = (i: number) => {
    const next = new Set(selected);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    onChange({ ...block, accentWords: Array.from(next).sort((a, b) => a - b) });
  };

  return (
    <div className="flex flex-wrap gap-1 mt-1.5">
      {words.map((w, i) => (
        <button
          key={i}
          onClick={() => toggle(i)}
          className={`px-2 py-0.5 rounded-full text-[11px] border transition-colors cursor-pointer ${
            selected.has(i)
              ? "bg-accent text-accent-foreground border-accent"
              : "bg-muted text-muted-foreground border-transparent hover:border-border"
          }`}
        >
          {w}
        </button>
      ))}
    </div>
  );
}

function BlockFields({ block, onChange }: { block: SlideBlock; onChange: (b: SlideBlock) => void }) {
  switch (block.type) {
    case "title":
      return (
        <>
          <input
            className={inputCls}
            value={block.text}
            onChange={(e) => onChange({ ...block, text: e.target.value })}
            placeholder={BLOCK_LABELS[block.type]}
          />
          <FontSizeControl block={block} onChange={onChange} />
          <TextAlignControl block={block} onChange={onChange} />
        </>
      );
    case "cta":
      return (
        <input
          className={inputCls}
          value={block.text}
          onChange={(e) => onChange({ ...block, text: e.target.value })}
          placeholder={BLOCK_LABELS[block.type]}
        />
      );
    case "body":
      return (
        <>
          <textarea
            className={`${inputCls} resize-none`}
            rows={2}
            value={block.text}
            onChange={(e) => {
              const text = e.target.value;
              const wordCount = wordsOf(text).length;
              const accentWords = block.accentWords?.filter((i) => i < wordCount);
              onChange({ ...block, text, accentWords });
            }}
            placeholder={BLOCK_LABELS[block.type]}
          />
          <AccentWordPicker block={block} onChange={onChange} />
          <FontSizeControl block={block} onChange={onChange} />
          <TextAlignControl block={block} onChange={onChange} />
        </>
      );
    case "decoration":
      return <p className="text-[11px] text-muted-foreground italic">Elemento decorativo — sin texto</p>;
    case "list":
      return (
        <div className="space-y-1.5">
          {block.items.map((item, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <input
                className={inputFlexCls}
                value={item}
                onChange={(e) => {
                  const items = [...block.items];
                  items[i] = e.target.value;
                  onChange({ ...block, items });
                }}
                placeholder={`Ítem ${i + 1}`}
              />
              <button
                onClick={() => onChange({ ...block, items: block.items.filter((_, idx) => idx !== i) })}
                className="shrink-0 h-6 w-6 rounded flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-muted cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
          <button
            onClick={() => onChange({ ...block, items: [...block.items, ""] })}
            className="flex items-center gap-1 text-[11px] text-accent hover:underline cursor-pointer"
          >
            <Plus className="h-3 w-3" /> Agregar ítem
          </button>
        </div>
      );
    case "grid":
      return (
        <div className="space-y-2">
          {block.rows.map((row, i) => (
            <div key={i} className="flex items-start gap-1.5">
              <input
                className={`${inputBase} w-14 shrink-0`}
                value={row.label}
                onChange={(e) => {
                  const rows = [...block.rows];
                  rows[i] = { ...rows[i], label: e.target.value };
                  onChange({ ...block, rows });
                }}
                placeholder="01"
              />
              <input
                className={inputFlexCls}
                value={row.text}
                onChange={(e) => {
                  const rows = [...block.rows];
                  rows[i] = { ...rows[i], text: e.target.value };
                  onChange({ ...block, rows });
                }}
                placeholder={`Fila ${i + 1}`}
              />
              <button
                onClick={() => onChange({ ...block, rows: block.rows.filter((_, idx) => idx !== i) })}
                className="shrink-0 h-6 w-6 rounded flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-muted cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
          <button
            onClick={() => onChange({ ...block, rows: [...block.rows, { label: "", text: "" }] })}
            className="flex items-center gap-1 text-[11px] text-accent hover:underline cursor-pointer"
          >
            <Plus className="h-3 w-3" /> Agregar fila
          </button>
        </div>
      );
  }
}

function SortableBlockCard({
  block,
  onChange,
  onDelete,
}: {
  block: SlideBlock;
  onChange: (b: SlideBlock) => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="rounded-lg border border-border bg-surface p-2.5">
      <div className="flex items-center gap-2 mb-2">
        <button {...attributes} {...listeners} className="shrink-0 text-muted-foreground/50 hover:text-muted-foreground cursor-grab active:cursor-grabbing">
          <GripVertical className="h-3.5 w-3.5" />
        </button>
        <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground flex-1">
          {BLOCK_LABELS[block.type]}
        </span>
        <button
          onClick={onDelete}
          className="shrink-0 h-6 w-6 rounded flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-muted cursor-pointer"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
      <BlockFields block={block} onChange={onChange} />
    </div>
  );
}

interface BlockCanvasProps {
  blocks: SlideBlock[];
  onChangeBlock: (block: SlideBlock) => void;
  onDeleteBlock: (id: string) => void;
}

export function BlockCanvas({ blocks, onChangeBlock, onDeleteBlock }: BlockCanvasProps) {
  const { setNodeRef, isOver } = useDroppable({ id: "canvas-dropzone" });

  return (
    <div
      ref={setNodeRef}
      className={`flex-1 min-h-40 rounded-lg border-2 border-dashed p-3 space-y-2 overflow-y-auto transition-colors ${
        isOver ? "border-accent bg-accent/5" : "border-border"
      }`}
    >
      {blocks.length === 0 ? (
        <div className="h-full flex items-center justify-center text-center py-8">
          <p className="text-xs text-muted-foreground">Arrastrá bloques de la paleta acá</p>
        </div>
      ) : (
        <>
          <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
            {blocks.map((block) => (
              <SortableBlockCard
                key={block.id}
                block={block}
                onChange={onChangeBlock}
                onDelete={() => onDeleteBlock(block.id)}
              />
            ))}
          </SortableContext>
          <div className="flex items-center justify-center py-3 text-center">
            <p className="text-[11px] text-muted-foreground">Arrastrá acá para agregar al final</p>
          </div>
        </>
      )}
    </div>
  );
}
