"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

// Dev-only bridge: inside El Estudio's preview iframe, refresh in place on
// request and report navigation upward. Renders nothing; does nothing when
// the page is not framed.
export function EstudioBridge() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (window.parent === window) return;
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if ((event.data as { type?: string } | null)?.type === "estudio:refresh") {
        router.refresh();
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [router]);

  useEffect(() => {
    if (window.parent === window) return;
    window.parent.postMessage(
      { type: "estudio:pathname", path: pathname },
      window.location.origin,
    );
  }, [pathname]);

  return null;
}
