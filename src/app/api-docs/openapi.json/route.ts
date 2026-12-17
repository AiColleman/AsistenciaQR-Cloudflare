import { readPublicAssetText } from '../../../server/utils/public_assets.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
  return new Response(await readPublicAssetText('api-docs/openapi.json'), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'private, no-store',
    },
  });
}
