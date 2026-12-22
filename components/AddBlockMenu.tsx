"use client";

import { Link2, ListChecks, SquareDashed, StickyNote, Table2, Type, Workflow, type LucideIcon } from "lucide-react";
import type { BlockType } from "@/lib/types";

export const BLOCK_OPTIONS: { type: BlockType; label: string; desc: string; icon: LucideIcon }[] = [
  { type: "heading", label: "Título", desc: "Encabezado grande", icon: Type },
  { type: "note", label: "Nota", desc: "Texto enriquecido o post-it", icon: StickyNote },
  { type: "links", label: "Enlaces", desc: "Tarjetas con favicon", icon: Link2 },
  { type: "todo", label: "Tareas", desc: "Checklist", icon: ListChecks },
  { type: "database", label: "Tabla / Kanban", desc: "Registros con estado y etiquetas", icon: Table2 },
  { type: "flow", label: "Flujo", desc: "Vista previa de un diagrama", icon: Workflow },
  { type: "group", label: "Grupo", desc: "Contenedor de bloques", icon: SquareDashed },
];

export default function AddBlockMenu({ onPick }: { onPick: (type: BlockType) => void }) {
  return (
    <div className="anim-pop w-64 rounded-2xl border border-line bg-surface p-1.5 shadow-[var(--shadow-lg)]">
      <div className="px-2.5 pb-1 pt-1.5 text-[11px] font-medium uppercase tracking-wider text-muted">Añadir bloque</div>
      {BLOCK_OPTIONS.map(({ type, label, desc, icon: Icon }) => (
        <button
          key={type}
          type="button"
          onClick={() => onPick(type)}
          className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-surface-2"
        >
          <span className={`block-head head-${type} grid size-8 shrink-0 place-items-center rounded-lg`}>
            <Icon size={16} />
          </span>
          <span>
            <span className="block text-[13.5px] font-medium">{label}</span>
            <span className="block text-[12px] text-muted">{desc}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
