import { setTimeout as delay } from 'node:timers/promises';
import { getAppPool } from '../src/server/db/pool.js';
import { buildGateService } from '../src/server/gate/gate_http.js';

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help')) {
    console.log('Uso: npm run gate:closure:worker -- [--once]. Por defecto revisa cada 5 segundos.');
    return;
  }
  if (args.some((arg) => arg !== '--once')) throw new Error('Opción no admitida. Usa --help.');
  const once = args.includes('--once');
  const service = buildGateService();
  const stop = new AbortController();
  const shutdown = () => stop.abort();
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
  try {
    while (!stop.signal.aborted) {
      try {
        const result = await service.closeDueGateDays();
        if (once || result.closed > 0) console.log(JSON.stringify({ worker: 'gate-closure', ...result }));
      } catch {
        console.error('El proceso de cierre de Puerta no pudo completar el lote.');
        if (once) process.exitCode = 1;
      }
      if (once) break;
      await delay(5_000, undefined, { signal: stop.signal }).catch((error) => {
        if (!stop.signal.aborted) throw error;
      });
    }
  } finally {
    process.removeListener('SIGINT', shutdown);
    process.removeListener('SIGTERM', shutdown);
  }
}

void main().catch(() => {
  console.error('No se pudo iniciar el proceso de cierre de Puerta. Revisa las opciones y la configuración del servidor.');
  process.exitCode = 1;
}).finally(() => getAppPool().end());
