"use client";

import { useState, useMemo } from "react";
import {
  DndContext,
  DragOverlay,
  closestCenter,
  useSensor,
  useSensors,
  PointerSensor,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import { BlockPalette } from "./BlockPalette";
import { BlockCanvas } from "./BlockCanvas";
import { SlideRenderer } from "@/components/editor/SlideRenderer";
import { blocksToSlideHtml, defaultBlockFor } from "@/lib/slide-blocks";
import type { AspectRatio } from "@/types/carousel";
import { SINGLE_INSTANCE_TYPES, type SlideBlock, type SlideBlockType } from "@/types/slide-block";

interface BlockSlideEditorProps {
  aspectRatio: AspectRatio;
  initialBlocks?: SlideBlock[];
  onChange?: (blocks: SlideBlock[], html: string) => void;
  /**
   * "standalone" (default): 3-column layout with its own live preview pane.
   * "embedded": palette collapses to a horizontal row, no preview pane — for use
   * inside the main carousel editor, where the existing CarouselPreview already
   * shows the live slide (fed by the same onChange callback).
   */
  variant?: "standalone" | "embedded";
}

export function BlockSlideEditor({ aspectRatio, initialBlocks, onChange, variant = "standalone" }: BlockSlideEditorProps) {
  const [blocks, setBlocks] = useState<SlideBlock[]>(initialBlocks ?? []);
  const [draggingType, setDraggingType] = useState<SlideBlockType | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const html = useMemo(() => blocksToSlideHtml(blocks, aspectRatio), [blocks, aspectRatio]);

  const existingTypes = useMemo(() => new Set(blocks.map((b) => b.type)), [blocks]);
  const disabledTypes = useMemo(
    () => new Set(SINGLE_INSTANCE_TYPES.filter((t) => existingTypes.has(t))),
    [existingTypes]
  );

  const updateBlocks = (next: SlideBlock[]) => {
    setBlocks(next);
    onChange?.(next, blocksToSlideHtml(next, aspectRatio));
  };

  const handleDragStart = (event: DragStartEvent) => {
    const data = event.active.data.current;
    if (data?.fromPalette) setDraggingType(data.blockType as SlideBlockType);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setDraggingType(null);
    const { active, over } = event;
    if (!over) return;

    const fromPalette = active.data.current?.fromPalette;

    if (fromPalette) {
      const type = active.data.current?.blockType as SlideBlockType;
      if (SINGLE_INSTANCE_TYPES.includes(type) && existingTypes.has(type)) return;
      const newBlock = defaultBlockFor(type);
      const overIndex = blocks.findIndex((b) => b.id === over.id);
      const insertAt = overIndex === -1 ? blocks.length : overIndex + 1;
      const next = [...blocks];
      next.splice(insertAt, 0, newBlock);
      updateBlocks(next);
      return;
    }

    if (active.id === over.id) return;
    const oldIndex = blocks.findIndex((b) => b.id === active.id);
    const newIndex = over.id === "canvas-dropzone" ? blocks.length - 1 : blocks.findIndex((b) => b.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    updateBlocks(arrayMove(blocks, oldIndex, newIndex));
  };

  const changeBlock = (block: SlideBlock) => {
    updateBlocks(blocks.map((b) => (b.id === block.id ? block : b)));
  };

  const deleteBlock = (id: string) => {
    updateBlocks(blocks.filter((b) => b.id !== id));
  };

  return (
    <DndContext
      id="block-slide-editor"
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      {variant === "embedded" ? (
        <div className="flex flex-col h-full min-h-0">
          <div className="shrink-0 border-b border-border">
            <div className="px-3 pt-2 pb-0.5">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">Elementos</p>
            </div>
            <BlockPalette compact disabledTypes={disabledTypes} />
          </div>
          <div className="flex-1 min-h-0 p-3">
            <BlockCanvas blocks={blocks} onChangeBlock={changeBlock} onDeleteBlock={deleteBlock} />
          </div>
        </div>
      ) : (
        <div className="flex h-full min-h-0">
          {/* Palette */}
          <div className="w-56 shrink-0 border-r border-border overflow-y-auto">
            <div className="px-3 pt-3 pb-1">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Elementos</p>
            </div>
            <BlockPalette disabledTypes={disabledTypes} />
          </div>

          {/* Block stack */}
          <div className="w-72 shrink-0 border-r border-border flex flex-col min-h-0 p-3">
            <BlockCanvas blocks={blocks} onChangeBlock={changeBlock} onDeleteBlock={deleteBlock} />
          </div>

          {/* Live preview */}
          <div className="flex-1 min-w-0 flex items-center justify-center bg-[#f0f0f0] p-6">
            <div className="relative w-full h-full max-w-md">
              <SlideRenderer html={html} aspectRatio={aspectRatio} style={{ width: "100%", height: "100%" }} />
            </div>
          </div>
        </div>
      )}

      <DragOverlay>
        {draggingType && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-accent bg-surface shadow-lg text-xs font-medium">
            {draggingType}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
