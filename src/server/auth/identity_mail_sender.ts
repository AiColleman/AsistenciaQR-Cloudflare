import nodemailer from 'nodemailer';
import { createConnection, type Socket } from 'node:net';
import type { IdentityMailConfig } from './identity_mail_config.js';
import { mailContent } from './identity_mail_content.js';
import type { RecoverySender } from './identity_mail_delivery.js';
export { deliverRecoveryOnce, type RecoverySender } from './identity_mail_delivery.js';

export function createSmtpSender(config: IdentityMailConfig): RecoverySender {
  if (config.provider === 'brevo') throw new Error('MAIL_PROVIDER_UNSUPPORTED');
  return async message => {
    let socket: Socket | undefined;
    const transport = nodemailer.createTransport({
      host:config.host,port:config.port,secure:config.tlsMode==='implicit',requireTLS:config.tlsMode==='starttls',ignoreTLS:config.tlsMode==='local',
      auth:config.user ? {user:config.user,pass:config.password!} : undefined,
      tls:{rejectUnauthorized:true,minVersion:'TLSv1.2',servername:config.host},
      logger:false,debug:false,transactionLog:false,disableFileAccess:true,disableUrlAccess:true,maxRecipients:1,
      name:'asistencia.local',connectionTimeout:5000,greetingTimeout:5000,socketTimeout:10000,dnsTimeout:5000,maxResponseSize:16384,
      // Keep an owned socket so the total deadline also aborts a server that trickles responses.
      getSocket(_options,callback) {
        let connected = false;
        socket = createConnection({host:config.host,port:config.port});
        socket.once('connect',() => { connected = true; callback(null,{connection:socket!}); });
        socket.once('error',error => { if (!connected) callback(error); });
      },
    });
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const deadline = new Promise<never>((_,reject) => { timer=setTimeout(() => { socket?.destroy(); reject(new Error('SMTP_TIMEOUT')); },25000); });
      const result = await Promise.race([transport.sendMail({
        from:{name:'Asistencia escolar',address:config.from},to:{address:message.to,name:''},
        envelope:{from:config.from,to:[message.to]},messageId:message.messageId,
        ...mailContent(message, config.origin),textEncoding:'base64',
        disableFileAccess:true,disableUrlAccess:true,
      }),deadline]);
      if (result.accepted.length!==1 || result.accepted[0]!==message.to || result.rejected.length) throw new Error('SMTP_NOT_ACCEPTED');
    } catch { throw new Error('SMTP_UNAVAILABLE'); }
    finally { clearTimeout(timer); socket?.destroy(); transport.close(); }
  };
}
