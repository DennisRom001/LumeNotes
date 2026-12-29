"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check, Database, Download, Grid3x3, HardDrive, LayoutList, Monitor, Moon, Palette, PanelLeft, RotateCcw, Sun,
  ShieldCheck, Upload, X, FileDown, type LucideIcon,
} from "lucide-react";
import { ACCENTS } from "@/lib/defaults";
import { exportWorkspace, parseWorkspace, STORAGE_KEY, useStore } from "@/lib/store";
import type { AccentColor, CanvasBg, Section, Settings, ThemeMode } from "@/lib/types";
import { exportSectionMarkdown } from "@/lib/markdown";
import { cx } from "@/lib/utils";
import PrivacyPanel from "./PrivacyPanel";
import SectionsPanel from "./SectionsPanel";
import { Card, Row, Segmented, Toggle } from "./ui";

type Tab = "sections" | "appearance" | "pill" | "canvas" | "data" | "privacy";

const TABS: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: "sections", label: "Secciones", icon: LayoutList },
  { id: "appearance", label: "Apariencia", icon: Palette },
  { id: "pill", label: "Barra de navegación", icon: PanelLeft },
  { id: "canvas", label: "Lienzo", icon: Grid3x3 },
  { id: "data", label: "Datos", icon: Database },
  { id: "privacy", label: "Privacidad y Acerca de", icon: ShieldCheck },
];

export default function SettingsModal({ onClose }: { onClose: () => void }) {
  const store = useStore.getState();
  const [tab, setTab] = useState<Tab>("sections");
  const [settings, setDraftSettings] = useState<Settings>(() => ({ ...store.settings }));
  const [sections, setSections] = useState<Section[]>(() => store.sections);
  const [closing, setClosing] = useState(false);

  // Vista previa en vivo de la apariencia mientras se edita.
  useEffect(() => {
    useStore.getState().setPreview(settings);
  }, [settings]);

  const close = (save: boolean) => {
    const st = useStore.getState();
    if (save) {
      st.setSettings(settings);
      st.replaceSections(sections);
    }
    st.setPreview(null);
    setClosing(true);
    setTimeout(onClose, 140);
  };

  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const set = (p: Partial<Settings>) => setDraftSettings((s) => ({ ...s, ...p }));
  const dirty = JSON.stringify(settings) !== JSON.stringify(store.settings) || sections !== store.sections;

  return (
    <div
      data-modal
      className={cx("fixed inset-0 z-[9000] grid place-items-center p-4", closing ? "opacity-0 transition-opacity duration-150" : "anim-fade")}
    >
      <div className="absolute inset-0 bg-zinc-900/20 backdrop-blur-[6px] dark:bg-black/50" onMouseDown={() => close(false)} />

      <div
        role="dialog"
        data-popover-area
        aria-modal="true"
        aria-labelledby="settings-title"
        className="anim-pop relative flex h-[min(720px,90vh)] w-[min(940px,96vw)] flex-col overflow-hidden rounded-2xl border border-line bg-bg shadow-[var(--shadow-lg)]"
      >
        <header className="flex items-start justify-between border-b border-line bg-surface px-7 pb-5 pt-6">
          <div>
            <h2 id="settings-title" className="text-[1.35rem] font-semibold tracking-tight">Configuración</h2>
            <p className="mt-0.5 text-[14px] text-muted">Personaliza la interfaz de tu espacio de trabajo</p>
            <p className="mt-2 flex items-center gap-1.5 text-[12px] text-muted">
              <HardDrive size={12} /> Guardado localmente en este navegador
            </p>
          </div>
          <button
            type="button"
            aria-label="Cerrar"
            onClick={() => close(false)}
            className="grid size-8 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-fg"
          >
            <X size={18} />
          </button>
        </header>

        <div className="flex min-h-0 flex-1">
          <nav className="hidden w-56 shrink-0 flex-col gap-0.5 border-r border-line bg-surface/60 p-3 md:flex">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={cx(
                  "flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13.5px] transition-colors",
                  tab === id ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-surface-2 hover:text-fg",
                )}
              >
                <Icon size={16} /> {label}
              </button>
            ))}
          </nav>

          <div className="thin-scroll min-w-0 flex-1 overflow-y-auto p-6">
            <div className="thin-scroll -mx-6 mb-4 overflow-x-auto px-6 md:hidden">
              <Segmented value={tab} onChange={setTab} options={TABS.map((t) => ({ value: t.id, label: t.label.split(" ")[0] }))} />
            </div>
            <div key={tab} className="space-y-4">
              {tab === "sections" && <SectionsPanel sections={sections} onChange={setSections} />}
              {tab === "appearance" && <AppearancePanel settings={settings} set={set} />}
              {tab === "pill" && <PillPanel settings={settings} set={set} />}
              {tab === "canvas" && <CanvasPanel settings={settings} set={set} />}
              {tab === "data" && <DataPanel onDone={() => close(false)} />}
              {tab === "privacy" && <PrivacyPanel onOpenData={() => setTab("data")} />}
            </div>
          </div>
        </div>

        <footer data-popover-floor className="flex items-center justify-between gap-3 border-t border-line bg-surface px-7 py-4">
          <span className="text-[12.5px] text-muted">{dirty ? "Tienes cambios sin guardar" : "Sin cambios"}</span>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => close(false)}
              className="h-10 rounded-xl border border-line bg-surface px-4 text-[14px] font-medium transition hover:bg-surface-2"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => close(true)}
              className="h-10 rounded-xl bg-accent px-4 text-[14px] font-medium text-accent-fg shadow-sm transition hover:brightness-110 active:scale-[0.98]"
            >
              Guardar cambios
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

