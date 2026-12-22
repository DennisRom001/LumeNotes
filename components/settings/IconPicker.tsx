"use client";

import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { useClickOutside } from "@/lib/hooks";
import { ICON_NAMES, ICONS } from "@/lib/icons";
import { cx } from "@/lib/utils";

export default function IconPicker({
  anchor, value, onSelect, onClose,
}: { anchor: DOMRect; value: string; onSelect: (name: string) => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const names = ICON_NAMES.filter((n) => n.toLowerCase().includes(query.toLowerCase()));

  useClickOutside(ref, onClose);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", esc, true);
    return () => window.removeEventListener("keydown", esc, true);
  }, [onClose]);

  const W = 304;
  const H = 300;
  const left = Math.max(12, Math.min(anchor.right - W, window.innerWidth - W - 12));
  const top = anchor.bottom + 8 + H > window.innerHeight ? anchor.top - H - 8 : anchor.bottom + 8;

  return (
    <div
      ref={ref}
      className="anim-pop fixed z-[9500] flex flex-col rounded-2xl border border-line bg-surface p-2 shadow-[var(--shadow-lg)]"
      style={{ left, top, width: W, height: H }}
    >
      <div className="mb-2 flex items-center gap-2 rounded-lg bg-surface-2 px-2.5">
        <Search size={14} className="text-muted" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar icono…"
          className="h-8 w-full bg-transparent text-[13px] outline-none"
        />
      </div>
      <div className="thin-scroll grid flex-1 auto-rows-min grid-cols-8 gap-1 overflow-auto">
        {names.map((n) => {
          const Icon = ICONS[n];
          return (
            <button
              key={n}
              type="button"
              title={n}
              onClick={() => onSelect(n)}
              className={cx(
                "grid aspect-square place-items-center rounded-lg transition-colors",
                n === value ? "bg-accent-soft text-accent" : "text-muted hover:bg-surface-2 hover:text-fg",
              )}
            >
              <Icon size={17} />
            </button>
          );
        })}
        {names.length === 0 && <p className="col-span-8 py-6 text-center text-[12.5px] text-muted">Sin resultados</p>}
      </div>
    </div>
  );
}
