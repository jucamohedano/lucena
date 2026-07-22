"use client";

import { useEffect } from "react";
import { useCesta } from "@/components/CestaProvider";

export default function ClearCestaOnMount() {
  const { clearCesta } = useCesta();

  useEffect(() => {
    clearCesta();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run exactly once on mount to clear the basket after checkout; clearCesta identity is not relevant here
  }, []);

  return null;
}
