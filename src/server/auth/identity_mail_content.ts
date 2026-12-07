import { staffInvitationMail } from './staff_invitation_email.js';
import type { RecoveryMail } from './identity_mail_queue.js';

export function mailContent(message: RecoveryMail, origin: string) {
  if (message.invitation) return staffInvitationMail(message, origin);
  return {
    subject: 'Recupera tu acceso institucional',
    text: `Recibimos una solicitud para recuperar tu acceso.\n\nAbre este enlace para elegir una nueva contraseña:\n${message.link}\n\nEl enlace se utiliza una sola vez y vence el ${message.expiresAt}.\nSi no solicitaste este cambio, ignora el mensaje. Tu contraseña no cambia hasta confirmar la recuperación.\nLa verificación MFA se conserva; si no tienes tu autenticador, solicita ayuda a la institución.`,
  };
}
