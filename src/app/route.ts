import { readPublicAssetText } from '../server/utils/public_assets.js';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
  const html = await readPublicAssetText('landing/index.html');
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}
