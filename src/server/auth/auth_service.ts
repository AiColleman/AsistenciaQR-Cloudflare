import { Pool } from 'pg';
import { randomBytes, scryptSync, timingSafeEqual, createHmac, createHash, randomUUID } from 'node:crypto';
import { Clock } from '../utils/clock.js';
import {
  LoginInput,
  SessionView,
  Ack,
  RoleEnum,
  InviteInput,
  InviteAccept,
  RecoveryInput,
  RecoveryComplete,
  InviteInputSchema,
  InviteAcceptSchema,
  RecoveryInputSchema,
  RecoveryCompleteSchema,
  Account,
  AccountPatch,
  AccountPage,
  ScopeGrant,
  ScopeGrantInput,
  ScopeGrantInputSchema,
  AccountPatchSchema,
  MfaInput,
  MfaInputSchema,
  MfaSetup,
  MfaSetupSchema,
} from '../contracts/dtos/auth.js';
import { VersionedReason, VersionedReasonSchema } from '../contracts/dtos/common.js';
import {
  AuthenticationError,
  ForbiddenError,
  ValidationError,
  ConflictError,
  NotFoundError,
} from '../contracts/errors.js';

export interface SessionTokenPayload {
  accountId: string;
  epoch: number;
  expiresAt: number; // Timestamp en ms
  mfaVerified?: boolean;
}

export class AuthService {
  private pool: Pool;
  private clock: Clock;
  private secret: string;

  constructor(pool: Pool, clock: Clock, secret?: string) {
    this.pool = pool;
    this.clock = clock;
    this.secret = secret || process.env.SESSION_SECRET || 'dev_session_secret_change_in_production_min_32_chars';
  }

