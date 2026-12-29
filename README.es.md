[English](README.md) · **Español**

<p align="center">
  <img src="public/icon-192.png" alt="Logo de LumeNotes" width="128" height="128">
</p>

<h1 align="center">LumeNotes</h1>

<p align="center">
  Un espacio de trabajo híbrido y local-first: lienzo libre, páginas y diagramas de flujo en un mismo sitio, con estética <em>Tactile Workspace</em>.
</p>

<p align="center">
  <a href="https://lumenotes-nine.vercel.app/"><strong>🚀 Demo en vivo: lumenotes-nine.vercel.app</strong></a><br>
  Desplegada en Vercel. Sin cuenta: tus notas se quedan en tu navegador.
</p>

## Demo

[![Demo de LumeNotes](docs/demo.gif)](docs/demo.mp4)

▶ [Ver el video en calidad completa (MP4, 43 s)](docs/demo.mp4)

## Características

### Secciones y navegación

- **Tantas secciones como necesites**: cada una es un lienzo o un diagrama de flujo, con su nombre e icono.
- **Dock flotante** que se ancla a cualquiera de los cuatro bordes (arriba, abajo, izquierda, derecha) y adapta su orientación.
- Dock **compacto o expandido**, con auto-ocultar, expandir al pasar el mouse y estilos glass, sólido o minimalista.
- **Paleta de comandos** (`Ctrl/Cmd + K`) para saltar entre secciones y ejecutar acciones.
- **Duplicar como plantilla**: copia la estructura de una sección con las tareas desmarcadas y las tablas vacías.

### Modos Lienzo y Página

- **Lienzo**: arrastra y redimensiona bloques libremente, con ajuste a la rejilla, zoom del 50 al 150 % y bloqueo del diseño.
- **Página**: los mismos bloques como documento vertical, ordenados según su posición en el lienzo.

### Bloques

| Bloque | Qué hace |
|---|---|
| **Enlaces** (Quick Links) | Enlaces con favicon, nombre y dominio |
| **Tareas** (Tasks) | Checklist con progreso y etiquetas de prioridad Alta / Media |
| **Nota** (Notes) | Texto enriquecido, seis colores y vínculos internos: escribe `[[` para enlazar otra sección |
| **Tabla / Kanban** | Base de datos ligera con estado, etiqueta de color, enlace y nota; arrastra tarjetas entre columnas |
| **Flujo** | Miniatura en vivo de un diagrama; doble clic para abrirlo |
| **Título** y **Grupo** | Encabezados, y contenedores que mueven sus bloques con ellos |

### Diagramas de flujo

- Nodos de inicio/fin, acción, decisión y nota, sobre `@xyflow/react`.
- Conectores ortogonales que se recalculan al mover los nodos. Las salidas de una decisión se etiquetan *Sí* / *No* automáticamente.
- Interruptor **Simple / Dev**: oculta o muestra los subtítulos técnicos y las notas.

### Datos y apariencia

- **Local-first**: todo se guarda en el `localStorage` del navegador. Sin cuenta ni servidor.
- Exportación e importación del espacio completo en **JSON**.
- Exportación de cada sección a **Markdown**. Los flujos salen como diagramas Mermaid.
- Temas **claro, oscuro y del sistema**, con seis colores de acento.

### Seguridad

- Los enlaces solo abren direcciones `http` y `https`; esquemas como `javascript:` se neutralizan.
- El JSON importado y los datos guardados se validan campo por campo antes de usarse.
- El HTML de las notas se sanitiza, y el texto del usuario se escapa al exportar a Markdown.
- Si un favicon no carga, se muestra un icono local.

## Atajos

| Atajo | Acción |
|---|---|
| `Ctrl/Cmd + K` | Paleta de comandos |
| `Ctrl/Cmd + ,` | Configuración |
| `/` o doble clic en el lienzo | Insertar un bloque |
| `Ctrl/Cmd + D` | Duplicar el bloque seleccionado |
| `Supr` | Eliminar el bloque seleccionado |
| `Esc` | Quitar la selección |

## Stack tecnológico

