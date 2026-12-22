"use client";

import { useState } from "react";
import { DndContext, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Copy, CopyPlus, GripVertical, LayoutList, Pencil, Plus, Trash2, Workflow } from "lucide-react";
import { createEmptyFlow } from "@/lib/defaults";
import { getIcon, QUICK_ICONS } from "@/lib/icons";
import type { Section } from "@/lib/types";
import { cx, uid } from "@/lib/utils";
import { cloneSection } from "@/lib/sections";
import IconPicker from "./IconPicker";
import { Card } from "./ui";

export default function SectionsPanel({
  sections, onChange,
}: { sections: Section[]; onChange: (next: Section[]) => void }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = sections.findIndex((s) => s.id === active.id);
    const to = sections.findIndex((s) => s.id === over.id);
    onChange(arrayMove(sections, from, to));
  };

  const patch = (id: string, p: Partial<Section>) => onChange(sections.map((s) => (s.id === id ? { ...s, ...p } : s)));

  return (
    <Card icon={LayoutList} title="Secciones e iconos" description="Arrastra para reordenar. Cada sección tiene su propio lienzo.">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
          <div className="divide-y divide-line">
            {sections.map((sec) => (
              <SectionRow
                key={sec.id}
                section={sec}
                canDelete={sections.length > 1}
                onPatch={(p) => patch(sec.id, p)}
                onDuplicate={(template) => {
                  const i = sections.findIndex((s) => s.id === sec.id);
                  const next = [...sections];
                  next.splice(i + 1, 0, cloneSection(sec, { template }));
                  onChange(next);
                }}
                onDelete={() => onChange(sections.filter((s) => s.id !== sec.id))}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onChange([...sections, { id: uid(), name: "Nueva sección", icon: "FileText", kind: "canvas", blocks: [] }])}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-line py-2.5 text-[13px] text-muted transition hover:border-accent hover:text-accent"
        >
          <Plus size={15} /> Nuevo lienzo
        </button>
        <button
          type="button"
          onClick={() =>
            onChange([...sections, { id: uid(), name: "Nuevo flujo", icon: "Workflow", kind: "flow", blocks: [], flow: createEmptyFlow() }])
          }
          className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-line py-2.5 text-[13px] text-muted transition hover:border-accent hover:text-accent"
        >
          <Workflow size={15} /> Nuevo flujo
        </button>
      </div>
    </Card>
  );
}

function SectionRow({
  section, canDelete, onPatch, onDuplicate, onDelete,
}: {
  section: Section;
  canDelete: boolean;
  onPatch: (p: Partial<Section>) => void;
  onDuplicate: (template?: boolean) => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id });
  const [editing, setEditing] = useState(false);
  const [picker, setPicker] = useState<DOMRect | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const Icon = getIcon(section.icon);
  const quick = [section.icon, ...QUICK_ICONS.filter((i) => i !== section.icon)].slice(0, 6);

  const btn = "grid size-8 place-items-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-fg";

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cx("group/row relative flex items-center gap-2 bg-surface py-2.5", isDragging && "z-10 rounded-xl shadow-[var(--shadow-lg)]")}
    >
      <button type="button" {...attributes} {...listeners} title="Arrastrar para reordenar" className="cursor-grab touch-none text-muted/60 hover:text-fg active:cursor-grabbing">
        <GripVertical size={16} />
      </button>
      <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-line bg-surface-2/60">
        <Icon size={17} />
      </span>

      <div className="min-w-0 flex-1">
        {editing ? (
          <input
            autoFocus
            defaultValue={section.name}
            onBlur={(e) => {
              onPatch({ name: e.target.value.trim() || "Sin título" });
              setEditing(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
              if (e.key === "Escape") {
                e.stopPropagation();
                setEditing(false);
              }
            }}
            className="w-full rounded-lg border border-accent bg-surface px-2 py-1 text-[14px] outline-none"
          />
        ) : (
          <button type="button" onDoubleClick={() => setEditing(true)} className="block max-w-full truncate px-0.5 text-left text-[14px]">
            {section.name}
            {section.kind === "flow" && (
              <span className="ml-2 rounded-md bg-amber-500/12 px-1.5 py-0.5 align-middle text-[10.5px] font-medium text-amber-700 dark:text-amber-300">
                Flujo
              </span>
            )}
          </button>
        )}
      </div>

      <div className="hidden items-center gap-0.5 sm:flex">
        {quick.map((name) => {
          const Q = getIcon(name);
          return (
            <button
              key={name}
              type="button"
              title={name}
              onClick={() => onPatch({ icon: name })}
              className={cx(
                "grid size-8 place-items-center rounded-lg transition-colors",
                name === section.icon ? "border border-line bg-surface-2 text-fg shadow-sm" : "text-muted hover:bg-surface-2 hover:text-fg",
              )}
            >
              <Q size={16} />
            </button>
          );
        })}
        <button
          type="button"
          title="Más iconos"
          onClick={(e) => setPicker(e.currentTarget.getBoundingClientRect())}
          className="ml-0.5 grid size-8 place-items-center rounded-lg border border-line text-muted transition hover:text-fg"
        >
          <Plus size={15} />
        </button>
      </div>

      <div className="flex items-center">
        <button type="button" title="Renombrar" onClick={() => setEditing(true)} className={btn}>
          <Pencil size={15} />
        </button>
        <button type="button" title="Duplicar como plantilla (estructura sin contenido vivo)" onClick={() => onDuplicate(true)} className={btn}>
          <CopyPlus size={15} />
        </button>
        <button type="button" title="Duplicar" onClick={() => onDuplicate()} className={btn}>
          <Copy size={15} />
        </button>
        {confirmDelete ? (
          <button
            type="button"
            onClick={onDelete}
            onBlur={() => setConfirmDelete(false)}
            autoFocus
            className="anim-pop rounded-lg bg-red-500 px-2.5 py-1.5 text-[12px] font-medium text-white"
          >
            ¿Eliminar?
          </button>
        ) : (
          <button
            type="button"
            title={canDelete ? "Eliminar" : "Debe existir al menos una sección"}
            disabled={!canDelete}
            onClick={() => setConfirmDelete(true)}
            className={cx(btn, "hover:text-red-500 disabled:pointer-events-none disabled:opacity-30")}
          >
            <Trash2 size={15} />
          </button>
        )}
      </div>

      {picker && (
        <IconPicker
          anchor={picker}
          value={section.icon}
          onClose={() => setPicker(null)}
          onSelect={(name) => {
            onPatch({ icon: name });
            setPicker(null);
          }}
        />
      )}
    </div>
  );
}