  /**
   * Hashea una contraseña usando scrypt con sal aleatoria de 16 bytes.
   */
  hashPassword(password: string): string {
    const salt = randomBytes(16).toString('hex');
    const derivedKey = scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${derivedKey}`;
  }

  /**
   * Verifica una contraseña contra su hash usando comparación de tiempo constante.
   */
  verifyPassword(password: string, storedHash: string): boolean {
    const [salt, key] = storedHash.split(':');
    if (!salt || !key) return false;

    const keyBuffer = Buffer.from(key, 'hex');
    const derivedBuffer = scryptSync(password, salt, 64);

    if (keyBuffer.length !== derivedBuffer.length) {
      return false;
    }
    return timingSafeEqual(keyBuffer, derivedBuffer);
  }

  /**
   * Genera un token firmado con HMAC-SHA256 para almacenamiento en cookie segura HttpOnly.
   */
  createSessionToken(payload: SessionTokenPayload): string {
    const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const signature = createHmac('sha256', this.secret).update(data).digest('base64url');
    return `${data}.${signature}`;
  }

  /**
   * Valida la firma del token y extrae el payload.
   */
  parseSessionToken(token: string): SessionTokenPayload | null {
    if (!token || typeof token !== 'string') return null;

    const parts = token.split('.');
    if (parts.length !== 2) return null;

    const [data, signature] = parts;
    const expectedSignature = createHmac('sha256', this.secret).update(data).digest('base64url');

    const sigBuf = Buffer.from(signature);
    const expectedBuf = Buffer.from(expectedSignature);

    if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }

    try {
      const json = Buffer.from(data, 'base64url').toString('utf8');
      return JSON.parse(json) as SessionTokenPayload;
    } catch {
      return null;
    }
  }

  /**
   * Operación POST /auth/login (RF-IAM-01).
   */
  async login(input: LoginInput): Promise<{ sessionView: SessionView; sessionToken: string }> {
    // 1. Buscar cuenta por correo electrónico
    const accRes = await this.pool.query(
      `SELECT id, email, active, session_epoch, password_hash
       FROM app.accounts
       WHERE email = $1`,
      [input.email]
    );

    // Protección contra enumeración de cuentas: si no existe o no tiene hash, verificar contraseña sintética
    if (accRes.rows.length === 0 || !accRes.rows[0].password_hash) {
      this.verifyPassword(input.password, `${'0'.repeat(32)}:${'0'.repeat(128)}`);
      throw new AuthenticationError('Credenciales inválidas');
    }

    const account = accRes.rows[0];

    // 2. Verificar contraseña
    const passwordValid = this.verifyPassword(input.password, account.password_hash);
    if (!passwordValid) {
      throw new AuthenticationError('Credenciales inválidas');
    }

    // 3. Verificar estado de la cuenta (active = TRUE)
    if (!account.active) {
      throw new ForbiddenError('Cuenta desactivada o suspendida. Comuníquese con la administración escolar.');
    }

    // 4. Obtener roles vigentes para la fecha escolar actual
    const today = this.clock.todaySchoolDay();
    const rolesRes = await this.pool.query(
      `SELECT DISTINCT role
       FROM app.account_roles
       WHERE account_id = $1
         AND valid_from <= $2
         AND (valid_to IS NULL OR valid_to >= $2)`,
      [account.id, today]
    );

    const roles: RoleEnum[] = rolesRes.rows.map((r: { role: RoleEnum }) => r.role);

    // 5. Configurar expiración a 8 horas a partir del instante actual
    const nowTime = this.clock.now().getTime();
    const expiresTimestamp = nowTime + 8 * 60 * 60 * 1000;
    const expiresAt = new Date(expiresTimestamp).toISOString();

    const isAdmin = roles.includes('ADMIN');
    const mfaRes = await this.pool.query(
      `SELECT 1 FROM app.account_mfa WHERE account_id = $1`,
      [account.id]
    );
    const mfaRequired = isAdmin || mfaRes.rows.length > 0;

    const tokenPayload: SessionTokenPayload = {
      accountId: account.id,
      epoch: Number(account.session_epoch),
      expiresAt: expiresTimestamp,
      mfaVerified: false,
    };

    const sessionToken = this.createSessionToken(tokenPayload);

    const sessionView: SessionView = {
      accountId: account.id,
      roles,
      mfaRequired,
      mfaVerified: false,
      expiresAt,
    };

    return {
      sessionView,
      sessionToken,
    };
  }

  /**
   * Operación GET /me (RF-IAM-01).
   */
  async getMe(sessionToken: string): Promise<SessionView> {
    const payload = this.parseSessionToken(sessionToken);
    if (!payload) {
      throw new AuthenticationError('Sesión inválida o firma adulterada');
    }

    // Comprobar expiración contra el reloj
    if (payload.expiresAt <= this.clock.now().getTime()) {
      throw new AuthenticationError('La sesión ha expirado');
    }

    // Comprobar cuenta activa y época de sesión en PostgreSQL
    const accRes = await this.pool.query(
      `SELECT id, active, session_epoch
       FROM app.accounts
       WHERE id = $1`,
      [payload.accountId]
    );

    if (accRes.rows.length === 0) {
      throw new AuthenticationError('Cuenta de usuario no encontrada');
    }

    const account = accRes.rows[0];

    if (!account.active) {
      throw new ForbiddenError('La cuenta ha sido desactivada');
    }

    // Invalidador instantáneo por epoch
    if (Number(account.session_epoch) !== payload.epoch) {
      throw new AuthenticationError('La sesión ha sido revocada (cambio de epoch)');
    }

    // Obtener roles vigentes
    const today = this.clock.todaySchoolDay();
    const rolesRes = await this.pool.query(
      `SELECT DISTINCT role
       FROM app.account_roles
       WHERE account_id = $1
         AND valid_from <= $2
         AND (valid_to IS NULL OR valid_to >= $2)`,
      [account.id, today]
    );

    const roles: RoleEnum[] = rolesRes.rows.map((r: { role: RoleEnum }) => r.role);

    const isAdmin = roles.includes('ADMIN');
    const mfaRes = await this.pool.query(
      `SELECT 1 FROM app.account_mfa WHERE account_id = $1`,
      [account.id]
    );
    const mfaRequired = isAdmin || mfaRes.rows.length > 0;

    return {
      accountId: account.id,
      roles,
      mfaRequired,
      mfaVerified: payload.mfaVerified ?? false,
      expiresAt: new Date(payload.expiresAt).toISOString(),
    };
  }

  /**
   * Operación POST /auth/logout (RF-IAM-01).
   * Incrementa el session_epoch para invalidar el token de forma absoluta.
   */
  async logout(sessionToken: string): Promise<Ack> {
    const payload = this.parseSessionToken(sessionToken);
    if (payload) {
      await this.pool.query(
        `UPDATE app.accounts
         SET session_epoch = session_epoch + 1
         WHERE id = $1`,
        [payload.accountId]
      );
    }

    return {
      status: 'OK',
    };
  }

  /**
   * Operación POST /invitations (RF-IAM-02, T-IAM-02).
   * Exclusivo para rol ADMIN. Genera token de un solo uso con hash seguro SHA-256 y TTL de 72 horas.
   */
  async invite(
    adminAccountId: string,
    schoolId: string,
    rawInput: InviteInput,
    correlationId?: string
  ): Promise<{ ack: Ack; rawToken: string }> {
    const input = InviteInputSchema.parse(rawInput);

    // 1. Verificar que el actor tenga rol ADMIN vigente
    const today = this.clock.todaySchoolDay();
    const adminCheck = await this.pool.query(
      `SELECT 1 FROM app.account_roles
       WHERE account_id = $1
         AND school_id = $2
         AND role = 'ADMIN'
         AND valid_from <= $3
         AND (valid_to IS NULL OR valid_to >= $3)`,
      [adminAccountId, schoolId, today]
    );

    if (adminCheck.rows.length === 0) {
      throw new ForbiddenError('Acción restringida: solo un administrador vigente puede emitir invitaciones');
    }

    // 2. Generar token criptográficamente seguro (nunca se persiste en texto plano)
    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(this.clock.now().getTime() + 72 * 60 * 60 * 1000);
    const corrId = correlationId || randomUUID();

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      const invRes = await client.query(
          `INSERT INTO app.invitations (
             school_id, email, roles, guardian_id, token_hash, invited_by, expires_at
           ) VALUES ($1, $2, $3, $4, $5, $6, $7)
           RETURNING id`,
          [schoolId, input.email, input.roles, input.guardianId || null, tokenHash, adminAccountId, expiresAt]
        );
        const invitationId = invRes.rows[0].id;

        // Registrar auditoría append-only
        await client.query(
          `INSERT INTO app.audit_events (
             school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
           ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            schoolId,
            adminAccountId,
            'AUTH_INVITATION_CREATED',
            'INVITATION',
            invitationId,
            corrId,
            'Emisión de invitación institucional de un solo uso',
            JSON.stringify({ email: input.email, roles: input.roles, guardianId: input.guardianId }),
          ]
        );

