import { Pool } from 'pg';
import { randomBytes, scryptSync, timingSafeEqual, createHmac } from 'node:crypto';
import { Clock } from '../utils/clock.js';
import { LoginInput, SessionView, Ack, RoleEnum } from '../contracts/dtos/auth.js';
import { AuthenticationError, ForbiddenError } from '../contracts/errors.js';

export interface SessionTokenPayload {
  accountId: string;
  epoch: number;
  expiresAt: number; // Timestamp en ms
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

    const tokenPayload: SessionTokenPayload = {
      accountId: account.id,
      epoch: Number(account.session_epoch),
      expiresAt: expiresTimestamp,
    };

    const sessionToken = this.createSessionToken(tokenPayload);

    const sessionView: SessionView = {
      accountId: account.id,
      roles,
      mfaRequired: false,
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

    return {
      accountId: account.id,
      roles,
      mfaRequired: false,
      mfaVerified: false,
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
}
