import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { getCloudflareEnv } from '../db/cloudflare_env.js';

/**
 * Lee un archivo estático de `public/` compatible con Node.js y Cloudflare Workers (ASSETS binding).
 */
export async function readPublicAssetText(relativePath: string): Promise<string> {
  const cleanPath = relativePath.replace(/^\/+/, '');
  const assets = getCloudflareEnv()?.ASSETS;
  if (assets) {
    const response = await assets.fetch(new Request(`https://assets.local/${cleanPath}`));
    if (!response.ok) {
      throw new Error(`Public asset not found in ASSETS binding: ${cleanPath} (${response.status})`);
    }
    return response.text();
  }
  return readFile(join(process.cwd(), 'public', cleanPath), 'utf8');
}
