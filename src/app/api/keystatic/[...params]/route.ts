import { makeRouteHandler } from "@keystatic/next/route-handler";
import keystaticConfig from "../../../../../keystatic.config";

// GitHub mode: Keystatic authenticates editors through the GitHub App, so
// the route is safe to expose in production (auth is enforced upstream).
export const { GET, POST } = makeRouteHandler({
  config: keystaticConfig,
});