        await client.query('COMMIT');

        return {
          ack: {
            status: 'ACCEPTED',
            resourceId: invitationId,
            version: 1,
          },
          rawToken,
        };
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    }

    /**
     * Operación POST /invitations/accept (RF-IAM-02, T-IAM-02).
     * Consume invitación de un solo uso, crea/activa la cuenta y asigna roles.
     */
    async acceptInvite(rawInput: InviteAccept, correlationId?: string): Promise<Ack> {
      const input = InviteAcceptSchema.parse(rawInput);
      const tokenHash = createHash('sha256').update(input.token).digest('hex');
      const client = await this.pool.connect();
      try {
        await client.query('BEGIN');
        const invRes = await client.query(
        `SELECT id, school_id, email, roles, guardian_id, expires_at, consumed_at
         FROM app.invitations
         WHERE token_hash = $1 FOR UPDATE`,
        [tokenHash]
      );

      if (invRes.rows.length === 0) {
        throw new ValidationError('Invitación no encontrada o token inválido');
      }

      const invitation = invRes.rows[0];

      if (invitation.consumed_at !== null) {
        throw new ValidationError('La invitación ya ha sido consumida');
      }

      if (new Date(invitation.expires_at).getTime() <= this.clock.now().getTime()) {
        throw new ValidationError('La invitación ha expirado');
      }

      const hashedPassword = this.hashPassword(input.password);
      const today = this.clock.todaySchoolDay();
      const corrId = correlationId || randomUUID();

      // Verificar si ya existe una cuenta con este email
      const accRes = await client.query(
        `SELECT id FROM app.accounts WHERE email = $1`,
        [invitation.email]
      );

      let accountId: string;
      if (accRes.rows.length === 0) {
        const newAcc = await client.query(
          `INSERT INTO app.accounts (
             auth_provider, auth_subject, email, given_names, family_names, active, session_epoch, password_hash
           ) VALUES ('LOCAL', $1, $1, 'Usuario', 'Invitado', TRUE, 1, $2)
           RETURNING id`,
          [invitation.email, hashedPassword]
        );
        accountId = newAcc.rows[0].id;
      } else {
        accountId = accRes.rows[0].id;
        await client.query(
          `UPDATE app.accounts
           SET password_hash = $1, active = TRUE, session_epoch = session_epoch + 1, updated_at = NOW()
           WHERE id = $2`,
          [hashedPassword, accountId]
        );
      }

      // Asignar roles vigentes
      for (const role of invitation.roles) {
        await client.query(
          `INSERT INTO app.account_roles (account_id, school_id, role, valid_from)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT DO NOTHING`,
          [accountId, invitation.school_id, role, today]
        );
      }

      // Marcar invitación como consumida
      await client.query(
        `UPDATE app.invitations
         SET consumed_at = $1
         WHERE id = $2`,
        [this.clock.now(), invitation.id]
      );

      // Evento de auditoría
      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          invitation.school_id,
          accountId,
          'AUTH_INVITATION_ACCEPTED',
          'INVITATION',
          invitation.id,
          corrId,
          'Invitación consumida y cuenta activada',
          JSON.stringify({ email: invitation.email, roles: invitation.roles }),
        ]
      );

      await client.query('COMMIT');

      return {
        status: 'OK',
        resourceId: accountId,
        version: 1,
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Operación POST /auth/recovery (RF-IAM-02, T-IAM-02).
   * Genera token institucional de recuperación con TTL de 24 horas.
   * Anti-enumeración: siempre responde ACCEPTED.
   */
  async requestRecovery(
    rawInput: RecoveryInput,
    schoolId?: string,
    correlationId?: string
  ): Promise<{ ack: Ack; rawToken?: string }> {
    const input = RecoveryInputSchema.parse(rawInput);

    const accRes = await this.pool.query(
      `SELECT id, version, active FROM app.accounts WHERE email = $1`,
      [input.email]
    );

    if (accRes.rows.length === 0 || !accRes.rows[0].active) {
      // Protección contra enumeración
      return {
        ack: { status: 'ACCEPTED' },
      };
    }

    const account = accRes.rows[0];
    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(this.clock.now().getTime() + 24 * 60 * 60 * 1000);
    const corrId = correlationId || randomUUID();

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      await client.query(
        `INSERT INTO app.account_recovery_tokens (account_id, token_hash, expires_at)
         VALUES ($1, $2, $3)`,
        [account.id, tokenHash, expiresAt]
      );

      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          schoolId || null,
          account.id,
          'AUTH_RECOVERY_REQUESTED',
          'ACCOUNT',
          account.id,
          corrId,
          'Solicitud de recuperación de cuenta institucional',
          JSON.stringify({ email: input.email }),
        ]
      );

      await client.query('COMMIT');

      return {
        ack: {
          status: 'ACCEPTED',
          resourceId: account.id,
          version: account.version,
        },
        rawToken,
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Operación POST /auth/recovery/complete (RF-IAM-02, T-IAM-02).
   * Restablece contraseña e incrementa session_epoch para revocar cualquier sesión activa previa.
   */
  async completeRecovery(rawInput: RecoveryComplete, correlationId?: string): Promise<Ack> {
    const input = RecoveryCompleteSchema.parse(rawInput);
    const tokenHash = createHash('sha256').update(input.token).digest('hex');
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const tokenRes = await client.query(
        `SELECT id, account_id, expires_at, consumed_at
         FROM app.account_recovery_tokens
         WHERE token_hash = $1 FOR UPDATE`,
        [tokenHash]
      );

      if (tokenRes.rows.length === 0) {
        throw new ValidationError('Token de recuperación inválido o inexistente');
      }

      const tokenRecord = tokenRes.rows[0];

      if (tokenRecord.consumed_at !== null) {
        throw new ValidationError('El token de recuperación ya ha sido utilizado');
      }

      if (new Date(tokenRecord.expires_at).getTime() <= this.clock.now().getTime()) {
        throw new ValidationError('El token de recuperación ha expirado');
      }

      const hashedPassword = this.hashPassword(input.newPassword);
      const corrId = correlationId || randomUUID();

      // Actualizar contraseña e incrementar epoch para invalidar cualquier sesión previa en cualquier dispositivo
      const updateRes = await client.query(
        `UPDATE app.accounts
         SET password_hash = $1, session_epoch = session_epoch + 1, updated_at = NOW(), version = version + 1
         WHERE id = $2
         RETURNING version`,
        [hashedPassword, tokenRecord.account_id]
      );

      const newVersion = updateRes.rows[0].version;

      // Marcar token como consumido
      await client.query(
        `UPDATE app.account_recovery_tokens
         SET consumed_at = $1
         WHERE id = $2`,
        [this.clock.now(), tokenRecord.id]
      );

      // Evento de auditoría
      await client.query(
        `INSERT INTO app.audit_events (
           actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          tokenRecord.account_id,
          'AUTH_RECOVERY_COMPLETED',
          'ACCOUNT',
          tokenRecord.account_id,
          corrId,
          'Recuperación de contraseña completada y epoch incrementado',
          JSON.stringify({ accountId: tokenRecord.account_id }),
        ]
      );

      await client.query('COMMIT');

      return {
        status: 'OK',
        resourceId: tokenRecord.account_id,
        version: newVersion,
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Operación GET /accounts (RF-IAM-03, T-IAM-03).
   * Exclusivo para rol ADMIN.
   */
  async listAccounts(
    adminAccountId: string,
    schoolId: string,
    options?: { cursor?: string; limit?: number }
  ): Promise<AccountPage> {
    const today = this.clock.todaySchoolDay();
    const adminCheck = await this.pool.query(
      `SELECT 1 FROM app.account_roles
       WHERE account_id = $1
         AND school_id = $2
         AND role = 'ADMIN'
         AND valid_from <= $3
         AND (valid_to IS NULL OR valid_to >= $3)`,
      [adminAccountId, schoolId, today]
    );

    if (adminCheck.rows.length === 0) {
      throw new ForbiddenError('Acción restringida: solo un administrador vigente puede listar cuentas');
    }

    const limit = options?.limit ?? 50;
    const queryParams: any[] = [limit + 1, today, schoolId];
    let query = `
      SELECT a.id, a.given_names, a.family_names, a.active, a.version,
             COALESCE(
               ARRAY_AGG(DISTINCT ar.role) FILTER (WHERE ar.role IS NOT NULL AND ar.valid_from <= $2 AND (ar.valid_to IS NULL OR ar.valid_to >= $2)),
               '{}'
             ) as roles
      FROM app.accounts a
      INNER JOIN app.account_roles ar ON a.id = ar.account_id AND ar.school_id = $3
    `;

    if (options?.cursor) {
      queryParams.push(options.cursor);
      query += ` WHERE a.id > $4 `;
    }

    query += ` GROUP BY a.id, a.given_names, a.family_names, a.active, a.version ORDER BY a.id ASC LIMIT $1`;

    const res = await this.pool.query(query, queryParams);
    const hasMore = res.rows.length > limit;
    const rows = hasMore ? res.rows.slice(0, limit) : res.rows;
    const nextCursor = hasMore ? rows[rows.length - 1].id : null;

    const items: Account[] = rows.map((r: any) => ({
      id: r.id,
      displayName: `${r.given_names} ${r.family_names}`.trim(),
      roles: r.roles || [],
      active: r.active,
      version: Number(r.version),
    }));

    return {
      items,
      nextCursor,
    };
  }

  /**
   * Operación PATCH /accounts/{id} (RF-IAM-03, T-IAM-03).
   * Modificación auditada de cuentas y roles con control de concurrencia optimista.
   */
  async updateAccount(
    adminAccountId: string,
    targetAccountId: string,
    rawInput: AccountPatch,
    schoolId?: string,
    correlationId?: string,
    sessionToken?: string
  ): Promise<Account> {
    const input = AccountPatchSchema.parse(rawInput);
    const today = this.clock.todaySchoolDay();

    if (sessionToken) {
      const tokenPayload = this.parseSessionToken(sessionToken);
      if (!tokenPayload) {
        throw new AuthenticationError('Sesión inválida o firma adulterada');
      }
      if (input.roles !== undefined && !tokenPayload.mfaVerified) {
        throw new ForbiddenError(
          'Acción administrativa sensible: la modificación de roles requiere autenticación reforzada con segundo factor (MFA)'
        );
      }
    }

    if (schoolId) {
      const adminCheck = await this.pool.query(
        `SELECT 1 FROM app.account_roles
         WHERE account_id = $1
           AND school_id = $2
           AND role = 'ADMIN'
           AND valid_from <= $3
           AND (valid_to IS NULL OR valid_to >= $3)`,
        [adminAccountId, schoolId, today]
      );

      if (adminCheck.rows.length === 0) {
        throw new ForbiddenError('Acción restringida: solo un administrador vigente puede modificar cuentas');
      }
    }

    const accRes = await this.pool.query(
      `SELECT id, given_names, family_names, active, version, session_epoch
       FROM app.accounts
       WHERE id = $1`,
      [targetAccountId]
    );

    if (accRes.rows.length === 0) {
      throw new NotFoundError('Cuenta no encontrada');
    }

    const currentAcc = accRes.rows[0];

    if (Number(currentAcc.version) !== input.expectedVersion) {
      throw new ConflictError(
        `Versión de cuenta desactualizada. Esperada: ${input.expectedVersion}, actual: ${currentAcc.version}`
      );
    }

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const corrId = correlationId || randomUUID();

      let activeToSet = currentAcc.active;
      let sessionEpochIncrement = 0;

      if (input.active !== undefined) {
        activeToSet = input.active;
        if (!input.active) {
          // Si se suspende la cuenta, invalidar de inmediato cualquier sesión activa
          sessionEpochIncrement = 1;
        }
      }

      const updRes = await client.query(
        `UPDATE app.accounts
         SET active = $1,
             session_epoch = session_epoch + $2,
             version = version + 1,
             updated_at = NOW()
         WHERE id = $3
         RETURNING id, given_names, family_names, active, version`,
        [activeToSet, sessionEpochIncrement, targetAccountId]
      );
      const updatedRow = updRes.rows[0];

      if (input.roles !== undefined && schoolId) {
        // Actualizar roles en la escuela
        await client.query(
          `DELETE FROM app.account_roles WHERE account_id = $1 AND school_id = $2`,
          [targetAccountId, schoolId]
        );
        for (const role of input.roles) {
          await client.query(
            `INSERT INTO app.account_roles (account_id, school_id, role, valid_from)
             VALUES ($1, $2, $3, $4)`,
            [targetAccountId, schoolId, role, today]
          );
        }
      }

      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          schoolId || null,
          adminAccountId,
          'AUTH_ACCOUNT_UPDATED',
          'ACCOUNT',
          targetAccountId,
          corrId,
          input.reason,
          JSON.stringify({ active: activeToSet, roles: input.roles }),
        ]
      );

      await client.query('COMMIT');

      // Obtener roles finales
      const rolesRes = await this.pool.query(
        `SELECT DISTINCT role FROM app.account_roles
         WHERE account_id = $1
           AND valid_from <= $2
           AND (valid_to IS NULL OR valid_to >= $2)`,
        [targetAccountId, today]
      );

      return {
        id: updatedRow.id,
        displayName: `${updatedRow.given_names} ${updatedRow.family_names}`.trim(),
        roles: rolesRes.rows.map((r: any) => r.role),
        active: updatedRow.active,
        version: Number(updatedRow.version),
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Operación POST /scope-grants (RF-IAM-03, T-IAM-03).
   * Asignación explícita de permisos y ámbitos con vigencia.
   */
  async grantScope(
    adminAccountId: string,
    schoolId: string,
    rawInput: ScopeGrantInput,
    correlationId?: string
  ): Promise<ScopeGrant> {
    const input = ScopeGrantInputSchema.parse(rawInput);
    const today = this.clock.todaySchoolDay();

    const adminCheck = await this.pool.query(
      `SELECT 1 FROM app.account_roles
       WHERE account_id = $1
         AND school_id = $2
         AND role = 'ADMIN'
         AND valid_from <= $3
         AND (valid_to IS NULL OR valid_to >= $3)`,
      [adminAccountId, schoolId, today]
    );

    if (adminCheck.rows.length === 0) {
      throw new ForbiddenError('Acción restringida: solo un administrador vigente puede otorgar ámbitos');
    }

    if (input.validTo && input.validFrom > input.validTo) {
      throw new ValidationError('validFrom no puede ser posterior a validTo');
    }

    const accCheck = await this.pool.query(
      `SELECT id FROM app.accounts WHERE id = $1`,
      [input.accountId]
    );
    if (accCheck.rows.length === 0) {
      throw new NotFoundError('Cuenta de destino no encontrada');
    }

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const corrId = correlationId || randomUUID();

      const grantRes = await client.query(
        `INSERT INTO app.scope_grants (
           account_id, permission, scope_type, scope_id, valid_from, valid_to, granted_by, reason, version
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 1)
         RETURNING id, account_id, permission, scope_type, scope_id, valid_from, valid_to, version`,
        [
          input.accountId,
          input.permission,
          input.scopeType,
          input.scopeId,
          input.validFrom,
          input.validTo,
          adminAccountId,
          input.reason,
        ]
      );
      const row = grantRes.rows[0];

      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          schoolId,
          adminAccountId,
          'AUTH_SCOPE_GRANTED',
          'SCOPE_GRANT',
          row.id,
          corrId,
          input.reason,
          JSON.stringify(input),
        ]
      );

      await client.query('COMMIT');

      return {
        id: row.id,
        accountId: row.account_id,
        permission: row.permission,
        scopeType: row.scope_type,
        scopeId: row.scope_id,
        validFrom: new Date(row.valid_from).toISOString().slice(0, 10),
        validTo: row.valid_to ? new Date(row.valid_to).toISOString().slice(0, 10) : null,
        version: Number(row.version),
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Operación POST /scope-grants/{id}/revoke (RF-IAM-03, T-IAM-03).
   * Revocación inmediata de concesión de ámbito sin depender de claims de larga duración.
   */
  async revokeScope(
    adminAccountId: string,
    grantId: string,
    rawInput: VersionedReason,
    schoolId?: string,
    correlationId?: string
  ): Promise<Ack> {
    const input = VersionedReasonSchema.parse(rawInput);
    const today = this.clock.todaySchoolDay();

    if (schoolId) {
      const adminCheck = await this.pool.query(
        `SELECT 1 FROM app.account_roles
         WHERE account_id = $1
           AND school_id = $2
           AND role = 'ADMIN'
           AND valid_from <= $3
           AND (valid_to IS NULL OR valid_to >= $3)`,
        [adminAccountId, schoolId, today]
      );

      if (adminCheck.rows.length === 0) {
        throw new ForbiddenError('Acción restringida: solo un administrador vigente puede revocar ámbitos');
      }
    }

    const grantRes = await this.pool.query(
      `SELECT id, account_id, version FROM app.scope_grants WHERE id = $1`,
      [grantId]
    );

    if (grantRes.rows.length === 0) {
      throw new NotFoundError('Concesión de ámbito no encontrada');
    }

    const currentGrant = grantRes.rows[0];

    if (Number(currentGrant.version) !== input.expectedVersion) {
      throw new ConflictError(
        `Versión de concesión desactualizada. Esperada: ${input.expectedVersion}, actual: ${currentGrant.version}`
      );
    }

    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const corrId = correlationId || randomUUID();

      // Revocar marcando revoked_at de inmediato e incrementando versión
      const updRes = await client.query(
        `UPDATE app.scope_grants
         SET revoked_at = $1,
             version = version + 1
         WHERE id = $2
         RETURNING version`,
        [this.clock.now(), grantId]
      );
      const newVersion = updRes.rows[0].version;

      await client.query(
        `INSERT INTO app.audit_events (
           school_id, actor_id, action, object_type, object_id, correlation_id, reason, details
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          schoolId || null,
          adminAccountId,
          'AUTH_SCOPE_REVOKED',
          'SCOPE_GRANT',
          grantId,
          corrId,
          input.reason,
          JSON.stringify({ grantId, revokedAt: this.clock.now() }),
        ]
      );

      await client.query('COMMIT');

      return {
        status: 'OK',
        resourceId: grantId,
        version: Number(newVersion),
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Resolución de permisos en tiempo real contra la base de datos (RN, docs/03, docs/14).
   * No confía en claims viejos del token ni en campos del cliente.
   */
  async canPerform(
    accountId: string,
    permission: string,
    context?: { scopeType?: string; scopeId?: string }
  ): Promise<boolean> {
    const today = this.clock.todaySchoolDay();

    // 1. La cuenta debe existir y estar activa
    const accRes = await this.pool.query(
      `SELECT active FROM app.accounts WHERE id = $1`,
      [accountId]
    );

    if (accRes.rows.length === 0 || !accRes.rows[0].active) {
      return false;
    }

    // 2. Si tiene rol ADMIN vigente, tiene autorización transversal
    const adminCheck = await this.pool.query(
      `SELECT 1 FROM app.account_roles
       WHERE account_id = $1
         AND role = 'ADMIN'
         AND valid_from <= $2
         AND (valid_to IS NULL OR valid_to >= $2)`,
      [accountId, today]
    );
    if (adminCheck.rows.length > 0) {
      return true;
    }

    // 3. Verificar si cuenta con una concesión de ámbito (scope_grant) vigente y no revocada
    let query = `
      SELECT 1 FROM app.scope_grants
      WHERE account_id = $1
        AND permission = $2
        AND revoked_at IS NULL
        AND valid_from <= $3
        AND (valid_to IS NULL OR valid_to >= $3)
    `;
    const params: any[] = [accountId, permission, today];

    if (context?.scopeType) {
      params.push(context.scopeType);
      query += ` AND scope_type = $${params.length} `;
    }

    if (context?.scopeId) {
      params.push(context.scopeId);
      query += ` AND scope_id = $${params.length} `;
    }

    const grantCheck = await this.pool.query(query, params);
    return grantCheck.rows.length > 0;
  }

  /**
   * Genera un secreto aleatorio de 160 bits codificado en Base32 (RFC 4648).
   */
  private generateBase32Secret(): string {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    const bytes = randomBytes(20);
    let bits = 0;
    let value = 0;
    let output = '';
    for (let i = 0; i < bytes.length; i++) {
      value = (value << 8) | bytes[i];
      bits += 8;
      while (bits >= 5) {
        output += alphabet[(value >>> (bits - 5)) & 31];
        bits -= 5;
      }
    }
    if (bits > 0) {
      output += alphabet[(value << (5 - bits)) & 31];
    }
    return output;
  }

  /**
   * Genera el código numérico TOTP de 6 dígitos según RFC 6238 / RFC 4226.
   */
  generateTotpCode(secret: string, timestamp?: number): string {
    const time = timestamp ?? this.clock.now().getTime();
    const counter = Math.floor(time / 30000);
    const buf = Buffer.alloc(8);
    buf.writeBigInt64BE(BigInt(counter));

    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    const cleanStr = secret.toUpperCase().replace(/=+$/, '');
    let bits = 0;
    let value = 0;
    const bytes: number[] = [];
    for (let i = 0; i < cleanStr.length; i++) {
      const idx = alphabet.indexOf(cleanStr[i]);
      if (idx === -1) continue;
      value = (value << 5) | idx;
      bits += 5;
      if (bits >= 8) {
        bytes.push((value >>> (bits - 8)) & 255);
        bits -= 8;
      }
    }
    const secretBuf = Buffer.from(bytes);

    const hmac = createHmac('sha1', secretBuf).update(buf).digest();
    const offset = hmac[hmac.length - 1] & 0x0f;
    const codeInt =
      ((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff);
    return (codeInt % 1000000).toString().padStart(6, '0');
  }

  /**
   * Operación POST /auth/mfa/setup (RF-IAM-04, T-IAM-04).
   * Inicia el enrolamiento TOTP generando un secreto temporal con TTL de 10 minutos.
   */
  async setupMfa(sessionToken: string): Promise<MfaSetup> {
    const payload = this.parseSessionToken(sessionToken);
    if (!payload) {
      throw new AuthenticationError('Sesión inválida');
    }
    if (payload.expiresAt <= this.clock.now().getTime()) {
      throw new AuthenticationError('La sesión ha expirado');
    }

    await this.getMe(sessionToken);
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      // Setup and verification take the account lock first, then pending enrolments.
      const result = await client.query('SELECT id,email,active,session_epoch FROM app.accounts WHERE id=$1 FOR UPDATE', [payload.accountId]);
      const account = result.rows[0];
      if (!account?.active || Number(account.session_epoch) !== payload.epoch) throw new AuthenticationError();
      if ((await client.query('SELECT account_id FROM app.account_mfa WHERE account_id=$1', [account.id])).rowCount) {
        throw new ConflictError('La cuenta ya tiene verificación configurada. Usa tu aplicación o solicita ayuda institucional.');
      }
      let enrollment = (await client.query(`SELECT id,secret,expires_at FROM app.mfa_enrollments WHERE account_id=$1 ORDER BY created_at DESC LIMIT 1`, [account.id])).rows[0];
      if (!enrollment || new Date(enrollment.expires_at).getTime() <= this.clock.now().getTime()) {
        await client.query('DELETE FROM app.mfa_enrollments WHERE account_id=$1', [account.id]);
        enrollment = (await client.query(`INSERT INTO app.mfa_enrollments(account_id,secret,expires_at) VALUES($1,$2,$3) RETURNING id,secret,expires_at`,
          [account.id, this.generateBase32Secret(), new Date(this.clock.now().getTime() + 600000)])).rows[0];
      }
      await client.query('COMMIT');
      return {
        enrollmentId: enrollment.id,
        provisioningUri: `otpauth://totp/AsistenciaEscolar:${encodeURIComponent(account.email)}?secret=${enrollment.secret}&issuer=AsistenciaEscolar`,
        expiresAt: new Date(enrollment.expires_at).toISOString(),
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally { client.release(); }
  }

  /**
   * Genera el código TOTP para un enrolamiento (útil para verificación o pruebas).
   */
  async generateTotpCodeForEnrollment(enrollmentId: string, timestamp?: number): Promise<string> {
    const res = await this.pool.query(
      `SELECT secret FROM app.mfa_enrollments WHERE id = $1`,
      [enrollmentId]
    );
    if (res.rows.length === 0) {
      throw new NotFoundError('Enrolamiento MFA no encontrado');
    }
    return this.generateTotpCode(res.rows[0].secret, timestamp);
  }

  /**
   * Operación POST /auth/mfa/verify (RF-IAM-04, T-IAM-04).
   * Valida el código TOTP de 6 dígitos y emite un token de sesión con mfaVerified: true.
   */
  async verifyMfa(
    sessionToken: string,
    rawInput: MfaInput,
    correlationId?: string
  ): Promise<{ ack: Ack; sessionToken: string }> {
    const input = MfaInputSchema.parse(rawInput);
    const payload = this.parseSessionToken(sessionToken);
    if (!payload || payload.expiresAt <= this.clock.now().getTime()) throw new AuthenticationError();
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await client.query('SELECT id,active,session_epoch FROM app.accounts WHERE id=$1 FOR UPDATE', [payload.accountId]);
      const account = result.rows[0];
      if (!account) throw new AuthenticationError();
      if (!account.active) throw new ForbiddenError('La cuenta ha sido desactivada');
      if (Number(account.session_epoch) !== payload.epoch) throw new AuthenticationError();
      const enrolled = (await client.query('SELECT secret FROM app.account_mfa WHERE account_id=$1', [account.id])).rows[0];
      // An existing enrolment always wins; pending rows cannot replace its secret.
      if (enrolled) {
        if (input.code !== this.generateTotpCode(enrolled.secret)) throw new AuthenticationError('Código MFA incorrecto');
      } else {
        const pending = (await client.query(`SELECT id,secret,expires_at FROM app.mfa_enrollments WHERE account_id=$1 ORDER BY created_at DESC LIMIT 1`, [account.id])).rows[0];
        if (!pending || new Date(pending.expires_at).getTime() <= this.clock.now().getTime()) {
          throw new ValidationError('El enrolamiento no está disponible. Inicia la configuración nuevamente.');
        }
        if (input.code !== this.generateTotpCode(pending.secret)) throw new AuthenticationError('Código MFA incorrecto');
        const inserted = await client.query(`INSERT INTO app.account_mfa(account_id,secret,enrolled_at) VALUES($1,$2,NOW()) ON CONFLICT(account_id) DO NOTHING RETURNING account_id`, [account.id, pending.secret]);
        if (!inserted.rowCount) throw new ConflictError('La verificación ya está configurada');
        await client.query('DELETE FROM app.mfa_enrollments WHERE account_id=$1', [account.id]);
        await client.query(`INSERT INTO app.audit_events(school_id,actor_id,action,object_type,object_id,correlation_id,reason,details)
          VALUES(NULL,$1::uuid,'AUTH_MFA_ENROLLED','ACCOUNT',$1::uuid::text,$2,'Enrolamiento TOTP completado y verificado','{}')`, [account.id, correlationId || randomUUID()]);
      }
      await client.query('COMMIT');
      return { ack: { status: 'OK' }, sessionToken: this.createSessionToken({ ...payload, mfaVerified: true }) };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally { client.release(); }
  }
}
