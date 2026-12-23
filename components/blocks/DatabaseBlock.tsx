"use client";

import { useState } from "react";
import { Check, Columns3, ExternalLink, Plus, Table2, X } from "lucide-react";
import { useStore } from "@/lib/store";
import type { BlockOf, DbRow, DbStatus } from "@/lib/types";
import { cx, isPaperColor, normalizeUrl, safeHref, uid } from "@/lib/utils";
import Popover from "../Popover";
import BlockHeader from "./BlockHeader";
import { DragHandle, useReorder } from "./reorder";
import TagColorPicker from "./TagColorPicker";

const STATUSES: { id: DbStatus; label: string; dot: string; pill: string }[] = [
  { id: "todo", label: "Pendiente", dot: "bg-zinc-400", pill: "bg-zinc-500/10 text-zinc-600 dark:text-zinc-300" },
  { id: "doing", label: "En curso", dot: "bg-amber-500", pill: "bg-amber-500/20 text-amber-900 dark:text-amber-200" },
  { id: "done", label: "Listo", dot: "bg-emerald-600", pill: "bg-emerald-600/15 text-emerald-800 dark:text-emerald-300" },
];
const statusOf = (id: DbStatus) => STATUSES.find((s) => s.id === id) ?? STATUSES[0];

const newRow = (status: DbStatus = "todo"): DbRow => ({ id: uid(), title: "", status, tag: "", color: "blue", url: "", note: "" });

export default function DatabaseBlock({ block }: { block: BlockOf<"database"> }) {
  const updateBlockData = useStore((s) => s.updateBlockData);
  const { title, view, rows } = block.data;
  const setRows = (next: DbRow[]) => updateBlockData(block.id, { rows: next });
  const patchRow = (id: string, p: Partial<DbRow>) => setRows(rows.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const removeRow = (id: string) => setRows(rows.filter((r) => r.id !== id));

  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-line bg-card shadow-[var(--shadow)]">
      <BlockHeader
        tone="head-database"
        icon={Table2}
        value={title}
        placeholder="Registros"
        onChange={(v) => updateBlockData(block.id, { title: v })}
      >
        <span className="text-[12px] opacity-75">{rows.length}</span>
        <div className="ml-auto flex shrink-0 rounded-lg bg-white/15 p-0.5">
          {([
            ["table", Table2, "Tabla"],
            ["kanban", Columns3, "Kanban"],
          ] as const).map(([v, Icon, label]) => (
            <button
              key={v}
              type="button"
              onClick={() => updateBlockData(block.id, { view: v })}
              className={cx(
                "flex items-center gap-1 rounded-md px-2 py-1 text-[12px] transition",
                view === v ? "bg-white font-medium text-zinc-900" : "text-white/85 hover:text-white",
              )}
            >
              <Icon size={13} /> {label}
            </button>
          ))}
        </div>
      </BlockHeader>

      <div data-popover-area className="no-drag thin-scroll min-h-0 flex-1 overflow-auto p-3">
        {view === "table" ? (
          <TableView rows={rows} setRows={setRows} patchRow={patchRow} removeRow={removeRow} addRow={() => setRows([...rows, newRow()])} />
        ) : (
          <KanbanView rows={rows} patchRow={patchRow} removeRow={removeRow} addRow={(st) => setRows([...rows, newRow(st)])} />
        )}
      </div>
    </div>
  );
}

type ViewProps = {
  rows: DbRow[];
  patchRow: (id: string, p: Partial<DbRow>) => void;
  removeRow: (id: string) => void;
};

const cell = "w-full min-w-0 bg-transparent px-1.5 py-1 text-[13px] outline-none rounded-md focus:bg-surface-2/80 placeholder:text-muted/50";