type PanelProps = { settings: Settings; set: (p: Partial<Settings>) => void };

function ThemeCard({ mode, current, onPick }: { mode: ThemeMode; current: ThemeMode; onPick: (m: ThemeMode) => void }) {
  const meta = {
    light: { label: "Modo claro", icon: Sun },
    dark: { label: "Modo oscuro", icon: Moon },
    system: { label: "Sistema", icon: Monitor },
  }[mode];
  const Icon = meta.icon;
  const active = mode === current;
  const Preview = ({ dark }: { dark: boolean }) => (
    <span className={cx("block h-10 w-14 shrink-0 rounded-lg border p-1.5", dark ? "border-zinc-700 bg-zinc-900" : "border-zinc-200 bg-white")}>
      <span className="flex gap-0.5">
        <span className="size-1 rounded-full bg-red-400" />
        <span className="size-1 rounded-full bg-amber-400" />
        <span className="size-1 rounded-full bg-green-400" />
      </span>
      <span className={cx("mt-1.5 block h-1 w-9 rounded-full", dark ? "bg-zinc-700" : "bg-zinc-200")} />
      <span className={cx("mt-1 block h-1 w-6 rounded-full", dark ? "bg-zinc-700" : "bg-zinc-200")} />
    </span>
  );
  return (
    <button
      type="button"
      onClick={() => onPick(mode)}
      className={cx(
        "relative flex items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-all",
        active ? "border-accent bg-accent-soft ring-1 ring-accent" : "border-line bg-surface hover:border-muted/40",
      )}
    >
      <span className="flex items-center gap-2.5 whitespace-nowrap text-[14px]">
        <Icon size={18} className="shrink-0" /> {meta.label}
      </span>
      {mode === "system" ? (
        <span className="flex overflow-hidden rounded-lg">
          <span className="w-8 overflow-hidden"><Preview dark={false} /></span>
          <span className="w-8 overflow-hidden [direction:rtl]"><Preview dark /></span>
        </span>
      ) : (
        <Preview dark={mode === "dark"} />
      )}
      {active && (
        <span className="anim-pop absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-accent text-accent-fg">
          <Check size={12} strokeWidth={3} />
        </span>
      )}
    </button>
  );
}

function AppearancePanel({ settings, set }: PanelProps) {
  return (
    <Card icon={Palette} title="Tema y apariencia">
      <div className="grid gap-3 pb-2 sm:grid-cols-3">
        {(["light", "dark", "system"] as const).map((m) => (
          <ThemeCard key={m} mode={m} current={settings.theme} onPick={(theme) => set({ theme })} />
        ))}
      </div>
      <Row label="Acento de color">
        <div className="flex gap-2.5">
          {(Object.keys(ACCENTS) as AccentColor[]).map((c) => (
            <button
              key={c}
              type="button"
              title={c}
              onClick={() => set({ accent: c })}
              className={cx(
                "size-8 rounded-[10px] transition-transform hover:scale-105",
                settings.accent === c && "ring-2 ring-offset-2 ring-offset-surface",
              )}
              style={{ background: ACCENTS[c], ["--tw-ring-color" as string]: ACCENTS[c] }}
            />
          ))}
        </div>
      </Row>
    </Card>
  );
}

