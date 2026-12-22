"use client";

import { createContext, useContext } from "react";

interface FlowUI {
  showTech: boolean;
  editingId: string | null;
  setEditingId: (id: string | null) => void;
  connectSource: string | null;
}

export const FlowUIContext = createContext<FlowUI>({
  showTech: true,
  editingId: null,
  setEditingId: () => {},
  connectSource: null,
});

export const useFlowUI = () => useContext(FlowUIContext);
