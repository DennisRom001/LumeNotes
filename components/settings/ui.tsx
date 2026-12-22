"use client";

import type { LucideIcon } from "lucide-react";
import { cx } from "@/lib/utils";

export function Card({
  icon: Icon, title, description, children,
}: { icon: LucideIcon; title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="anim-fade-up rounded-2xl border border-line bg-surface p-5">
      <header className="mb-3 flex items-start gap-2.5">
        <Icon size={18} className="mt-0.5 shrink-0 text-muted" />
        <div>
          <h3 className="text-[15px] font-semibold">{title}</h3>
          {description && <p className="mt-0.5 text-[12.5px] text-muted">{description}</p>}
        </div>
      </header>
      <div className="space-y-1">{children}</div>
    </section>
  );
}

export function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-2">
      <div>
        <div className="text-[14px]">{label}</div>
        {hint && <div className="text-[12px] text-muted">{hint}</div>}
      </div>
      {children}
    </div>
  );
}

export function Segmented<T extends string | number>({
  value, options, onChange,
}: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex rounded-xl bg-surface-2 p-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          onClick={() => onChange(o.value)}
          className={cx(
            "rounded-lg px-3.5 py-1.5 text-[13px] transition-all duration-200",
            o.value === value ? "bg-surface font-medium text-fg shadow-[0_1px_3px_rgb(0_0_0/0.1)]" : "text-muted hover:text-fg",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      // w-11 (44px) − p-0.5 a cada lado = 40px útiles; thumb de 20px → recorrido exacto de 20px (translate-x-5).
      className={cx(
        "box-border flex h-6 w-11 shrink-0 items-center overflow-hidden rounded-full p-0.5 transition-colors duration-200",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        checked ? "bg-accent" : "bg-zinc-300 dark:bg-zinc-600",
      )}
    >
      <span
        className={cx(
          "pointer-events-none block size-5 shrink-0 rounded-full bg-white shadow-sm transition-transform duration-200 ease-out",
          checked ? "translate-x-5" : "translate-x-0",
        )}
      />
    </button>
  );
}
