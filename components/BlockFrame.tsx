"use client";

import {
  Bold, Copy, GripVertical, Italic, List, ListOrdered, Square, StickyNote, Trash2, Underline,
} from "lucide-react";
import { useStore } from "@/lib/store";
import type { Block, PaperColor } from "@/lib/types";
import { cx } from "@/lib/utils";
import DatabaseBlock from "./blocks/DatabaseBlock";
import FlowBlock, { FlowSelect } from "./blocks/FlowBlock";
import GroupBlock from "./blocks/GroupBlock";
import HeadingBlock from "./blocks/HeadingBlock";
import LinksBlock from "./blocks/LinksBlock";
import NoteBlock from "./blocks/NoteBlock";
import TodoBlock from "./blocks/TodoBlock";

const RING_RADIUS: Partial<Record<Block["type"], string>> = { group: "rounded-[26px]", heading: "rounded-xl" };

const PAPER_COLORS: PaperColor[] = ["yellow", "pink", "blue", "green", "purple", "gray"];

export default function BlockFrame({ block, selected }: { block: Block; selected: boolean }) {
  return (
    <div className="relative h-full w-full" data-block-id={block.id}>
      {selected && <Toolbar block={block} />}
      {block.type === "heading" && <HeadingBlock block={block} />}
      {block.type === "note" && <NoteBlock block={block} />}
      {block.type === "links" && <LinksBlock block={block} />}
      {block.type === "todo" && <TodoBlock block={block} />}
      {block.type === "group" && <GroupBlock block={block} />}
      {block.type === "database" && <DatabaseBlock block={block} />}
      {block.type === "flow" && <FlowBlock block={block} />}
      {selected && (
        <div
          className={cx(
            "pointer-events-none absolute -inset-[3px] ring-2 ring-accent/55",
            RING_RADIUS[block.type] ?? "rounded-[15px]",
          )}
        />
      )}
    </div>
  );
}

function ToolButton({
  title, onClick, active, children,
}: { title: string; onClick: () => void; active?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      title={title}
      // Evita que el editor pierda la selección al pulsar un botón de formato.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cx(
        "grid size-7 place-items-center rounded-lg transition-colors",
        active ? "bg-accent-soft text-accent" : "text-muted hover:bg-surface-2 hover:text-fg",
      )}
    >
      {children}
    </button>
  );
}

const Sep = () => <span className="mx-0.5 h-4 w-px bg-line" />;

function ColorDots({ value, onChange }: { value: PaperColor; onChange: (c: PaperColor) => void }) {
  return (
    <div className="flex items-center gap-1 px-1">
      {PAPER_COLORS.map((c) => (
        <button
          key={c}
          type="button"
          title={c}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onChange(c)}
          className={cx(
            `paper-${c} size-4 rounded-full border transition-transform hover:scale-110`,
            value === c ? "ring-2 ring-accent ring-offset-1 ring-offset-surface" : "",
          )}
          style={{ background: "var(--paper)", borderColor: "color-mix(in oklab, var(--tint) 45%, transparent)" }}
        />
      ))}
    </div>
  );
}

function Toolbar({ block }: { block: Block }) {
  const { updateBlockData, duplicateBlock, removeBlock } = useStore.getState();
  const exec = (cmd: string) => document.execCommand(cmd);

  return (
    <div
      className="anim-pop absolute -top-11 left-0 z-10 flex items-center gap-0.5 whitespace-nowrap rounded-xl border border-line bg-surface p-1 shadow-[var(--shadow)]"
      onDoubleClick={(e) => e.stopPropagation()}
    >
      <span title="Arrastrar" className="grid size-7 cursor-grab place-items-center text-muted active:cursor-grabbing">
        <GripVertical size={15} />
      </span>
      <Sep />

      {block.type === "heading" &&
        ([1, 2, 3] as const).map((lvl) => (
          <ToolButton
            key={lvl}
            title={`Título ${lvl}`}
            active={block.data.level === lvl}
            onClick={() => updateBlockData(block.id, { level: lvl })}
          >
            <span className="text-[11px] font-semibold">H{lvl}</span>
          </ToolButton>
        ))}

      {block.type === "note" && (
        <>
          <ToolButton title="Negrita (Ctrl+B)" onClick={() => exec("bold")}><Bold size={14} /></ToolButton>
          <ToolButton title="Cursiva (Ctrl+I)" onClick={() => exec("italic")}><Italic size={14} /></ToolButton>
          <ToolButton title="Subrayado (Ctrl+U)" onClick={() => exec("underline")}><Underline size={14} /></ToolButton>
          <ToolButton title="Lista" onClick={() => exec("insertUnorderedList")}><List size={14} /></ToolButton>
          <ToolButton title="Lista numerada" onClick={() => exec("insertOrderedList")}><ListOrdered size={14} /></ToolButton>
          <Sep />
          <ToolButton
            title={block.data.variant === "postit" ? "Cambiar a tarjeta" : "Cambiar a post-it"}
            onClick={() => updateBlockData(block.id, { variant: block.data.variant === "postit" ? "card" : "postit" })}
          >
            {block.data.variant === "postit" ? <Square size={14} /> : <StickyNote size={14} />}
          </ToolButton>
          <ColorDots value={block.data.color} onChange={(color) => updateBlockData(block.id, { color })} />
        </>
      )}

      {block.type === "group" && <ColorDots value={block.data.color} onChange={(color) => updateBlockData(block.id, { color })} />}

      {block.type === "flow" && <FlowSelect block={block} />}

      {(block.type === "note" || block.type === "group" || block.type === "flow") && <Sep />}
      <ToolButton title="Duplicar (Ctrl+D)" onClick={() => duplicateBlock(block.id)}><Copy size={14} /></ToolButton>
      <ToolButton title="Eliminar (Supr)" onClick={() => removeBlock(block.id)}><Trash2 size={14} /></ToolButton>
    </div>
  );
}
