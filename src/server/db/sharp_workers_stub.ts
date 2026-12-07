export default function sharpUnsupportedInWorkers(): never {
  throw new Error('sharp is not supported in Cloudflare Workers runtime.');
}