function BgOption({ value, current, label, onPick }: { value: CanvasBg; current: CanvasBg; label: string; onPick: (v: CanvasBg) => void }) {
  return (
    <button
      type="button"
      onClick={() => onPick(value)}
      className={cx(
        "flex flex-col items-center gap-2 rounded-2xl border p-2.5 text-[13px] transition-all",
        value === current ? "border-accent ring-1 ring-accent" : "border-line hover:border-muted/40",
      )}
    >
      <span
        className={cx("block h-16 w-full rounded-xl border border-line bg-bg", value !== "plain" && `canvas-${value}`)}
        style={{ ["--grid-size" as string]: "12px" }}
      />
      {label}
    </button>
  );
}

function PillPanel({ settings, set }: PanelProps) {
  return (
    <Card icon={PanelLeft} title="Barra de navegación" description="Se ancla a cualquiera de los cuatro bordes y adapta su orientación.">
      <Row label="Estilo de la barra">
        <Segmented
          value={settings.pillStyle}
          onChange={(pillStyle) => set({ pillStyle })}
          options={[
            { value: "glass", label: "Glass" },
            { value: "solid", label: "Sólido" },
            { value: "minimal", label: "Minimalista" },
          ]}
        />
      </Row>
      {settings.pillStyle === "glass" && (
        <div className="anim-fade mb-1 grid gap-3 rounded-xl bg-surface-2/60 px-4 py-3 sm:grid-cols-2">
          <Slider label="Opacidad" value={settings.glassOpacity} min={10} max={100} unit="%" onChange={(glassOpacity) => set({ glassOpacity })} />
          <Slider label="Desenfoque" value={settings.glassBlur} min={0} max={40} unit="px" onChange={(glassBlur) => set({ glassBlur })} />
        </div>
      )}
      <Row label="Posición">
        <Segmented
          value={settings.pillPosition}
          onChange={(pillPosition) => set({ pillPosition })}
          options={[
            { value: "top", label: "Arriba" },
            { value: "bottom", label: "Abajo" },
            { value: "left", label: "Lateral izq." },
            { value: "right", label: "Lateral der." },
          ]}
        />
      </Row>
      <Row label="Modo de la barra" hint="Compacta muestra solo los iconos">
        <Segmented
          value={settings.pillMode}
          onChange={(pillMode) => set({ pillMode })}
          options={[
            { value: "icons", label: "Compacta" },
            { value: "expanded", label: "Expandida" },
          ]}
        />
      </Row>
      <div className="mt-1 border-t border-line pt-1">
        <Row label="Expandir al pasar el mouse" hint="Muestra las etiquetas en modo compacto">
          <Toggle
            label="Expandir al pasar el mouse"
            checked={settings.pillExpandOnHover}
            onChange={(pillExpandOnHover) => set({ pillExpandOnHover })}
          />
        </Row>
        <Row label="Auto-ocultar" hint="Se esconde y reaparece al acercar el cursor al borde">
          <Toggle label="Auto-ocultar" checked={settings.pillAutoHide} onChange={(pillAutoHide) => set({ pillAutoHide })} />
        </Row>
      </div>
    </Card>
  );
}

function CanvasPanel({ settings, set }: PanelProps) {
  return (
    <>
      <Card icon={Grid3x3} title="Cuadrícula y lienzo">
        <div className="grid grid-cols-3 gap-3 pb-2">
          <BgOption value="plain" current={settings.canvasBg} label="Liso" onPick={(canvasBg) => set({ canvasBg })} />
          <BgOption value="dots" current={settings.canvasBg} label="Puntos" onPick={(canvasBg) => set({ canvasBg })} />
          <BgOption value="lines" current={settings.canvasBg} label="Guías" onPick={(canvasBg) => set({ canvasBg })} />
        </div>
        <Row label="Ajustar a la cuadrícula" hint="Los bloques se alinean al mover y redimensionar">
          <Toggle label="Ajustar a la cuadrícula" checked={settings.snapToGrid} onChange={(snapToGrid) => set({ snapToGrid })} />
        </Row>
        <Row label="Tamaño de la cuadrícula">
          <Segmented
            value={settings.gridSize}
            onChange={(gridSize) => set({ gridSize })}
            options={[
              { value: 10, label: "10 px" },
              { value: 20, label: "20 px" },
              { value: 40, label: "40 px" },
            ]}
          />
        </Row>
        <Row label="Tamaño de fuente global">
          <Segmented
            value={settings.fontScale}
            onChange={(fontScale) => set({ fontScale })}
            options={[
              { value: "sm", label: "Pequeña" },
              { value: "md", label: "Normal" },
              { value: "lg", label: "Grande" },
            ]}
          />
        </Row>
      </Card>
    </>
  );
}

