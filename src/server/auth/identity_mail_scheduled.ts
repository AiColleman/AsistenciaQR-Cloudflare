import { randomUUID } from 'node:crypto';
import type { CloudflareRuntimeEnv } from '../db/cloudflare_env.js';
import { createHyperdrivePool } from '../db/pool.js';
import { createBrevoSender } from './identity_mail_brevo.js';
import { readIdentityMailConfig, type IdentityMailConfig } from './identity_mail_config.js';
import { deliverRecoveryOnce, type RecoveryDeliveryQueue } from './identity_mail_delivery.js';
import { RecoveryMailQueue } from './identity_mail_queue.js';
import type { Pool } from 'pg';

const defaults = {
  poolFactory: createHyperdrivePool,
  queueFactory: (pool: Pool, config: IdentityMailConfig, invitations: boolean): RecoveryDeliveryQueue =>
    new RecoveryMailQueue(pool, config, invitations),
  senderFactory: createBrevoSender,
};
export async function processScheduledIdentityMail(env: CloudflareRuntimeEnv, dependencies = defaults): Promise<Record<string, number | boolean>> {
  const strings = Object.fromEntries(Object.entries(env).filter((pair): pair is [string, string] => typeof pair[1] === 'string'));
  const config = readIdentityMailConfig({ ...strings, NODE_ENV: 'production' });
  if (!config) return { disabled: true };
  if (config.provider !== 'brevo' || !env.HYPERDRIVE?.connectionString) throw new Error('MAIL_RUNTIME_CONFIG_INVALID');
  const pool = dependencies.poolFactory(env.HYPERDRIVE.connectionString);
  const outcomes: Record<string, number> = {};
  try {
    const queue = dependencies.queueFactory(pool, config, strings.STAFF_INVITATION_MAIL_ENABLED === 'true');
    const send = dependencies.senderFactory(config);
    const owner = randomUUID(), deadline = Date.now() + 45000;
    for (let i = 0; i < 5 && Date.now() < deadline; i++) {
      const outcome = await deliverRecoveryOnce(queue, send, owner);
      if (outcome === 'idle') break;
      outcomes[outcome] = (outcomes[outcome] || 0) + 1;
    }
    return outcomes;
  } finally {
    await pool.end();
  }
}

export async function processImmediateInvitationMail(env: CloudflareRuntimeEnv, invitationId: string, dependencies = defaults): Promise<Record<string, number | boolean>> {
  const strings = Object.fromEntries(Object.entries(env).filter((pair): pair is [string, string] => typeof pair[1] === 'string'));
  const config = readIdentityMailConfig({ ...strings, NODE_ENV: 'production' });
  if (!config || strings.STAFF_INVITATION_MAIL_ENABLED !== 'true') return { disabled: true };
  if (config.provider !== 'brevo' || !env.HYPERDRIVE?.connectionString) throw new Error('MAIL_RUNTIME_CONFIG_INVALID');
  const pool = dependencies.poolFactory(env.HYPERDRIVE.connectionString);
  try {
    const queue = dependencies.queueFactory(pool, config, true);
    const outcome = await deliverRecoveryOnce(queue, dependencies.senderFactory(config), randomUUID(), invitationId);
    return outcome === 'idle' ? {} : { [outcome]: 1 };
  } finally {
    await pool.end();
  }
}
