import type { BrevoIdentityMailConfig } from './identity_mail_config.js';
import { mailContent } from './identity_mail_content.js';
import type { RecoverySender } from './identity_mail_delivery.js';

const ENDPOINT = 'https://api.brevo.com/v3/smtp/email';
export function createBrevoSender(config: BrevoIdentityMailConfig, fetchImpl: typeof fetch = fetch): RecoverySender {
  return async message => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const content = mailContent(message, config.origin);
      const response = await fetchImpl(ENDPOINT, {
        method: 'POST', redirect: 'error', signal: controller.signal,
        headers: { 'content-type': 'application/json', accept: 'application/json', 'api-key': config.apiKey },
        body: JSON.stringify({
          sender: { name: 'AsistenciaQR Demo', email: config.from },
          to: [{ email: message.to }],
          subject: content.subject, textContent: content.text,
          ...('html' in content ? { htmlContent: content.html } : {}),
          headers: { idempotencyKey: message.id },
        }),
      });
      if (response.status === 201) {
        await response.body?.cancel();
        return;
      }
      // A repeated stable key means Brevo already accepted this same job.
      if (response.status === 400) {
        const body: unknown = await response.json();
        if (body && typeof body === 'object' && 'code' in body && 'message' in body &&
          body.code === 'duplicate_parameter' && typeof body.message === 'string' &&
          /idempotency/i.test(body.message)) return;
      } else {
        await response.body?.cancel();
      }
      throw new Error('MAIL_TRANSPORT_UNAVAILABLE');
    } catch {
      // Never retain provider bodies, recipient addresses, tokens or API credentials.
      throw new Error('MAIL_TRANSPORT_UNAVAILABLE');
    } finally {
      clearTimeout(timer);
    }
  };
}
