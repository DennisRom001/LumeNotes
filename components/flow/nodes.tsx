"use client";

import { useEffect, useRef, useState } from "react";
import { Handle, Position, useReactFlow, type Node, type NodeProps } from "@xyflow/react";
import { CircleCheck, Diamond, StickyNote } from "lucide-react";
import { getIcon } from "@/lib/icons";
import type { FlowNodeData } from "@/lib/types";
import { cx } from "@/lib/utils";
import { useFlowUI } from "./context";

export type RFNode = Node<FlowNodeData>;

const SIDES = [Position.Top, Position.Right, Position.Bottom, Position.Left];

// Un handle por lado: con ConnectionMode.Loose cualquiera sirve de origen o destino.
function Handles() {
  return (
    <>
      {SIDES.map((p) => (
        <Handle key={p} id={p} type="source" position={p} className="flow-handle" />
      ))}
    </>
  );
}

function Editable({
  nodeId, field, value, placeholder, className, multiline, autoEdit,
}: {
  nodeId: string;
  field: "label" | "subtitle";
  value: string | undefined;
  placeholder: string;
  className?: string;
  multiline?: boolean;
  autoEdit?: boolean;
}) {
  const { updateNodeData } = useReactFlow();
  const { editingId, setEditingId } = useFlowUI();
  const [editing, setEditing] = useState(false);
  const active = editing || (autoEdit && editingId === nodeId);
  const fieldRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);

  // React Flow devuelve el foco al nodo al seleccionarlo; se enfoca el campo tras ese ciclo.
  useEffect(() => {
    if (!active) return;
    // El nodo nace oculto hasta que React Flow lo mide: se reintenta hasta lograr el foco.
    let tries = 0;
    const t = window.setInterval(() => {
      const el = fieldRef.current;
      if (el && document.activeElement !== el) {
        el.focus();
        if (document.activeElement === el) el.select();
      }
      if ((el && document.activeElement === el) || ++tries > 30) window.clearInterval(t);
    }, 30);
    return () => window.clearInterval(t);
  }, [active]);

  const commit = (v: string) => {
    updateNodeData(nodeId, { [field]: field === "subtitle" ? v.trim() || undefined : v.trim() || placeholder });
    setEditing(false);
    if (editingId === nodeId) setEditingId(null);
  };

  if (active) {
    const common = {
      ref: fieldRef,
      defaultValue: value ?? "",
      placeholder,
      onBlur: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => commit(e.currentTarget.value),
      onKeyDown: (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        if ((e.key === "Enter" && !e.shiftKey) || e.key === "Escape") {
          e.preventDefault();
          e.currentTarget.blur();
        }
      },
      className: cx("nodrag nopan w-full min-w-24 resize-none rounded bg-surface/80 px-1 outline outline-1 outline-accent [field-sizing:content]", className),
    };
    return multiline ? <textarea rows={2} {...common} /> : <input {...common} />;
  }
  return (
    <span
      onDoubleClick={(e) => {
        e.stopPropagation();
        setEditing(true);
      }}
      title="Doble clic para editar"
      className={cx("block", !value && "italic opacity-50", className)}
    >
      {value || placeholder}
    </span>
  );
}

function ringFor(id: string, selected: boolean, connectSource: string | null) {
  if (connectSource === id) return "ring-2 ring-offset-2 ring-offset-bg ring-accent animate-pulse";
  return selected ? "ring-2 ring-accent/60" : "";
}

function TerminalNode({ id, data, selected }: NodeProps<RFNode>) {
  const { showTech, connectSource } = useFlowUI();
  const end = data.variant === "end";
  return (
    <div
      className={cx(
        "fn-green flex items-center gap-2.5 rounded-full border-[1.5px] px-5 py-2.5 shadow-[var(--shadow)] transition-shadow",
        ringFor(id, selected, connectSource),
      )}
    >
      {end ? (
        <CircleCheck size={19} className="shrink-0 text-[var(--ok)]" />
      ) : (
        <span className="size-2.5 shrink-0 rounded-full bg-[var(--ok)]" />
      )}
      <div className="min-w-0">
        <Editable nodeId={id} field="label" value={data.label} placeholder={end ? "Fin" : "Inicio"} autoEdit className="whitespace-nowrap text-[14.5px] font-medium" />
        {showTech && (data.subtitle || selected) && (
          <Editable nodeId={id} field="subtitle" value={data.subtitle} placeholder="Detalle (opcional)" className="text-[11.5px] text-muted" />
        )}
      </div>
      <Handles />
    </div>
  );
}

function ActionNode({ id, data, selected }: NodeProps<RFNode>) {
  const { showTech, connectSource } = useFlowUI();
  const Icon = getIcon(data.icon ?? "Zap");
  return (
    <div
      className={cx(
        "fn-action flex min-w-[240px] max-w-[320px] items-center gap-3.5 rounded-xl border-[1.5px] px-4 py-3 shadow-[var(--shadow)]",
        ringFor(id, selected, connectSource),
      )}
    >
      <Icon size={20} strokeWidth={1.8} className="shrink-0 text-[var(--ok)]" />
      <div className="min-w-0 flex-1">
        <Editable nodeId={id} field="label" value={data.label} placeholder="Nueva acción" autoEdit className="text-[14.5px] font-medium leading-snug" />
        {showTech && (data.subtitle || selected) && (
          <Editable
            nodeId={id}
            field="subtitle"
            value={data.subtitle}
            placeholder="Detalle técnico: endpoint, evento, API…"
            className="mt-0.5 font-mono text-[11px] leading-snug text-muted"
          />
        )}
      </div>
      <Handles />
    </div>
  );
}

function DecisionNode({ id, data, selected }: NodeProps<RFNode>) {
  const { connectSource } = useFlowUI();
  return (
    <div className="relative grid h-[110px] w-[230px] place-items-center">
      <svg viewBox="0 0 230 110" className="absolute inset-0 overflow-visible" aria-hidden>
        <polygon
          points="115,2 228,55 115,108 2,55"
          className={cx("fn-amber-shape transition-all", (selected || connectSource === id) && "fn-amber-selected")}
          strokeLinejoin="round"
        />
      </svg>
      <div className="relative flex max-w-[150px] flex-col items-center gap-1 text-center">
        <Diamond size={15} className="text-amber-600 dark:text-amber-400" />
        <Editable nodeId={id} field="label" value={data.label} placeholder="¿Condición?" autoEdit className="text-[14px] font-medium leading-tight" />
      </div>
      <Handles />
    </div>
  );
}

function NoteNode({ id, data, selected }: NodeProps<RFNode>) {
  const { connectSource } = useFlowUI();
  return (
    <div
      className={cx(
        "fn-gray flex max-w-[260px] items-start gap-2 rounded-lg border px-3.5 py-2.5 shadow-[var(--shadow)]",
        ringFor(id, selected, connectSource),
      )}
    >
      <StickyNote size={14} className="mt-0.5 shrink-0 text-muted" />
      <div className="min-w-0 text-[12.5px] leading-snug">
        <span className="font-semibold">Nota: </span>
        <Editable nodeId={id} field="label" value={data.label} placeholder="Regla, reintento o caso borde…" multiline autoEdit className="inline" />
      </div>
      <Handles />
    </div>
  );
}

export const nodeTypes = {
  terminal: TerminalNode,
  action: ActionNode,
  decision: DecisionNode,
  note: NoteNode,
};
