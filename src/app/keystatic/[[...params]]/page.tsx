import { KeystaticApp } from "./keystatic-app";

// GitHub mode: editors sign in with GitHub through the Keystatic app, so
// the admin page is safe to serve in production.
export default function KeystaticPage() {
  return <KeystaticApp />;
}