| Área | Tecnología |
|---|---|
| Framework | [Next.js 16](https://nextjs.org) (App Router) y React 19 |
| Lenguaje | TypeScript 5 |
| Estilos | Tailwind CSS 4 |
| Estado | Zustand 5 con `persist` sobre `localStorage` |
| Diagramas | `@xyflow/react` 13 |
| Arrastrar y redimensionar | `react-rnd` (lienzo), `@dnd-kit` (orden de secciones) |
| Iconos | `lucide-react` |

## Estructura del proyecto

```
app/                 Layout, página y estilos globales
components/
  blocks/            Un componente por tipo de bloque
  flow/              Editor de diagramas, nodos y conectores
  settings/          Ventana de Configuración
  Canvas.tsx         Lienzo libre
  PageView.tsx       Modo Página
  Pill.tsx           Dock de navegación
  Topbar.tsx         Barra del espacio
  CommandPalette.tsx Paleta Ctrl/Cmd + K
lib/
  types.ts           Modelo de datos (JSON plano)
  store.ts           Estado, persistencia, validación y JSON
  defaults.ts        Ajustes por defecto y espacio de ejemplo
  markdown.ts        Exportación a Markdown y Mermaid
public/              Logo, favicons y web manifest
docs/                Video y GIF de la demo
```

## Instalación y ejecución local

Requiere Node.js 20.9 o posterior.

```bash
git clone https://github.com/DennisRom001/LumeNotes.git
cd LumeNotes
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

Para compilar y ejecutar la versión de producción:

```bash
npm run build
npm start
```

## Despliegue

### Vercel

La app está desplegada en Vercel, en [lumenotes-nine.vercel.app](https://lumenotes-nine.vercel.app/). Para desplegar tu propia copia:

1. Sube el repositorio a GitHub.
2. En [Vercel](https://vercel.com/new), importa el repositorio.
3. Pulsa **Deploy**. Next.js se detecta solo y no hacen falta variables de entorno.

### GitHub Pages

La app se puede exportar como sitio estático. En `next.config.ts`, añade el nombre de tu repositorio:

```ts
const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: "export",
  basePath: "/LumeNotes",
};
```

Después compila y publica la carpeta `out/`:

```bash
npm run build
touch out/.nojekyll
npx gh-pages -d out --dotfiles
```

Por último, elige la rama `gh-pages` en **Settings → Pages**. Con `output: "export"`, `npm start` deja de aplicar: sirve `out/` con cualquier servidor estático.

## Privacidad y almacenamiento local

- Tu contenido se guarda **solo en el navegador que usas**, bajo la clave `lumenotes:workspace`. No se sincroniza entre dispositivos ni navegadores.
- **Si borras los datos del sitio, pierdes tu espacio.** Exporta una copia de vez en cuando.
- Los navegadores limitan `localStorage`, normalmente a unos 5 MB por sitio.
- Los datos no van cifrados: no guardes contraseñas ni otros secretos.
- Para mostrar los favicons, el navegador los pide al servicio de Google, que así conoce **los dominios de tus enlaces**. Como en cualquier petición web, Google también ve tu dirección IP. Tus notas y los enlaces completos no se envían.

**Para pasar tus datos a otro dispositivo o dirección:**

1. Abre **Configuración → Datos → Exportar JSON**.
2. En el otro dispositivo, ve a la misma pestaña y elige **Importar JSON**.

Importar **reemplaza** el espacio actual; no combina los dos.

## Créditos / Código abierto

LumeNotes se apoya en estos proyectos de código abierto, cada uno con su propia licencia:

- [React](https://react.dev) y [Next.js](https://nextjs.org): interfaz y framework
- [React Flow](https://reactflow.dev) (`@xyflow/react`): diagramas de flujo
- [react-rnd](https://github.com/bokuweb/react-rnd) y [dnd kit](https://dndkit.com): mover, redimensionar y reordenar
- [Zustand](https://zustand.docs.pmnd.rs): estado y persistencia local
- [Tailwind CSS](https://tailwindcss.com): estilos
- [Lucide](https://lucide.dev): iconos

## Licencia

LumeNotes se distribuye bajo la [Licencia MIT](LICENSE).
