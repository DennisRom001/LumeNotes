"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Search } from "lucide-react";
import { useClickOutside } from "@/lib/hooks";
import { ICON_NAMES, ICONS } from "@/lib/icons";
import { cx } from "@/lib/utils";

const W = 304;
const H = 300;
const GAP = 8;
const EDGE = 12;

// Debajo del botón si cabe sin tapar el pie del modal; si no, encima; si no, a su derecha.
// En ventanas muy bajas usa el lado con más espacio y reduce la altura.
function place(anchor: HTMLElement) {
  const a = anchor.getBoundingClientRect();
  const footer = anchor.closest('[role="dialog"]')?.querySelector("footer");
  const limit = Math.min(window.innerHeight - EDGE, footer ? footer.getBoundingClientRect().top - GAP : Infinity);
  const left = Math.max(EDGE, Math.min(a.right - W, window.innerWidth - W - EDGE));
  const below = limit - (a.bottom + GAP);
  const above = a.top - GAP - EDGE;

  if (below >= H) return { left, top: a.bottom + GAP, height: H };
  if (above >= H) return { left, top: a.top - GAP - H, height: H };
  if (a.right + GAP + W <= window.innerWidth - EDGE) {
    const height = Math.min(H, limit - EDGE);
    return { left: a.right + GAP, top: Math.max(EDGE, Math.min(a.top, limit - height)), height };
  }
  return below >= above ? { left, top: a.bottom + GAP, height: below } : { left, top: EDGE, height: above };
}

export default function IconPicker({
  anchor, value, onSelect, onClose,
}: { anchor: HTMLElement; value: string; onSelect: (name: string) => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [pos, setPos] = useState(() => place(anchor));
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

  // Sigue al botón si se desplaza el panel o cambia el tamaño de la ventana.
  useLayoutEffect(() => {
    const update = (e: Event) => {
      if (e.type === "resize" || !ref.current?.contains(e.target as Node)) setPos(place(anchor));
    };
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [anchor]);

  // En un portal: el `transform` de la animación del modal atraparía un `fixed` dentro de él.
  return createPortal(
    <div
      ref={ref}
      className="anim-pop fixed z-[9500] flex flex-col rounded-2xl border border-line bg-surface p-2 shadow-[var(--shadow-lg)]"
      style={{ ...pos, width: W }}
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
    </div>,
    document.body,
  );
}
