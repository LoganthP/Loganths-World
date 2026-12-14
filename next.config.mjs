import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

export default {
  // Hide the Next.js badge in development. Production builds never show it.
  devIndicators: false,
  // Pin the project root so a package-lock.json elsewhere on the machine is ignored.
  turbopack: { root: dirname(fileURLToPath(import.meta.url)) },
  allowedDevOrigins: ["127.0.0.1"],
};
