"use client";

import { CodeXml, Download, ExternalLink, Globe, HardDrive, Info, LockOpen, ShieldCheck, type LucideIcon } from "lucide-react";
import { STORAGE_KEY } from "@/lib/store";
import { Card, Row } from "./ui";

const REPO = "https://github.com/DennisRom001/LumeNotes";
const BUTTON = "flex h-9 items-center gap-2 rounded-xl border border-line bg-surface px-3.5 text-[13px] font-medium transition hover:bg-surface-2";

function Point({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3 py-2">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent">
        <Icon size={15} />
      </span>
      <div className="min-w-0">
        <p className="text-[14px]">{title}</p>
        <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{children}</p>
      </div>
    </li>
  );
}

export default function PrivacyPanel({ onOpenData }: { onOpenData: () => void }) {
  return (
    <>
      <Card icon={ShieldCheck} title="Privacidad" description="Qué pasa con lo que escribes en LumeNotes.">
        <ul>
          <Point icon={HardDrive} title="Todo se guarda en tu navegador">
            Tus notas, flujos y ajustes se guardan 100 % en local (<code className="break-all">localStorage</code>, clave{" "}
            <code className="break-all">{STORAGE_KEY}</code>). No se envían a ningún servidor propio ni se sincronizan entre dispositivos.
          </Point>
          <Point icon={Download} title="Haz copias de seguridad">
            Si borras los datos del navegador, pierdes tu espacio de trabajo. Exporta un respaldo JSON de vez en cuando.
          </Point>
          <Point icon={LockOpen} title="Los datos no están cifrados">No guardes contraseñas ni otros secretos.</Point>
          <Point icon={Globe} title="Iconos de los enlaces">
            Tu navegador los pide al servicio de favicons de Google. De tus datos, solo se envía el dominio de esos enlaces; como en cualquier
            petición web, Google también ve tu dirección IP.
          </Point>
        </ul>
        <button type="button" onClick={onOpenData} className={`${BUTTON} mt-2`}>
          <Download size={15} /> Ir a Datos para exportar
        </button>
      </Card>

      <Card icon={Info} title="Acerca de LumeNotes" description="Proyecto de código abierto de DennisRom001.">
        <Row label="Código fuente" hint="github.com/DennisRom001/LumeNotes">
          <a href={REPO} target="_blank" rel="noopener noreferrer" className={BUTTON}>
            <CodeXml size={15} /> Ver en GitHub
          </a>
        </Row>
        <Row label="Licencia MIT" hint="Puedes usarlo, modificarlo y compartirlo conservando el aviso de licencia">
          <a href={`${REPO}/blob/main/LICENSE`} target="_blank" rel="noopener noreferrer" className={BUTTON}>
            <ExternalLink size={15} /> Ver licencia
          </a>
        </Row>
      </Card>
    </>
  );
}
