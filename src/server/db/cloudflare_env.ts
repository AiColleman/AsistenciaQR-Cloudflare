export interface CloudflareAssetsFetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

export interface CloudflareHyperdriveBinding {
  connectionString: string;
}

export interface CloudflareRuntimeEnv {
  HYPERDRIVE?: CloudflareHyperdriveBinding;
  ASSETS?: CloudflareAssetsFetcher;
  [key: string]: unknown;
}

export function getCloudflareEnv(): CloudflareRuntimeEnv | undefined {
  return undefined;
}

export function scheduleBackgroundTask(_promise: Promise<unknown>): void {}