function Slider({
  label, value, min, max, unit, onChange,
}: { label: string; value: number; min: number; max: number; unit: string; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="flex justify-between text-[12.5px]">
        <span>{label}</span>
        <span className="tabular-nums text-muted">
          {value}
          {unit}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="lume-range mt-1.5 w-full"
      />
    </label>
  );
}

function MarkdownExport() {
  const sections = useStore((s) => s.sections);
  const activeId = useStore((s) => s.activeSectionId);
  const [id, setId] = useState(activeId);
  const sec = sections.find((s) => s.id === id) ?? sections[0];
  return (
    <Row label="Exportar sección a Markdown" hint="Notas, tareas y tablas en .md; los flujos como diagrama Mermaid">
      <div className="flex items-center gap-2">
        <select
          value={sec.id}
          onChange={(e) => setId(e.target.value)}
          className="h-9 max-w-44 rounded-xl border border-line bg-surface px-2.5 text-[13px] outline-none focus:border-accent"
        >
          {sections.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name || "Sin título"}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => exportSectionMarkdown(sec, sections)}
          className="flex h-9 items-center gap-2 rounded-xl border border-line bg-surface px-3.5 text-[13px] font-medium transition hover:bg-surface-2"
        >
          <FileDown size={15} /> Markdown
        </button>
      </div>
    </Row>
  );
}

function DataPanel({ onDone }: { onDone: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const sizeKb = ((localStorage.getItem(STORAGE_KEY)?.length ?? 0) / 1024).toFixed(1);
  const { sections } = useStore.getState();
  const blockCount = sections.reduce((n, s) => n + s.blocks.length, 0);

  const onFile = async (file: File) => {
    try {
      const ws = parseWorkspace(JSON.parse(await file.text()));
      if (!ws) throw new Error("invalid");
      const n = ws.sections.length;
      if (!window.confirm(`Esto reemplazará tu espacio actual por ${n} ${n === 1 ? "sección" : "secciones"} del archivo. ¿Continuar?`)) return;
      useStore.getState().importWorkspace(ws);
      onDone();
    } catch {
      setStatus({ ok: false, msg: "El archivo no es un backup válido de LumeNotes." });
    }
  };

  return (
    <Card icon={Database} title="Datos" description="Copia de seguridad local de todo tu espacio en formato JSON.">
      <div className="mb-2 grid grid-cols-3 gap-3">
        {[
          ["Secciones", sections.length],
          ["Bloques", blockCount],
          ["Almacenado", `${sizeKb} KB`],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-surface-2/70 px-3.5 py-3">
            <div className="text-[12px] text-muted">{k}</div>
            <div className="text-[18px] font-semibold tabular-nums">{v}</div>
          </div>
        ))}
      </div>
      <Row label="Exportar espacio" hint="Descarga un archivo .json con secciones, bloques y ajustes guardados">
        <button
          type="button"
          onClick={() => {
            exportWorkspace();
            setStatus({ ok: true, msg: "Backup descargado." });
          }}
          className="flex h-9 items-center gap-2 rounded-xl border border-line bg-surface px-3.5 text-[13px] font-medium transition hover:bg-surface-2"
        >
          <Download size={15} /> Exportar JSON
        </button>
      </Row>
      <Row label="Importar espacio" hint="Reemplaza el espacio actual por el de un backup">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex h-9 items-center gap-2 rounded-xl border border-line bg-surface px-3.5 text-[13px] font-medium transition hover:bg-surface-2"
        >
          <Upload size={15} /> Importar JSON
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onFile(f);
            e.target.value = "";
          }}
        />
      </Row>
      <MarkdownExport />
      <Row label="Restablecer" hint="Vuelve al espacio de ejemplo inicial">
        <button
          type="button"
          onClick={() => {
            if (window.confirm("Se borrarán todas tus secciones y bloques. Exporta un backup antes si lo necesitas. ¿Restablecer?")) {
              useStore.getState().resetWorkspace();
              onDone();
            }
          }}
          className="flex h-9 items-center gap-2 rounded-xl border border-line bg-surface px-3.5 text-[13px] font-medium text-red-500 transition hover:bg-red-500/10"
        >
          <RotateCcw size={15} /> Restablecer
        </button>
      </Row>
      {status && (
        <p className={cx("anim-fade pt-1 text-[12.5px]", status.ok ? "text-green-600" : "text-red-500")}>{status.msg}</p>
      )}
    </Card>
  );
}
