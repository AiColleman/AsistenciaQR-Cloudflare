import { MailExpired, MailLeaseLost, MailPayloadInvalid, type RecoveryMail, type RecoveryMailQueue } from './identity_mail_queue.js';
export type RecoverySender = (message: RecoveryMail) => Promise<void>;
export type RecoveryDeliveryQueue = Pick<RecoveryMailQueue, 'claim' | 'prepare' | 'acknowledge' | 'fail'>;

export async function deliverRecoveryOnce(queue: RecoveryDeliveryQueue, send: RecoverySender, owner: string, invitationId?: string): Promise<'idle'|'ignored'|'sent'|'retry'|'failed'|'lease-lost'> {
  const claim = invitationId === undefined ? await queue.claim(owner) : await queue.claim(owner, invitationId);
  if (!claim) return 'idle';
  let phase: 'prepare'|'send' = 'prepare';
  try {
    const message = await queue.prepare(claim);
    if (!message) return 'ignored';
    phase = 'send'; await send(message);
    return await queue.acknowledge(claim) ? 'sent' : 'lease-lost';
  } catch (error) {
    if (error instanceof MailLeaseLost) return 'lease-lost';
    const reason = error instanceof MailExpired ? 'EXPIRED' : error instanceof MailPayloadInvalid ? 'PAYLOAD_INVALID' : phase==='send' ? 'SMTP_UNAVAILABLE' : 'PROCESSING_UNAVAILABLE';
    if (!await queue.fail(claim,reason)) return 'lease-lost';
    return error instanceof MailExpired || claim.attempts>=6 ? 'failed' : 'retry';
  }
}
