"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  addEstuche,
  addProduct,
  emptyCesta,
  parseStoredCesta,
  removeLine,
  setQuantity,
  type Cesta,
} from "@/lib/cesta";

const STORAGE_KEY = "lucena-cesta";

type CestaContextValue = {
  cesta: Cesta;
  panelOpen: boolean;
  addProductToCesta: (slug: string, quantity: number) => void;
  addEstucheToCesta: (mix: Record<string, number>) => void;
  removeLineAt: (index: number) => void;
  setQuantityAt: (index: number, quantity: number) => void;
  clearCesta: () => void;
  openPanel: () => void;
  closePanel: () => void;
};

const CestaContext = createContext<CestaContextValue | null>(null);

export function CestaProvider({ children }: { children: ReactNode }) {
  const [cesta, setCesta] = useState<Cesta>(emptyCesta());
  const [panelOpen, setPanelOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Read the stored basket after mount only, so the server-rendered markup
  // (always empty) matches the client's first render — then hydrate. This
  // is a one-time read from an external store (localStorage), not a
  // cascading update.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time localStorage hydration, required to avoid SSR mismatch
    setCesta(parseStoredCesta(window.localStorage.getItem(STORAGE_KEY)));
    setHydrated(true);
  }, []);

  // Persist every change, but never before hydration has read the
  // existing value — otherwise this would clobber storage with "empty"
  // on the very first render.
  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cesta));
  }, [cesta, hydrated]);

  const value: CestaContextValue = {
    cesta,
    panelOpen,
    addProductToCesta(slug, quantity) {
      setCesta((current) => addProduct(current, slug, quantity));
      setPanelOpen(true);
    },
    addEstucheToCesta(mix) {
      setCesta((current) => addEstuche(current, mix));
      setPanelOpen(true);
    },
    removeLineAt(index) {
      setCesta((current) => removeLine(current, index));
    },
    setQuantityAt(index, quantity) {
      setCesta((current) => setQuantity(current, index, quantity));
    },
    clearCesta() {
      setCesta(emptyCesta());
    },
    openPanel() {
      setPanelOpen(true);
    },
    closePanel() {
      setPanelOpen(false);
    },
  };

  return (
    <CestaContext.Provider value={value}>{children}</CestaContext.Provider>
  );
}

export function useCesta(): CestaContextValue {
  const ctx = useContext(CestaContext);
  if (!ctx) {
    throw new Error("useCesta must be used within a CestaProvider");
  }
  return ctx;
}
