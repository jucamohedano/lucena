import { makeRouteHandler } from "@keystatic/next/route-handler";
import keystaticConfig from "../../../../../keystatic.config";

const { GET: devGET, POST: devPOST } = makeRouteHandler({
  config: keystaticConfig,
});

// Local-mode admin is dev-only; remove this guard when GitHub mode lands.
export const GET: typeof devGET =
  process.env.NODE_ENV !== "development"
    ? async () => new Response(null, { status: 404 })
    : devGET;

export const POST: typeof devPOST =
  process.env.NODE_ENV !== "development"
    ? async () => new Response(null, { status: 404 })
    : devPOST;
