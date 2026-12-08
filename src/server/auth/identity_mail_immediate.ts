import type { CloudflareRuntimeEnv } from '../db/cloudflare_env.js';
import { processImmediateInvitationMail } from './identity_mail_scheduled.js';

export function withImmediateInvitationMail(
  next: (request: Request, env: CloudflareRuntimeEnv, context?: unknown) => Promise<Response>,
  schedule: (promise: Promise<unknown>) => void,
  deliver: typeof processImmediateInvitationMail = processImmediateInvitationMail,
) {
  return async (request: Request, env: CloudflareRuntimeEnv, context?: unknown): Promise<Response> => {
    const response = await next(request, env, context);
    if (request.method === 'POST' && new URL(request.url).pathname === '/api/v1/staff/invitations' &&
      response.status === 201 && env.IDENTITY_MAIL_ENABLED === 'true' && env.STAFF_INVITATION_MAIL_ENABLED === 'true') {
      const copy = response.clone();
      schedule(copy.json().then((body: unknown) => {
        if (body && typeof body === 'object' && 'resourceId' in body && typeof body.resourceId === 'string') {
          return deliver(env, body.resourceId);
        }
      }).catch(() => { console.error('IDENTITY_MAIL_DISPATCH_UNAVAILABLE'); }));
    }
    return response;
  };
}
