declare module 'cloudflare:workers' {
  export const env: Record<string, unknown>;
  export function waitUntil(promise: Promise<unknown>): void;
}

interface MessageBatch<Body = unknown> {
  readonly queue: string;
  readonly messages: ReadonlyArray<{
    readonly id: string;
    readonly body: Body;
    readonly attempts: number;
    ack(): void;
    retry(options?: { delaySeconds?: number }): void;
  }>;
}
