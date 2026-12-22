import type { LucideIcon } from "lucide-react";
import { cx } from "@/lib/utils";

// Franja superior de color. El tono sale de una clase `head-*`, o de `paper-*` en el contenedor (notas).
export default function BlockHeader({
  tone, icon: Icon, value, placeholder, onChange, children,
}: {
  tone?: string;
  icon: LucideIcon;
  value: string;
  placeholder: string;
  onChange: (v: string) => void;
  children?: React.ReactNode;
}) {
  return (
    <div className={cx("block-head flex h-11 shrink-0 cursor-grab items-center gap-2.5 px-4 active:cursor-grabbing", tone)}>
      <Icon size={17} className="shrink-0" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="min-w-12 max-w-full bg-transparent text-[15px] font-semibold outline-none [field-sizing:content] placeholder:text-current placeholder:opacity-60"
      />
      {children}
    </div>
  );
}