function StatusSelect({ value, onChange }: { value: DbStatus; onChange: (s: DbStatus) => void }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const st = statusOf(value);
  const pill = "rounded-full px-2.5 py-0.5 text-left text-[12px] font-medium outline-none";

  return (
    <>
      <button
        type="button"
        title="Cambiar estado"
        aria-haspopup="menu"
        aria-expanded={!!anchor}
        onClick={(e) => setAnchor(anchor ? null : e.currentTarget)}
        className={cx(pill, "block w-[84px] max-w-full truncate focus-visible:ring-2 focus-visible:ring-accent/50", st.pill)}
      >
        {st.label}
      </button>
      {anchor && (
        <Popover
          anchor={anchor}
          width={136}
          height={108}
          align="left"
          onClose={() => setAnchor(null)}
          role="menu"
          aria-label="Estado"
          className="flex flex-col gap-0.5 overflow-auto p-1.5"
          onKeyDown={(e) => {
            const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
            if (!step) return;
            e.preventDefault();
            const options = [...e.currentTarget.querySelectorAll("button")];
            const i = options.indexOf(document.activeElement as HTMLButtonElement);
            options[(i + step + options.length) % options.length].focus();
          }}
        >
          {STATUSES.map((s) => (
            <button
              key={s.id}
              type="button"
              role="menuitemradio"
              aria-checked={s.id === value}
              autoFocus={s.id === value}
              onClick={() => {
                onChange(s.id);
                setAnchor(null);
                anchor.focus();
              }}
              className="flex h-[30px] shrink-0 items-center justify-between rounded-lg px-1.5 outline-none transition-colors hover:bg-surface-2 focus-visible:bg-surface-2"
            >
              <span className={cx(pill, "w-[84px]", s.pill)}>{s.label}</span>
              {s.id === value && <Check size={14} className="text-accent" />}
            </button>
          ))}
        </Popover>
      )}
    </>
  );
}

function TagEditor({ row, patchRow, compact }: { row: DbRow; patchRow: ViewProps["patchRow"]; compact?: boolean }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const named = isPaperColor(row.color);
  const style = {
    ...(!named && { "--tint": row.color, "--paper": `color-mix(in oklab, ${row.color} 12%, var(--surface))` }),
    ...(compact && { background: "var(--paper)" }),
  } as React.CSSProperties;

  return (
    <span className={cx("flex min-w-0 items-center gap-1.5 rounded-md", named && `paper-${row.color}`, compact && "px-1.5")} style={style}>
      <button
        type="button"
        title="Cambiar color"
        aria-haspopup="dialog"
        aria-expanded={!!anchor}
        onClick={(e) => setAnchor(anchor ? null : e.currentTarget)}
        // El ::before agranda la zona de clic sin agrandar el punto.
        className="relative size-2.5 shrink-0 rounded-full transition-transform before:absolute before:-inset-1.5 before:content-[''] hover:scale-125"
        style={{ background: "var(--tint)" }}
      />
      {anchor && (
        <TagColorPicker anchor={anchor} value={row.color} onChange={(color) => patchRow(row.id, { color })} onClose={() => setAnchor(null)} />
      )}
      <input
        value={row.tag}
        onChange={(e) => patchRow(row.id, { tag: e.target.value })}
        placeholder="Etiqueta"
        className={cx("min-w-0 bg-transparent text-[12px] outline-none placeholder:text-muted/50", compact ? "w-16 py-0.5 [field-sizing:content]" : "w-full py-1")}
      />
    </span>
  );
}

function LinkCell({ row, patchRow }: { row: DbRow; patchRow: ViewProps["patchRow"] }) {
  const href = normalizeUrl(row.url);
  return (
    <span className="flex items-center gap-1">
      <input
        value={row.url}
        onChange={(e) => patchRow(row.id, { url: e.target.value })}
        placeholder="https://…"
        className={cx(cell, "text-accent")}
      />
      {href && (
        <a href={safeHref(href)} target="_blank" rel="noopener noreferrer" title="Abrir" className="shrink-0 text-muted hover:text-accent">
          <ExternalLink size={13} />
        </a>
      )}
    </span>
  );
}

