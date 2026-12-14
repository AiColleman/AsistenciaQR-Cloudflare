import { bindings, defineConfig, defineWorker, triggers } from "cf/config";

export default defineConfig({
  accountId: "5e02a205ae572073a80da505fd3338c3",
  worker: defineWorker({
    name: "asistencia-escolar-v3",
    entrypoint: "./src/worker.ts",
    compatibilityDate: "2026-12-07",
    compatibilityFlags: ["nodejs_compat", "fetch_redirect_error"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    observability: {
      enabled: true,
      redactQueryString: true,
      logs: {
        enabled: true,
        headSamplingRate: 0.25,
      },
      traces: {
        enabled: true,
        headSamplingRate: 0.05,
      },
    },
    triggers: [
      triggers.scheduled({ schedule: "* * * * *" }),
      triggers.queue({
        name: "asistenciaqr-cloudflare-reports",
        maxBatchSize: 5,
        maxBatchTimeout: 1,
        maxRetries: 3,
      }),
    ],
    env: {
      ASSETS: bindings.assets(),
      AI: bindings.ai(),
      AI_ANALYSIS_ENABLED: bindings.text("true"),
      AI_GATEWAY_ID: bindings.text("default"),
      HYPERDRIVE: bindings.hyperdrive({ id: "1f872b74bb1b422c8aaf50c9babbe0e7" }),
      REPORTS_BUCKET: bindings.r2({ name: "asistenciaqr-cloudflare-demo-reports" }),
      PHOTOS_BUCKET: bindings.r2({ name: "asistenciaqr-cloudflare-demo-photos" }),
      REPORTS_QUEUE: bindings.queue({ name: "asistenciaqr-cloudflare-reports" }),
      APP_URL: bindings.text("https://demo.controldeasistenciampb.art"),
      SESSION_SECRET: bindings.secret(),
      IDENTITY_MAIL_ENABLED: bindings.text("true"),
      IDENTITY_MAIL_PROVIDER: bindings.text("brevo"),
      STAFF_INVITATION_MAIL_ENABLED: bindings.text("true"),
      BREVO_FROM: bindings.text("invitaciones@controldeasistenciampb.art"),
      BREVO_API_KEY: bindings.secret(),
      IDENTITY_MAIL_KEY: bindings.secret(),
      TELEGRAM_NOTIFICATIONS_ENABLED: bindings.text("true"),
      TELEGRAM_BOT_USERNAME: bindings.text("controlaistenciacloudflare_bot"),
      TELEGRAM_DELIVERY_ENABLED_FROM: bindings.text("2026-12-08T00:56:46.374Z"),
      TELEGRAM_BOT_TOKEN: bindings.secret(),
      TELEGRAM_WEBHOOK_SECRET: bindings.secret(),
    },
  }),
});
