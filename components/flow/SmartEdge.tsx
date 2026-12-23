"use client";

import {
  BaseEdge, EdgeLabelRenderer, getSmoothStepPath, useInternalNode, useReactFlow,
  type Edge, type EdgeProps, type InternalNode,
} from "@xyflow/react";
import type { FlowEdgeKind } from "@/lib/types";
import { cx } from "@/lib/utils";
import { useFlowUI } from "./context";
import { connectRects, isNegativeExit, type Rect } from "./geometry";

export type RFEdge = Edge<{ kind: FlowEdgeKind }>;

function rectOf(n: InternalNode): Rect {
  const { x, y } = n.internals.positionAbsolute;
  return { x, y, w: n.measured.width ?? 0, h: n.measured.height ?? 0 };
}

/** Lados y puntos por los que se unen dos nodos según su posición actual. */
export function routeEdge(s: InternalNode, t: InternalNode, isNote: boolean) {
  // Los rombos conservan sus puntas: sin enderezar.
  const straighten = s.type !== "decision" && t.type !== "decision";
  return connectRects(rectOf(s), rectOf(t), { preferHorizontal: isNote, straighten });
}

export default function SmartEdge({ id, source, target, label, data, selected }: EdgeProps<RFEdge>) {
  const s = useInternalNode(source);
  const t = useInternalNode(target);
  const { editingId, setEditingId } = useFlowUI();
  const { updateEdge } = useReactFlow();
  if (!s || !t) return null;

  const isNote = data?.kind === "note";
  const { sa, ta, sp, tp } = routeEdge(s, t, isNote);
  const [path, lx, ly] = getSmoothStepPath({
    sourceX: sa.x, sourceY: sa.y, sourcePosition: sp,
    targetX: ta.x, targetY: ta.y, targetPosition: tp,
    borderRadius: 10, offset: 22,
  });
  const editing = editingId === id;
  const text = typeof label === "string" ? label : "";
  // Verde para el camino que avanza, ámbar para la salida negativa de una decisión.
  const negative = isNegativeExit(s.type, text);
  const color = isNote ? "var(--edge)" : negative ? "var(--warn)" : "var(--ok)";

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        markerEnd={isNote ? undefined : `url(#flow-arrow${selected ? "-sel" : negative ? "-no" : ""})`}
        style={{
          stroke: selected ? "var(--accent-ink)" : color,
          strokeWidth: selected ? 2.6 : 1.7,
          strokeDasharray: isNote ? "3 4" : data?.kind === "dashed" ? "7 5" : undefined,
        }}
        interactionWidth={22}
      />
      {isNote && <circle cx={sa.x} cy={sa.y} r={3.5} style={{ fill: "var(--edge)" }} />}
      {(text || editing) && !isNote && (
        <EdgeLabelRenderer>
          <div
            className="nodrag nopan absolute"
            style={{ transform: `translate(-50%, -50%) translate(${lx}px, ${ly}px)`, pointerEvents: "all" }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              setEditingId(id);
            }}
          >
            {editing ? (
              <input
                autoFocus
                defaultValue={text}
                placeholder="Etiqueta"
                onFocus={(e) => e.currentTarget.select()}
                onBlur={(e) => {
                  updateEdge(id, { label: e.currentTarget.value.trim() || undefined });
                  setEditingId(null);
                }}
                onKeyDown={(e) => (e.key === "Enter" || e.key === "Escape") && e.currentTarget.blur()}
                className="w-24 rounded-md border border-accent bg-surface px-1.5 py-0.5 text-center text-[12px] outline-none"
              />
            ) : (
              <span
                className={cx(
                  "block rounded-md border px-2 py-0.5 text-[12px] font-medium",
                  negative ? "fn-amber text-amber-900 dark:text-amber-200" : "fn-green text-emerald-800 dark:text-emerald-300",
                  selected && "ring-2 ring-accent/60",
                )}
              >
                {text}
              </span>
            )}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

export const edgeTypes = { smart: SmartEdge };

export function ArrowMarkers() {
  return (
    <svg width="0" height="0" className="absolute">
      <defs>
        {[
          ["flow-arrow", "var(--ok)"],
          ["flow-arrow-no", "var(--warn)"],
          ["flow-arrow-sel", "var(--accent-ink)"],
        ].map(([mid, color]) => (
          <marker key={mid} id={mid} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" orient="auto-start-reverse">
            <path d="M1,1 L9,5 L1,9" fill="none" style={{ stroke: color }} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </marker>
        ))}
      </defs>
    </svg>
  );
}
