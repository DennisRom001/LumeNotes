"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import type { BlockOf } from "@/lib/types";
import { cx } from "@/lib/utils";

const SIZES = {
  1: "text-[2rem] font-semibold tracking-tight",
  2: "text-[1.5rem] font-semibold tracking-tight",
  3: "text-[1.15rem] font-semibold",
} as const;

export default function HeadingBlock({ block }: { block: BlockOf<"heading"> }) {
  const updateBlockData = useStore((s) => s.updateBlockData);
  const [editing, setEditing] = useState(() => useStore.getState().lastAddedId === block.id && !block.data.text);
  const { text, level } = block.data;

  return (
    <div
      className="flex h-full w-full cursor-grab items-center rounded-xl px-2 active:cursor-grabbing"
      onDoubleClick={(e) => {
        e.stopPropagation();
        setEditing(true);
      }}
    >
      {editing ? (
        <input
          autoFocus
          defaultValue={text}
          placeholder="Escribe un título"
          onBlur={(e) => {
            updateBlockData(block.id, { text: e.target.value });
            setEditing(false);
          }}
          onKeyDown={(e) => (e.key === "Enter" || e.key === "Escape") && e.currentTarget.blur()}
          className={cx(SIZES[level], "w-full bg-transparent outline-none placeholder:text-muted/50")}
        />
      ) : (
        <div title="Doble clic para editar" className={cx(SIZES[level], "truncate", !text && "text-muted/50")}>
          {text || "Escribe un título"}
        </div>
      )}
    </div>
  );
}
