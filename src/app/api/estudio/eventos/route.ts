export const dynamic = "force-dynamic";

// Dev-only: streams a debounced event whenever content or images change,
// so El Estudio can refresh its preview the moment a save lands.
export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return new Response(null, { status: 404 });
  }

  const { watch } = await import("chokidar");
  const { join } = await import("node:path");

  const encoder = new TextEncoder();
  let cleanup = () => {};

  const stream = new ReadableStream({
    start(controller) {
      const send = (chunk: string) => {
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          cleanup(); // client went away mid-write
        }
      };

      const watcher = watch(
        [join(process.cwd(), "content"), join(process.cwd(), "public", "images")],
        { ignoreInitial: true },
      );
      let timer: ReturnType<typeof setTimeout> | null = null;
      watcher.on("all", () => {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => send("data: cambio\n\n"), 150);
      });

      const keepAlive = setInterval(() => send(": ping\n\n"), 25000);

      cleanup = () => {
        clearInterval(keepAlive);
        if (timer) clearTimeout(timer);
        void watcher.close();
      };

      send(": conectado\n\n");
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