function TableView({ rows, setRows, patchRow, removeRow, addRow }: ViewProps & { setRows: (next: DbRow[]) => void; addRow: () => void }) {
  const reorder = useReorder(rows, setRows);
  return (
    <table data-reorder className="w-full table-fixed border-collapse text-left">
      <colgroup>
        <col className="w-[28%]" />
        <col className="w-[104px]" />
        <col className="w-[18%]" />
        <col className="w-[20%]" />
        <col />
        <col className="w-7" />
      </colgroup>
      <thead>
        <tr className="border-b border-line text-[11.5px] uppercase tracking-wide text-muted">
          {["Nombre", "Estado", "Etiqueta", "Enlace", "Nota"].map((h) => (
            <th key={h} className="px-1.5 pb-1.5 font-medium">{h}</th>
          ))}
          <th />
        </tr>
      </thead>
      <tbody>
        {reorder.items.map((r) => (
          <tr
            key={r.id}
            data-reorder-id={r.id}
            className={cx("group/row border-b border-line/70 last:border-0", reorder.draggingId === r.id ? "bg-accent-soft" : "hover:bg-surface-2/40")}
          >
            <td className="relative">
              <DragHandle {...reorder.handle(r.id)} className="-left-3 group-hover/row:opacity-100" />
              <input value={r.title} onChange={(e) => patchRow(r.id, { title: e.target.value })} placeholder="Sin nombre" className={cx(cell, "font-medium")} />
            </td>
            <td className="px-1"><StatusSelect value={r.status} onChange={(status) => patchRow(r.id, { status })} /></td>
            <td className="px-1"><TagEditor row={r} patchRow={patchRow} /></td>
            <td><LinkCell row={r} patchRow={patchRow} /></td>
            <td><input value={r.note} onChange={(e) => patchRow(r.id, { note: e.target.value })} placeholder="Nota corta" className={cx(cell, "text-muted")} /></td>
            <td>
              <button type="button" title="Eliminar fila" onClick={() => removeRow(r.id)} className="grid size-6 place-items-center rounded text-muted opacity-0 transition hover:text-red-500 group-hover/row:opacity-100">
                <X size={13} />
              </button>
            </td>
          </tr>
        ))}
        <tr>
          <td colSpan={6}>
            <button type="button" data-popover-floor onClick={addRow} className="mt-1 flex w-full items-center gap-1.5 rounded-md px-1.5 py-1.5 text-[13px] text-muted transition hover:bg-surface-2 hover:text-fg">
              <Plus size={14} /> Nueva fila
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

function KanbanView({ rows, patchRow, removeRow, addRow }: ViewProps & { addRow: (s: DbStatus) => void }) {
  const [over, setOver] = useState<DbStatus | null>(null);
  return (
    <div className="grid h-full min-h-[160px] grid-cols-3 gap-2.5">
      {STATUSES.map((st) => {
        const items = rows.filter((r) => r.status === st.id);
        return (
          <div
            key={st.id}
            data-popover-area
            onDragOver={(e) => {
              e.preventDefault();
              setOver(st.id);
            }}
            onDragLeave={() => setOver(null)}
            onDrop={(e) => {
              const id = e.dataTransfer.getData("text/lume-row");
              if (id) patchRow(id, { status: st.id });
              setOver(null);
            }}
            className={cx(
              "flex min-w-0 flex-col gap-2 rounded-xl bg-surface-2/60 p-2 transition-colors",
              over === st.id && "bg-accent-soft ring-1 ring-accent/40",
            )}
          >
            <div className="flex items-center gap-1.5 px-1 text-[12px] font-medium text-muted">
              <span className={cx("size-2 rounded-full", st.dot)} /> {st.label}
              <span className="ml-auto tabular-nums">{items.length}</span>
            </div>
            {items.map((r) => (
              <div
                key={r.id}
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData("text/lume-row", r.id);
                  e.dataTransfer.effectAllowed = "move";
                }}
                className="group/card relative cursor-grab space-y-1.5 rounded-lg border border-line bg-surface p-2 shadow-sm transition-shadow hover:shadow-[var(--shadow)] active:cursor-grabbing"
              >
                <input value={r.title} onChange={(e) => patchRow(r.id, { title: e.target.value })} placeholder="Sin nombre" className="w-full bg-transparent pr-5 text-[13px] font-medium outline-none placeholder:text-muted/50" />
                <div className="flex flex-wrap items-center gap-1.5">
                  <TagEditor row={r} patchRow={patchRow} compact />
                  {normalizeUrl(r.url) && (
                    <a href={safeHref(normalizeUrl(r.url)!)} target="_blank" rel="noopener noreferrer" className="text-muted hover:text-accent" title={r.url}>
                      <ExternalLink size={12} />
                    </a>
                  )}
                </div>
                <input value={r.note} onChange={(e) => patchRow(r.id, { note: e.target.value })} placeholder="Nota corta" className="w-full bg-transparent text-[12px] text-muted outline-none placeholder:text-muted/40" />
                <button type="button" title="Eliminar" onClick={() => removeRow(r.id)} className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded text-muted opacity-0 transition hover:text-red-500 group-hover/card:opacity-100">
                  <X size={12} />
                </button>
              </div>
            ))}
            <button type="button" data-popover-floor onClick={() => addRow(st.id)} className="flex items-center gap-1 rounded-md px-1.5 py-1 text-[12px] text-muted transition hover:bg-surface hover:text-fg">
              <Plus size={13} /> Añadir
            </button>
          </div>
        );
      })}
    </div>
  );
}
