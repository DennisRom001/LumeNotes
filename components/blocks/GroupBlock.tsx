"use client";

import { SquareDashed } from "lucide-react";
import { useActiveSection, useStore } from "@/lib/store";
import type { BlockOf } from "@/lib/types";
import { blockCount } from "@/lib/utils";

export default function GroupBlock({ block }: { block: BlockOf<"group"> }) {
  const updateBlockData = useStore((s) => s.updateBlockData);
  const section = useActiveSection();
  const children = section.blocks.filter((b) => b.parentId === block.id).length;

  return (
    <div className={`paper-${block.data.color} group-tint h-full w-full rounded-3xl border-[1.5px] border-dashed`}>
      <div className="flex cursor-grab items-center gap-2 px-5 pt-3.5 active:cursor-grabbing">
        <SquareDashed size={15} className="shrink-0" style={{ color: "var(--tint)" }} />
        <input
          value={block.data.title}
          onChange={(e) => updateBlockData(block.id, { title: e.target.value })}
          placeholder="Grupo"
          className="min-w-12 max-w-full bg-transparent text-[14px] font-semibold outline-none [field-sizing:content]"
        />
        <span className="text-[12px] text-muted">
          {children === 0 ? "Arrastra bloques aquí" : blockCount(children)}
        </span>
      </div>
    </div>
  );
}
