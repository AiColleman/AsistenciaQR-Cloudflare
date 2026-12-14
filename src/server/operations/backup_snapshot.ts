/** Minimal dedicated-connection contract; the caller owns actual dump and inventory adapters. */
export interface BackupSnapshotClient {
  query(sql: string): Promise<{ rows: Array<{ snapshot_id?: unknown }> }>;
  release(destroy?: boolean): void;
}

export async function withBackupSnapshot<T>(
  connect: () => Promise<BackupSnapshotClient>,
  capture: (snapshotId: string, client: BackupSnapshotClient) => Promise<T>,
): Promise<T> {
  const client = await connect();
  let inTransaction = false;
  let destroy = false;
  try {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    inTransaction = true;
    const result = await client.query('SELECT pg_export_snapshot() AS snapshot_id');
    const snapshotId = result.rows[0]?.snapshot_id;
    if (typeof snapshotId !== 'string' || !/^[0-9A-Fa-f]+-[0-9A-Fa-f]+-[0-9]+$/.test(snapshotId)) {
      throw new Error('Invalid PostgreSQL snapshot identifier');
    }
    const captured = await capture(snapshotId, client);
    await client.query('COMMIT');
    inTransaction = false;
    return captured;
  } catch (error) {
    if (inTransaction) {
      try {
        await client.query('ROLLBACK');
      } catch {
        destroy = true;
      }
    } else {
      destroy = true;
    }
    throw error;
  } finally {
    client.release(destroy);
  }
}
