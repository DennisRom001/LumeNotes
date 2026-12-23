"use client";

import { useEffect, useRef, useState } from "react";
import { GripVertical } from "lucide-react";
import { cx } from "@/lib/utils";

const THRESHOLD = 4;
const SCROLL_ZONE = 24;
const SCROLL_STEP = 6;

function scrollParent(el: Element | null): Element | null {
  for (let p = el; p; p = p.parentElement) {
    if (p.scrollHeight > p.clientHeight && /auto|scroll/.test(getComputedStyle(p).overflowY)) return p;
  }
  return null;
}

/**
 * Reordena una lista arrastrando con eventos Pointer (mouse, lápiz y táctil).
 * El contenedor lleva `data-reorder` y cada elemento `data-reorder-id`.
 * Mientras se arrastra sólo cambia el orden mostrado; se guarda una vez, al soltar.
 */
export function useReorder<T extends { id: string }>(items: T[], onCommit: (next: T[]) => void) {
  const [drag, setDrag] = useState<{ id: string; order: string[] } | null>(null);
  const latest = useRef({ items, onCommit });
  latest.current = { items, onCommit };
  const abort = useRef<(() => void) | null>(null);
  useEffect(() => () => abort.current?.(), []);

  const sorted = (order: string[]) => {
    const rank = new Map(order.map((id, i) => [id, i]));
    return [...latest.current.items].sort((a, b) => (rank.get(a.id) ?? Infinity) - (rank.get(b.id) ?? Infinity));
  };

  const start = (id: string, e: React.PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.closest("[data-reorder]");
    if (e.button !== 0 || !box || abort.current) return;
    const scroller = scrollParent(box);
    const from = { x: e.clientX, y: e.clientY };
    const at = { ...from };
    const initial = latest.current.items.map((i) => i.id);
    let order = initial;
    let frame = 0;

    // Se repite en cada fotograma para seguir desplazando aunque el puntero esté quieto en el borde.
    const step = () => {
      frame = requestAnimationFrame(step);
      if (scroller) {
        const r = scroller.getBoundingClientRect();
        if (at.y < r.top + SCROLL_ZONE) scroller.scrollTop -= SCROLL_STEP;
        else if (at.y > r.bottom - SCROLL_ZONE) scroller.scrollTop += SCROLL_STEP;
      }
      // El hueco más cercano al puntero; sirve igual para filas y para cuadrículas.
      let target = id;
      let best = Infinity;
      for (const el of box.querySelectorAll<HTMLElement>("[data-reorder-id]")) {
        const r = el.getBoundingClientRect();
        const d = Math.hypot(at.x - (r.left + r.width / 2), at.y - (r.top + r.height / 2));
        if (d < best) {
          best = d;
          target = el.dataset.reorderId!;
        }
      }
      if (target === id) return;
      const next = order.filter((x) => x !== id);
      next.splice(order.indexOf(target), 0, id);
      order = next;
      setDrag({ id, order });
    };

    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== e.pointerId) return;
      at.x = ev.clientX;
      at.y = ev.clientY;
      if (!frame && Math.hypot(at.x - from.x, at.y - from.y) > THRESHOLD) {
        setDrag({ id, order });
        frame = requestAnimationFrame(step);
      }
    };
    const end = (save: boolean) => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", key, true);
      abort.current = null;
      setDrag(null);
      if (save && order.some((x, i) => x !== initial[i])) latest.current.onCommit(sorted(order));
    };
    const up = (ev: PointerEvent) => ev.pointerId === e.pointerId && end(true);
    const cancel = (ev: PointerEvent) => ev.pointerId === e.pointerId && end(false);
    const key = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      ev.stopPropagation();
      end(false);
    };
    abort.current = () => end(false);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", key, true);
  };

  const nudge = (id: string, delta: number) => {
    const next = [...items];
    const i = next.findIndex((x) => x.id === id);
    if (i + delta < 0 || i + delta >= next.length) return;
    next.splice(i + delta, 0, ...next.splice(i, 1));
    onCommit(next);
  };

  return {
    items: drag ? sorted(drag.order) : items,
    draggingId: drag?.id ?? null,
    handle: (id: string) => ({
      onPointerDown: (e: React.PointerEvent<HTMLElement>) => start(id, e),
      onKeyDown: (e: React.KeyboardEvent) => {
        if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
        e.preventDefault();
        nudge(id, e.key === "ArrowUp" ? -1 : 1);
      },
    }),
  };
}

export type HandleProps = ReturnType<ReturnType<typeof useReorder>["handle"]>;

/** Tirador de seis puntos: aparece al pasar el mouse por la fila; en pantallas táctiles siempre se ve. */
export function DragHandle({ className, ...props }: HandleProps & { className?: string }) {
  return (
    <button
      type="button"
      title="Arrastrar para reordenar"
      aria-label="Reordenar (flechas arriba y abajo)"
      {...props}
      className={cx(
        "absolute inset-y-0 grid w-3.5 cursor-grab touch-none place-items-center text-muted opacity-0 transition-opacity hover:text-fg focus-visible:opacity-100 active:cursor-grabbing [@media(hover:none)]:opacity-60",
        className,
      )}
    >
      <GripVertical size={13} className="shrink-0" />
    </button>
  );
}
