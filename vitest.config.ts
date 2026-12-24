import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));
export default defineConfig({
  resolve: { alias: { "@": at("./src"), "#data": at("./data"), "server-only": at("./tests/empty.ts") } },
  test: { include: ["tests/unit/**/*.test.ts"] },
});
