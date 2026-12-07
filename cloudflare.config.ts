import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  accountId: "5e02a205ae572073a80da505fd3338c3",
  worker: defineWorker({
    name: "asistencia-escolar-v3",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-07",
    compatibilityFlags: ["nodejs_compat"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    observability: {
      enabled: true,
    },
    env: {
      ASSETS: bindings.assets(),
      HYPERDRIVE: bindings.hyperdrive({ id: "1f872b74bb1b422c8aaf50c9babbe0e7" }),
      APP_URL: bindings.text("https://asistencia-escolar-v3.jose-yaranga.workers.dev"),
      SESSION_SECRET: bindings.secret(),
    },
  }),
});
