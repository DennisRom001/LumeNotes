"use client";

import dynamic from "next/dynamic";

// La app vive 100% en el cliente (localStorage), así que se omite el SSR.
const App = dynamic(() => import("@/components/App"), { ssr: false });

export default function Page() {
  return <App />;
}
