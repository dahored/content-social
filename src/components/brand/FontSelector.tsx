"use client";

import { useState, useEffect, useRef, useMemo, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Check, Search } from "lucide-react";

interface Font {
  name: string;
  category: string;
}

// Module-level cache — avoids duplicate <link> injections across re-renders
const loadedFonts = new Set<string>();

export function loadGoogleFont(family: string) {
  if (loadedFonts.has(family)) return;
  loadedFonts.add(family);
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:ital,wght@0,100;0,200;0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,100;1,200;1,300;1,400;1,500;1,600;1,700;1,800;1,900&display=swap`;
  document.head.appendChild(link);
}

interface FontSelectorProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export function FontSelector({ label, value, onChange }: FontSelectorProps) {
  const [fonts, setFonts] = useState<Font[]>([]);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [dropdownStyle, setDropdownStyle] = useState<CSSProperties>({});
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const filteredFonts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return fonts;
    return fonts.filter((font) => font.name.toLowerCase().includes(q));
  }, [fonts, search]);

  // Always load the currently selected font so the trigger preview renders
  useEffect(() => {
    if (value) loadGoogleFont(value);
  }, [value]);

  useEffect(() => {
    fetch("/api/fonts")
      .then((r) => r.json())
      .then((data) => setFonts(data.fonts || []))
      .catch(() => {});
  }, []);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      const dropdown = document.getElementById("font-dropdown-portal");
      if (
        triggerRef.current &&
        !triggerRef.current.closest("[data-font-selector]")?.contains(target) &&
        !dropdown?.contains(target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const handleToggle = () => {
    if (!open && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setDropdownStyle({
        position: "fixed",
        top: rect.bottom + 4,
        left: rect.left,
        width: rect.width,
        zIndex: 9999,
      });
    } else {
      setSearch("");
    }
    setOpen((v) => !v);
  };

  // Autofocus the search input when the dropdown opens
  useEffect(() => {
    if (open) searchRef.current?.focus();
  }, [open]);

  return (
    <div data-font-selector="">
      <label className="text-xs font-medium text-muted-foreground block mb-1.5">
        {label}
      </label>

      {/* Trigger button */}
      <button
        ref={triggerRef}
        onClick={handleToggle}
        className="w-full h-10 rounded-lg border border-border bg-surface px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring flex items-center justify-between cursor-pointer hover:border-muted-foreground/50 transition-colors"
      >
        <span style={{ fontFamily: `'${value}', sans-serif` }}>{value}</span>
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform shrink-0 ${open ? "rotate-180" : ""}`} />
      </button>

      {/* Always-visible preview of selected font */}
      <p
        className="mt-1.5 text-sm text-muted-foreground"
        style={{ fontFamily: `'${value}', sans-serif` }}
      >
        The quick brown fox jumps over the lazy dog
      </p>

      {/* Dropdown — portaled to body to escape dialog stacking context */}
      {open && createPortal(
        <div
          id="font-dropdown-portal"
          style={dropdownStyle}
          className="rounded-lg border border-border bg-surface shadow-xl flex flex-col"
        >
          <div className="relative shrink-0 border-b border-border">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
            <input
              ref={searchRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClick={(e) => e.stopPropagation()}
              placeholder="Buscar fuente…"
              className="w-full h-9 pl-9 pr-3 text-sm bg-transparent focus:outline-none placeholder:text-muted-foreground"
            />
          </div>

          <div className="max-h-64 overflow-y-auto">
            {fonts.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-muted-foreground">
                Loading fonts…
              </div>
            ) : filteredFonts.length === 0 ? (
              <div className="px-3 py-6 text-center text-xs text-muted-foreground">
                Sin resultados para &quot;{search}&quot;
              </div>
            ) : (
              filteredFonts.map((font) => (
                <FontOption
                  key={font.name}
                  font={font}
                  isSelected={font.name === value}
                  onClick={() => { onChange(font.name); setOpen(false); setSearch(""); }}
                />
              ))
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

function FontOption({
  font,
  isSelected,
  onClick,
}: {
  font: Font;
  isSelected: boolean;
  onClick: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);

  // Lazy-load Google Font only when this option scrolls into view
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          loadGoogleFont(font.name);
          observer.disconnect();
        }
      },
      { threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [font.name]);

  return (
    <button
      ref={ref}
      onClick={onClick}
      className={`w-full text-left px-3 py-2.5 hover:bg-muted transition-colors cursor-pointer border-b border-border/40 last:border-0 ${
        isSelected ? "bg-accent/5" : ""
      }`}
    >
      <div className="flex items-center justify-between mb-0.5">
        <span className="text-xs font-medium text-foreground">{font.name}</span>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-muted-foreground">{font.category}</span>
          {isSelected && <Check className="h-3 w-3 text-accent shrink-0" />}
        </div>
      </div>
      <span
        className="text-sm text-muted-foreground block leading-snug"
        style={{ fontFamily: `'${font.name}', sans-serif` }}
      >
        The quick brown fox jumps over the lazy dog
      </span>
    </button>
  );
}
