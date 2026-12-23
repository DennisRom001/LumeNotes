"use client";

import { useState } from "react";
import { Globe, Link2, Pencil, Plus, X } from "lucide-react";
import { useStore } from "@/lib/store";
import type { BlockOf, LinkItem } from "@/lib/types";
import { cx, faviconOf, hostOf, normalizeUrl, safeHref, titleFromUrl, uid } from "@/lib/utils";
import BlockHeader from "./BlockHeader";
import { DragHandle, type HandleProps, useReorder } from "./reorder";

export default function LinksBlock({ block }: { block: BlockOf<"links"> }) {
  const updateBlockData = useStore((s) => s.updateBlockData);
  const { title, items } = block.data;
  const [draft, setDraft] = useState("");
  const [error, setError] = useState(false);
  const setItems = (next: LinkItem[]) => updateBlockData(block.id, { items: next });
  const reorder = useReorder(items, setItems);

  const add = () => {
    const url = normalizeUrl(draft);
    if (!url) {
      setError(true);
      return;
    }
    setItems([...items, { id: uid(), url, title: titleFromUrl(url) }]);
    setDraft("");
    setError(false);
  };

  return (
    <div className="flex h-full w-full flex-col overflow-hidden rounded-xl border border-line bg-card shadow-[var(--shadow)]">
      <BlockHeader
        tone="head-links"
        icon={Link2}
        value={title}
        placeholder="Enlaces"
        onChange={(v) => updateBlockData(block.id, { title: v })}
      >
        <span className="ml-auto text-[12px] opacity-75">{items.length}</span>
      </BlockHeader>

      <div data-reorder className="thin-scroll grid flex-1 auto-rows-min grid-cols-[repeat(auto-fill,minmax(min(100%,230px),1fr))] gap-1.5 overflow-auto p-3 pb-1">
        {reorder.items.map((it) => (
          <LinkRow
            key={it.id}
            item={it}
            handle={reorder.handle(it.id)}
            dragging={reorder.draggingId === it.id}
            onRename={(t) => setItems(items.map((x) => (x.id === it.id ? { ...x, title: t } : x)))}
            onRemove={() => setItems(items.filter((x) => x.id !== it.id))}
          />
        ))}
      </div>

      <div className="px-3 pb-3 pt-1.5">
        <div
          className={cx(
            "flex items-center gap-2 rounded-lg border bg-surface-2 px-2.5 transition-colors focus-within:border-accent",
            error ? "border-red-400" : "border-transparent",
          )}
        >
          <Plus size={14} className="shrink-0 text-muted" />
          <input
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setError(false);
            }}
            onKeyDown={(e) => e.key === "Enter" && add()}
            placeholder="Pega una URL y pulsa Enter"
            className="h-8 w-full bg-transparent text-[13px] outline-none placeholder:text-muted/70"
          />
        </div>
      </div>
    </div>
  );
}

function LinkRow({
  item, handle, dragging, onRename, onRemove,
}: { item: LinkItem; handle: HandleProps; dragging: boolean; onRename: (t: string) => void; onRemove: () => void }) {
  const [editing, setEditing] = useState(false);
  const [broken, setBroken] = useState(false);

  return (
    <div
      data-reorder-id={item.id}
      className={cx(
        "group/link relative flex min-w-0 items-center gap-2.5 rounded-lg border py-1.5 pl-3.5 pr-1.5 transition-colors",
        dragging ? "border-accent bg-accent-soft" : "border-line bg-surface hover:border-muted/50",
      )}
    >
      <DragHandle {...handle} className="left-0 group-hover/link:opacity-100" />
      {broken ? (
        <Globe size={16} className="shrink-0 text-muted" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={faviconOf(item.url)} alt="" width={16} height={16} className="size-4 shrink-0 rounded-sm" onError={() => setBroken(true)} />
      )}
      {editing ? (
        <input
          autoFocus
          defaultValue={item.title}
          onBlur={(e) => {
            onRename(e.target.value.trim() || titleFromUrl(item.url));
            setEditing(false);
          }}
          onKeyDown={(e) => (e.key === "Enter" || e.key === "Escape") && e.currentTarget.blur()}
          className="min-w-0 flex-1 rounded bg-surface px-1 text-[13.5px] outline outline-1 outline-accent"
        />
      ) : (
        <a
          href={safeHref(item.url)}
          target="_blank"
          rel="noopener noreferrer"
          title={hostOf(item.url)}
          className="min-w-0 flex-1 truncate text-[13.5px] font-medium hover:text-accent"
        >
          {item.title}
        </a>
      )}
      {/* La etiqueta cede su sitio a las acciones al pasar el mouse o al enfocarlas. */}
      <span className="max-w-[45%] shrink-0 truncate rounded-md bg-surface-2 px-2 py-0.5 text-[11.5px] text-muted group-focus-within/link:hidden group-hover/link:hidden">
        {hostOf(item.url)}
      </span>
      <div className="flex w-0 shrink-0 overflow-hidden group-focus-within/link:w-auto group-hover/link:w-auto">
        <button type="button" title="Renombrar" onClick={() => setEditing(true)} className="grid size-5 place-items-center rounded text-muted hover:text-fg">
          <Pencil size={12} />
        </button>
        <button type="button" title="Quitar" onClick={onRemove} className="grid size-5 place-items-center rounded text-muted hover:text-red-500">
          <X size={13} />
        </button>
      </div>
    </div>
  );
}
