import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LumeNotes",
  applicationName: "LumeNotes",
  description: "Lienzo libre modular para organizar tu trabajo",
  // Rutas relativas: Next no antepone `basePath` a los archivos de public/ (p. ej. en GitHub Pages).
  manifest: "site.webmanifest",
  icons: {
    icon: [
      { url: "favicon.ico", sizes: "16x16 32x32 48x48" },
      { url: "favicon-16x16.png", type: "image/png", sizes: "16x16" },
      { url: "favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { url: "icon-192.png", type: "image/png", sizes: "192x192" },
    ],
    apple: { url: "apple-touch-icon.png", sizes: "180x180" },
  },
  appleWebApp: { title: "LumeNotes" },
};

// Aplica el tema antes de pintar para evitar el parpadeo claro/oscuro.
const themeScript = `(function(){try{var s=JSON.parse(localStorage.getItem('lumenotes:workspace')||'{}');var t=s&&s.state&&s.state.settings&&s.state.settings.theme;var d=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark');}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
