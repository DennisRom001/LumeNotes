"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Plus, SquareCheckBig, X } from "lucide-react";
import { useStore } from "@/lib/store";
import type { BlockOf, TodoItem, TodoPriority } from "@/lib/types";
import { cx, uid } from "@/lib/utils";
import BlockHeader from "./BlockHeader";
import { DragHandle, useReorder } from "./reorder";

const PRIORITY: Record<TodoPriority, { label: string; pill: string }> = {
  high: { label: "Alta", pill: "bg-red-500/15 text-red-800 dark:text-red-300" },
  medium: { label: "Media", pill: "bg-amber-500/20 text-amber-900 dark:text-amber-200" },
};
const BADGE = "shrink-0 rounded-md px-2 py-0.5 text-[11.5px] font-medium";
const NEXT_PRIORITY = { none: "high", high: "medium", medium: undefined } as const;

export default function TodoBlock({ block }: { block: BlockOf<"todo"> }) {
  const updateBlockData = useStore((s) => s.updateBlockData);
  const { title, items } = block.data;
  const refs = useRef(new Map<string, HTMLInputElement>());
  const [focusId, setFocusId] = useState<string | null>(null);
  const done = items.filter((i) => i.done).length;
  const setItems = (next: TodoItem[]) => updateBlockData(block.id, { items: next });
  const reorder = useReorder(items, setItems);

  useEffect(() => {
    if (!focusId) return;
    refs.current.get(focusId)?.focus();
    setFocusId(null);
  }, [focusId, items]);

  const insertAfter = (index: number) => {
    const item = { id: uid(), text: "", done: false };
    const next = [...items];
    next.splice(index + 1, 0, item);
    setItems(next);
    setFocusId(item.id);
  };

  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-line bg-card shadow-[var(--shadow)]">
      <BlockHeader
        tone="head-todo"
        icon={SquareCheckBig}
        value={title}
        placeholder="Tareas"
        onChange={(v) => updateBlockData(block.id, { title: v })}
      >
        {items.length > 0 && (
          <span className="ml-auto flex shrink-0 items-center gap-2 text-[12px]">
            <span className="h-1 w-10 overflow-hidden rounded-full bg-white/25">
              <span className="block h-full rounded-full bg-white transition-all duration-300" style={{ width: `${(done / items.length) * 100}%` }} />
            </span>
            {done}/{items.length}
          </span>
        )}
      </BlockHeader>

      <div data-reorder className="thin-scroll flex-1 overflow-auto px-3 pt-2">
        {reorder.items.map((it, i) => (
          <div
            key={it.id}
            data-reorder-id={it.id}
            className={cx(
              "group/todo relative flex items-center gap-2.5 rounded-lg px-1.5 py-1",
              reorder.draggingId === it.id ? "bg-accent-soft" : "hover:bg-surface-2/70",
            )}
          >
            <DragHandle {...reorder.handle(it.id)} className="-left-2.5 group-hover/todo:opacity-100" />
            <button
              type="button"
              role="checkbox"
              aria-checked={it.done}
              onClick={() => setItems(items.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)))}
              className={cx(
                "grid size-[18px] shrink-0 place-items-center rounded-[5px] border transition-all",
                it.done ? "border-[var(--ok)] bg-[var(--ok)] text-white" : "border-[var(--edge)] bg-surface hover:border-[var(--ok)]",
              )}
            >
              {it.done && <Check size={12} strokeWidth={3} className="anim-pop" />}
            </button>
            <input
              ref={(el) => {
                if (el) refs.current.set(it.id, el);
                else refs.current.delete(it.id);
              }}
              value={it.text}
              placeholder="Nueva tarea"
              onChange={(e) => setItems(items.map((x) => (x.id === it.id ? { ...x, text: e.target.value } : x)))}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  insertAfter(i);
                } else if (e.key === "Backspace" && !it.text) {
                  e.preventDefault();
                  setItems(items.filter((x) => x.id !== it.id));
                  if (i > 0) setFocusId(items[i - 1].id);
                }
              }}
              className={cx(
                "min-w-0 flex-1 bg-transparent text-[13.5px] outline-none transition-colors placeholder:text-muted/60",
                it.done && "text-muted line-through decoration-muted/60",
              )}
            />
            {it.done ? (
              <span className={cx(BADGE, "bg-emerald-600/15 text-emerald-800 dark:text-emerald-300")}>Listo</span>
            ) : (
              <button
                type="button"
                title="Cambiar prioridad"
                onClick={() => setItems(items.map((x) => (x.id === it.id ? { ...x, priority: NEXT_PRIORITY[x.priority ?? "none"] } : x)))}
                className={cx(
                  BADGE,
                  it.priority
                    ? PRIORITY[it.priority].pill
                    : "text-muted opacity-0 ring-1 ring-inset ring-line focus-visible:opacity-100 group-hover/todo:opacity-100",
                )}
              >
                {it.priority ? PRIORITY[it.priority].label : "Prioridad"}
              </button>
            )}
            <button
              type="button"
              title="Quitar"
              onClick={() => setItems(items.filter((x) => x.id !== it.id))}
              className="grid size-5 place-items-center rounded text-muted opacity-0 transition-opacity hover:text-red-500 group-hover/todo:opacity-100"
            >
              <X size={13} />
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={() => insertAfter(items.length - 1)}
        className="mx-3 mb-3 mt-1 flex items-center gap-2 rounded-lg px-1.5 py-1.5 text-left text-[13px] text-muted transition-colors hover:bg-surface-2 hover:text-fg"
      >
        <Plus size={14} /> Añadir tarea
      </button>
    </div>
  );
}
