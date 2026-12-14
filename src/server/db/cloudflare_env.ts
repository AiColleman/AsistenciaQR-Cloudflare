export interface CloudflareAssetsFetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

export interface CloudflareHyperdriveBinding {
  connectionString: string;
}

export interface CloudflareR2ObjectBody {
  arrayBuffer(): Promise<ArrayBuffer>;
  text(): Promise<string>;
}

export interface CloudflareR2PutOptions {
  httpMetadata?: {
    contentType?: string;
    cacheControl?: string;
  };
  customMetadata?: Record<string, string>;
}

export interface CloudflareR2MultipartUpload {
  key: string;
  uploadId: string;
  uploadPart(partNumber: number, value: ArrayBuffer | ArrayBufferView): Promise<{ partNumber: number; etag: string }>;
  complete(parts: Array<{ partNumber: number; etag: string }>): Promise<unknown>;
  abort(): Promise<void>;
}

export interface CloudflareR2BucketBinding {
  createMultipartUpload(key: string, options?: CloudflareR2PutOptions): Promise<CloudflareR2MultipartUpload>;
  resumeMultipartUpload(key: string, uploadId: string): CloudflareR2MultipartUpload;
  put(key: string, value: ArrayBuffer | ArrayBufferView | string | ReadableStream | null, options?: CloudflareR2PutOptions): Promise<unknown>;
  get(key: string, options?: { range?: { offset: number; length: number } }): Promise<CloudflareR2ObjectBody | null>;
  delete(keys: string | string[]): Promise<void>;
}

export interface CloudflareQueueBinding<T = unknown> {
  send(message: T): Promise<void>;
  sendBatch?(messages: Array<{ body: T }>): Promise<void>;
}

export interface CloudflareAiGatewayOptions {
  id: string;
  skipCache?: boolean;
  cacheTtl?: number;
  metadata?: Record<string, string | number | boolean>;
}

export interface CloudflareAiRunOptions {
  gateway?: CloudflareAiGatewayOptions;
}

export interface CloudflareAnalyticsEngineDataPoint {
  blobs?: string[];
  doubles?: number[];
  indexes?: string[];
}

export interface CloudflareAnalyticsEngineDataset {
  writeDataPoint(event?: CloudflareAnalyticsEngineDataPoint): void;
}

export interface CloudflareRuntimeEnv {
  AI?: {
    run(
      model: string,
      input: { messages: Array<{ role: 'system' | 'user'; content: string }>; max_tokens: number },
      options?: CloudflareAiRunOptions
    ): Promise<unknown>;
  };
  AI_ANALYSIS_ENABLED?: string;
  AI_GATEWAY_ID?: string;
  TELEMETRY?: CloudflareAnalyticsEngineDataset;
  HYPERDRIVE?: CloudflareHyperdriveBinding;
  ASSETS?: CloudflareAssetsFetcher;
  REPORTS_BUCKET?: CloudflareR2BucketBinding;
  PHOTOS_BUCKET?: CloudflareR2BucketBinding;
  REPORTS_QUEUE?: CloudflareQueueBinding;
  [key: string]: unknown;
}

export function getCloudflareEnv(): CloudflareRuntimeEnv | undefined {
  return undefined;
}

export function scheduleBackgroundTask(_promise: Promise<unknown>): void {}
