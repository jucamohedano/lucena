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
    const stored = parseStoredCesta(window.localStorage.getItem(STORAGE_KEY));
    // Drop "ghost" lines that reference products no longer in the catalog
    // (removed/renamed since the basket was saved): producto lines by slug,
    // estuche lines if ANY slug in the mix is unknown. If anything was
    // dropped, persist the cleaned basket immediately so storage doesn't
    // keep resurrecting the ghost lines on the next load.
    const catalogSlugs = new Set(catalog.map((p) => p.slug));
    const cleanedLines = stored.lines.filter((line) => {
      if (line.kind === "producto") return catalogSlugs.has(line.slug);
      return Object.keys(line.mix).every((slug) => catalogSlugs.has(slug));
    });
    const cleaned: Cesta =
      cleanedLines.length === stored.lines.length
        ? stored
        : { v: 1, lines: cleanedLines };
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time localStorage hydration, required to avoid SSR mismatch
    setCesta(cleaned);
    if (cleaned !== stored) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
    }
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- catalog is provided once by the server and stable for the lifetime of this provider; this must run exactly once on mount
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
    // Also remove the storage key synchronously, not just the in-memory
    // state: on a fresh document load (e.g. the Stripe redirect to
    // /gracias), this can run BEFORE the hydration effect above, which
    // would otherwise read the old basket back out of localStorage and
    // restore it after this call. Clearing storage here means whichever
    // effect order occurs, hydration reads an empty basket.
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEY);
    }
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
