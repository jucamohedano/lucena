"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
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
import type { CatalogProduct } from "@/lib/checkout";

const STORAGE_KEY = "lucena-cesta";

type CestaContextValue = {
  cesta: Cesta;
  panelOpen: boolean;
  catalog: CatalogProduct[];
  estuchePriceCents: number;
  addProductToCesta: (slug: string, quantity: number) => void;
  addEstucheToCesta: (mix: Record<string, number>) => void;
  removeLineAt: (index: number) => void;
  setQuantityAt: (index: number, quantity: number) => void;
  clearCesta: () => void;
  openPanel: () => void;
  closePanel: () => void;
};

const CestaContext = createContext<CestaContextValue | null>(null);

export function CestaProvider({
  children,
  catalog,
  estuchePriceCents,
}: {
  children: ReactNode;
  catalog: CatalogProduct[];
  estuchePriceCents: number;
}) {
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

  // Stable action identities: state setters (setCesta/setPanelOpen) are
  // guaranteed stable by React, so these callbacks never change identity
  // across renders — safe for consumers to depend on in effect arrays.
  const addProductToCesta = useCallback((slug: string, quantity: number) => {
    setCesta((current) => addProduct(current, slug, quantity));
    setPanelOpen(true);
  }, []);

  const addEstucheToCesta = useCallback((mix: Record<string, number>) => {
    setCesta((current) => addEstuche(current, mix));
    setPanelOpen(true);
  }, []);

  const removeLineAt = useCallback((index: number) => {
    setCesta((current) => removeLine(current, index));
  }, []);

  const setQuantityAt = useCallback((index: number, quantity: number) => {
    setCesta((current) => setQuantity(current, index, quantity));
  }, []);

  const clearCesta = useCallback(() => {
    setCesta(emptyCesta());
  }, []);

  const openPanel = useCallback(() => {
    setPanelOpen(true);
  }, []);

  const closePanel = useCallback(() => {
    setPanelOpen(false);
  }, []);

  const value = useMemo<CestaContextValue>(
    () => ({
      cesta,
      panelOpen,
      catalog,
      estuchePriceCents,
      addProductToCesta,
      addEstucheToCesta,
      removeLineAt,
      setQuantityAt,
      clearCesta,
      openPanel,
      closePanel,
    }),
    [
      cesta,
      panelOpen,
      catalog,
      estuchePriceCents,
      addProductToCesta,
      addEstucheToCesta,
      removeLineAt,
      setQuantityAt,
      clearCesta,
      openPanel,
      closePanel,
    ]
  );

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
