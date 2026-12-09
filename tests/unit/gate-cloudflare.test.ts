import { expect, it, vi } from 'vitest';
import { processScheduledGateOpening } from '../../src/server/gate/gate_cloudflare.js';

it('opens due gate days through the existing scheduler and always releases its pool', async () => {
  const pool={end:vi.fn(async()=>{})};
  const service={openDueGateDays:vi.fn(async()=>({total:1,opened:1}))};
  const deps={poolFactory:vi.fn(()=>pool as any),serviceFactory:vi.fn(()=>service)};
  await expect(processScheduledGateOpening({HYPERDRIVE:{connectionString:'synthetic'},SESSION_SECRET:'s'.repeat(32)},deps)).resolves.toEqual({total:1,opened:1});
  expect(service.openDueGateDays).toHaveBeenCalledOnce();
  expect(pool.end).toHaveBeenCalledOnce();
  service.openDueGateDays.mockRejectedValueOnce(new Error('database unavailable'));
  await expect(processScheduledGateOpening({HYPERDRIVE:{connectionString:'synthetic'},SESSION_SECRET:'s'.repeat(32)},deps)).rejects.toThrow('database unavailable');
  expect(pool.end).toHaveBeenCalledTimes(2);
});

it('refuses incomplete scheduled runtime configuration before connecting', async () => {
  const deps={poolFactory:vi.fn(),serviceFactory:vi.fn()};
  await expect(processScheduledGateOpening({},deps)).rejects.toThrow('GATE_RUNTIME_CONFIG_INVALID');
  expect(deps.poolFactory).not.toHaveBeenCalled();
});
