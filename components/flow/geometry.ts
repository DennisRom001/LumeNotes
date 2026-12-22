import { Position } from "@xyflow/react";

// Trazado de conectores compartido por el editor (SmartEdge) y la miniatura del lienzo (FlowBlock).
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function anchor(r: Rect, side: Position) {
  switch (side) {
    case Position.Top:
      return { x: r.x + r.w / 2, y: r.y };
    case Position.Bottom:
      return { x: r.x + r.w / 2, y: r.y + r.h };
    case Position.Left:
      return { x: r.x, y: r.y + r.h / 2 };
    default:
      return { x: r.x + r.w, y: r.y + r.h / 2 };
  }
}

// Los lados de salida/entrada se recalculan con la posición de los nodos,
// así la ruta ortogonal se reajusta sola al moverlos.
function sidesFor(a: Rect, b: Rect, preferHorizontal: boolean): [Position, Position] {
  const dx = b.x + b.w / 2 - (a.x + a.w / 2);
  const dy = b.y + b.h / 2 - (a.y + a.h / 2);
  // Si los rectángulos no se solapan en horizontal y la distancia vertical es moderada, sale de lado.
  const gapX = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w));
  const vertical = preferHorizontal ? gapX < 20 : Math.abs(dy) > Math.abs(dx) * 0.5 || gapX < 20;
  if (vertical) return dy >= 0 ? [Position.Bottom, Position.Top] : [Position.Top, Position.Bottom];
  return dx >= 0 ? [Position.Right, Position.Left] : [Position.Left, Position.Right];
}

export function connectRects(ra: Rect, rb: Rect, opts: { preferHorizontal?: boolean; straighten?: boolean } = {}) {
  const [sp, tp] = sidesFor(ra, rb, opts.preferHorizontal ?? false);
  const sa = anchor(ra, sp);
  const ta = anchor(rb, tp);
  // Nodos casi alineados: línea recta en vez de un zigzag mínimo.
  if (opts.straighten) {
    const vertical = sp === Position.Top || sp === Position.Bottom;
    const [a0, a1, b0, b1] = vertical ? [ra.x, ra.x + ra.w, rb.x, rb.x + rb.w] : [ra.y, ra.y + ra.h, rb.y, rb.y + rb.h];
    const lo = Math.max(a0, b0);
    const hi = Math.min(a1, b1);
    const delta = vertical ? ta.x - sa.x : ta.y - sa.y;
    if (Math.abs(delta) > 0.5 && Math.abs(delta) < 40 && hi - lo > 24) {
      const mid = (lo + hi) / 2;
      if (vertical) sa.x = ta.x = mid;
      else sa.y = ta.y = mid;
    }
  }
  return { sa, ta, sp, tp };
}

/** Salida "No" de una decisión: se pinta en ámbar. */
export const isNegativeExit = (sourceType: string | undefined, label: string) =>
  sourceType === "decision" && /^no\b/i.test(label.trim());
