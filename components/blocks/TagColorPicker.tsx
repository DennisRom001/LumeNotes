"use client";

import { useEffect, useRef } from "react";
import { Check, Pipette } from "lucide-react";
import type { TagColor } from "@/lib/types";
import { isPaperColor } from "@/lib/utils";
import Popover from "../Popover";

// Los seis colores con nombre son los de siempre (.paper-*); el resto se guarda en hexadecimal.
const PALETTE: { value: TagColor; hex: string; label: string }[] = [
  { value: "#d9483b", hex: "#d9483b", label: "Rojo" },
  { value: "#ee7d68", hex: "#ee7d68", label: "Coral" },
  { value: "#e0732a", hex: "#e0732a", label: "Naranja" },
  { value: "yellow", hex: "#d99a1c", label: "Ámbar" },
  { value: "#e3c62f", hex: "#e3c62f", label: "Amarillo" },
  { value: "#9dbb35", hex: "#9dbb35", label: "Lima" },
  { value: "#5a9e3a", hex: "#5a9e3a", label: "Hierba" },
  { value: "green", hex: "#2e9e6b", label: "Verde" },
  { value: "#1f6248", hex: "#1f6248", label: "Bosque" },
  { value: "#7cc9a5", hex: "#7cc9a5", label: "Menta" },
  { value: "#1c9c98", hex: "#1c9c98", label: "Turquesa" },
  { value: "#2fb3d4", hex: "#2fb3d4", label: "Cian" },
  { value: "#86b9e8", hex: "#86b9e8", label: "Cielo" },
  { value: "blue", hex: "#3a7bbf", label: "Azul" },
  { value: "#26457a", hex: "#26457a", label: "Marino" },
  { value: "#5560d8", hex: "#5560d8", label: "Índigo" },
  { value: "purple", hex: "#8c64d6", label: "Violeta" },
  { value: "#c3a4ec", hex: "#c3a4ec", label: "Lavanda" },
  { value: "#b945b5", hex: "#b945b5", label: "Magenta" },
  { value: "pink", hex: "#d9587f", label: "Rosa" },
  { value: "#f2a5bd", hex: "#f2a5bd", label: "Rosa claro" },
  { value: "#8b2f4a", hex: "#8b2f4a", label: "Vino" },
  { value: "#8d5f41", hex: "#8d5f41", label: "Marrón" },
  { value: "gray", hex: "#85847b", label: "Gris" },
];

export default function TagColorPicker({
  anchor, value, onChange, onClose,
}: { anchor: HTMLElement; value: TagColor; onChange: (c: TagColor) => void; onClose: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const custom = !isPaperColor(value) && !PALETTE.some((c) => c.value === value);
  const hex = PALETTE.find((c) => c.value === value)?.hex ?? value;

  // `onChange` de React salta con cada movimiento del selector del sistema (vista previa);
  // el evento nativo `change`, sólo al confirmar.
  useEffect(() => {
    const el = input.current;
    el?.addEventListener("change", onClose);
    return () => el?.removeEventListener("change", onClose);
  }, [onClose]);

  return (
    <Popover anchor={anchor} width={246} height={150} align="left" onClose={onClose} role="dialog" aria-label="Color de la etiqueta" className="overflow-auto p-2.5">
      <div className="grid grid-cols-8 gap-0.5">
        {PALETTE.map((c) => (
          <button
            key={c.value}
            type="button"
            title={c.label}
            aria-label={c.label}
            aria-pressed={c.value === value}
            onClick={() => {
              onChange(c.value);
              onClose();
              anchor.focus();
            }}
            className="group/dot grid h-[26px] place-items-center rounded-lg transition-colors hover:bg-surface-2"
          >
            <span className="grid size-[18px] place-items-center rounded-full text-white ring-1 ring-inset ring-black/10 transition-transform group-hover/dot:scale-110" style={{ background: c.hex }}>
              {c.value === value && <Check size={12} strokeWidth={3} className="drop-shadow-[0_0_1px_rgb(0_0_0/0.7)]" />}
            </span>
          </button>
        ))}
      </div>
      <label className="relative mt-2 flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-line px-2.5 text-[12.5px] text-muted transition-colors focus-within:border-accent hover:border-accent hover:text-fg">
        <Pipette size={14} className="shrink-0" /> Color personalizado
        <span className="ml-auto flex items-center gap-1.5 font-mono text-[11px]">
          {custom && value}
          <span className="size-4 rounded-full ring-1 ring-inset ring-black/10" style={{ background: hex }} />
        </span>
        <input ref={input} type="color" value={hex} onChange={(e) => onChange(e.target.value as TagColor)} aria-label="Color personalizado" className="absolute inset-0 size-full cursor-pointer opacity-0" />
      </label>
    </Popover>
  );
}
