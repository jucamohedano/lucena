"use client";

import { useEffect } from "react";
import { useCesta } from "@/components/CestaProvider";

export default function ClearCestaOnMount() {
  const { clearCesta } = useCesta();

  useEffect(() => {
    clearCesta();
  }, [clearCesta]);

  return null;
}
