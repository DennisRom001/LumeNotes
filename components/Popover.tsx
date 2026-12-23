"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useClickOutside } from "@/lib/hooks";
import { cx } from "@/lib/utils";

const GAP = 8;
const EDGE = 12;

interface Size {
  width: number;
  height: number;
  /** Borde del botón con el que se alinea. */
  align: "left" | "right";
}

// Debajo del botón si cabe sin tapar el pie de su zona; si no, encima; si no, a su derecha.
// En ventanas muy bajas usa el lado con más espacio y reduce la altura.
// La zona se marca con `data-popover-area` y su pie con `data-popover-floor`.
function place(anchor: HTMLElement, { width, height, align }: Size) {
  const a = anchor.getBoundingClientRect();
  const area = anchor.closest("[data-popover-area]");
  const floor = area?.querySelector("[data-popover-floor]");
  const limit = Math.min(
    window.innerHeight - EDGE,
    area ? area.getBoundingClientRect().bottom : Infinity,
    floor ? floor.getBoundingClientRect().top - GAP : Infinity,
  );
  const left = Math.max(EDGE, Math.min(align === "left" ? a.left : a.right - width, window.innerWidth - width - EDGE));
  const below = limit - (a.bottom + GAP);
  const above = a.top - GAP - EDGE;

  if (below >= height) return { left, top: a.bottom + GAP, height };
  if (above >= height) return { left, top: a.top - GAP - height, height };
  if (a.right + GAP + width <= window.innerWidth - EDGE) {
    const h = Math.min(height, window.innerHeight - 2 * EDGE, Math.max(limit - EDGE, 0) || height);
    return { left: a.right + GAP, top: Math.max(EDGE, Math.min(a.top, limit - h)), height: h };
  }
  return below >= above ? { left, top: a.bottom + GAP, height: below } : { left, top: EDGE, height: above };
}

const stop = (e: React.SyntheticEvent) => e.stopPropagation();

/** Panel flotante anclado a un botón; se cierra con clic fuera o Escape. */
export default function Popover({
  anchor, width, height, align = "right", onClose, className, children, ...rest
}: {
  anchor: HTMLElement;
  width: number;
  height: number;
  align?: Size["align"];
  onClose: () => void;
} & React.HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState(() => place(anchor, { width, height, align }));

  // El propio botón se ignora: es él quien alterna abrir y cerrar.
  useClickOutside(ref, onClose, true, anchor);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
        anchor.focus();
      }
    };
    window.addEventListener("keydown", esc, true);
    return () => window.removeEventListener("keydown", esc, true);
  }, [anchor, onClose]);

  // Sigue al botón si se desplaza su contenedor o cambia el tamaño de la ventana.
  useLayoutEffect(() => {
    const update = (e: Event) => {
      if (e.type === "resize" || !ref.current?.contains(e.target as Node)) setPos(place(anchor, { width, height, align }));
    };
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [anchor, width, height, align]);

  // En un portal: un `transform` en cualquier ancestro (modal, lienzo con zoom) atraparía el `fixed`.
  // Los eventos de React sí suben por el portal: se frenan para no arrastrar el bloque que hay detrás.
  // `data-modal` desactiva los atajos del lienzo mientras está abierto.
  return createPortal(
    <div
      {...rest}
      ref={ref}
      data-modal
      onMouseDown={stop}
      onTouchStart={stop}
      onDoubleClick={stop}
      className={cx("anim-pop fixed z-[9500] rounded-2xl border border-line bg-surface shadow-[var(--shadow-lg)]", className)}
      style={{ ...pos, width }}
    >
      {children}
    </div>,
    document.body,
  );
}
