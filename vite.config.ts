import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";

const workersEnvPath = path.resolve(import.meta.dirname, "src/server/db/cloudflare_env.workers.ts");
const sharpStubPath = path.resolve(import.meta.dirname, "src/server/db/sharp_workers_stub.ts");

function workersRuntimeShims(): Plugin {
  return {
    name: "asistencia-workers-runtime-shims",
    enforce: "pre",
    resolveId(source, importer) {
      const envName = this.environment?.name;
      if (envName !== "rsc" && envName !== "ssr") return null;
      if (source === "sharp") return sharpStubPath;
      if (
        (source === "./cloudflare_env.js" ||
          source === "./cloudflare_env" ||
          source === "../db/cloudflare_env.js" ||
          source === "../db/cloudflare_env") &&
        importer &&
        !importer.endsWith("cloudflare_env.workers.ts")
      ) {
        return workersEnvPath;
      }
      return null;
    },
  };
}

export default defineConfig({
  plugins: [
    workersRuntimeShims(),
    vinext(),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
});
