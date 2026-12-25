import {
  createHash,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { and, eq, gt, lt, sql } from 'drizzle-orm';
import { DATABASE } from '../database/database.tokens.js';
import { Inject } from '@nestjs/common';
import type { Database } from '../database/database.module.js';
import { authRateLimits, authSessions, googleAuthStates, users } from '../database/schemas/index.js';
import type { AuthUser } from './auth.types.js';

const SESSION_LIFETIME_MS = 1000 * 60 * 60 * 24 * 14;
const OAUTH_STATE_LIFETIME_MS = 1000 * 60 * 10;
const RATE_LIMIT_WINDOW_MS = 1000 * 60 * 15;
const RATE_LIMIT_ATTEMPTS = 10;

type GoogleIdentity = Readonly<{
  aud: string;
  email: string;
  email_verified: string;
  exp: string;
  iss: string;
  nonce: string;
  sub: string;
}>;

function derivePasswordKey(password: string, salt: string, keyLength: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, keyLength, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isGoogleIdentity(value: unknown): value is GoogleIdentity {
  return isRecord(value) &&
    typeof value.aud === 'string' &&
    typeof value.email === 'string' &&
    typeof value.email_verified === 'string' &&
    typeof value.exp === 'string' &&
    typeof value.iss === 'string' &&
    typeof value.nonce === 'string' &&
    typeof value.sub === 'string';
}

@Injectable()
export class AuthService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async signUp(emailInput: string, password: string, clientAddress: string): Promise<{ user: AuthUser; token: string }> {
    const email = this.normalizeEmail(emailInput);
    this.validateCredentials(email, password, true);
    await this.enforceRateLimit([`signup:${clientAddress}`]);
    const passwordHash = await this.hashPassword(password);
    try {
      const rows = await this.database
        .insert(users)
        .values({ email, passwordHash })
        .returning({ id: users.id, email: users.email, emailVerifiedAt: users.emailVerifiedAt });
      const user = rows[0];
      if (!user) throw new Error('The user insert returned no row');
      const token = await this.createSession(user.id);
      return {
        user: { id: user.id, email: user.email, emailVerified: false },
        token,
      };
    } catch (error: unknown) {
      if (this.isUniqueViolation(error)) throw new ConflictException('An account already uses this email');
      throw error;
    }
  }

  async signIn(emailInput: string, password: string, clientAddress: string): Promise<{ user: AuthUser; token: string }> {
    const email = this.normalizeEmail(emailInput);
    this.validateCredentials(email, password, false);
    await this.enforceRateLimit([`signin-address:${clientAddress}`, `signin-email:${email}`]);
    const foundRows = await this.database.select().from(users).where(eq(users.email, email)).limit(1);
    const found = foundRows[0];
    const valid = await this.verifyPassword(password, found?.passwordHash ?? null);
    if (!found || !valid) throw new UnauthorizedException('Invalid email or password');
    const token = await this.createSession(found.id);
    return {
      user: { id: found.id, email: found.email, emailVerified: found.emailVerifiedAt !== null },
      token,
    };
  }

  async signOut(token: string | undefined): Promise<void> {
    if (!token) return;
    await this.database.delete(authSessions).where(eq(authSessions.id, this.hashToken(token)));
  }

  async createGoogleAuthorization(clientAddress: string): Promise<string> {
    await this.enforceRateLimit([`google-start:${clientAddress}`]);
    const clientId = this.requiredEnvironment('GOOGLE_CLIENT_ID');
    const callbackUrl = this.googleCallbackUrl();
    const state = randomBytes(32).toString('base64url');
    const nonce = randomBytes(32).toString('base64url');
    const codeVerifier = randomBytes(48).toString('base64url');
    const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url');
    await this.database.delete(googleAuthStates).where(lt(googleAuthStates.expiresAt, new Date()));
    await this.database.insert(googleAuthStates).values({
      stateHash: this.hashToken(state),
      codeVerifier,
      nonce,
      expiresAt: new Date(Date.now() + OAUTH_STATE_LIFETIME_MS),
    });
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.search = new URLSearchParams({
      client_id: clientId,
      redirect_uri: callbackUrl,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      nonce,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      prompt: 'select_account',
    }).toString();
    return url.toString();
  }

  async finishGoogleAuthorization(
    code: string,
    state: string,
  ): Promise<{ user: AuthUser; token: string }> {
    const stateHash = this.hashToken(state);
    const stateRows = await this.database
      .delete(googleAuthStates)
      .where(and(eq(googleAuthStates.stateHash, stateHash), gt(googleAuthStates.expiresAt, new Date())))
      .returning({ codeVerifier: googleAuthStates.codeVerifier, nonce: googleAuthStates.nonce });
    const oauthState = stateRows[0];
    if (!oauthState) throw new UnauthorizedException('Google sign-in could not be verified');

    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: this.requiredEnvironment('GOOGLE_CLIENT_ID'),
        client_secret: this.requiredEnvironment('GOOGLE_CLIENT_SECRET'),
        redirect_uri: this.googleCallbackUrl(),
        grant_type: 'authorization_code',
        code_verifier: oauthState.codeVerifier,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!tokenResponse.ok) throw new UnauthorizedException('Google sign-in could not be completed');
    const tokens: unknown = await tokenResponse.json();
    if (!isRecord(tokens) || typeof tokens.id_token !== 'string') {
      throw new UnauthorizedException('Google sign-in could not be verified');
    }
    const identityResponse = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(tokens.id_token)}`,
      { signal: AbortSignal.timeout(10_000), cache: 'no-store' },
    );
    if (!identityResponse.ok) throw new UnauthorizedException('Google sign-in could not be verified');
    const identityValue: unknown = await identityResponse.json();
    if (!isGoogleIdentity(identityValue)) throw new UnauthorizedException('Google sign-in could not be verified');
    const identity = identityValue;
    const expiresAt = Number(identity.exp) * 1000;
    if (
      identity.aud !== this.requiredEnvironment('GOOGLE_CLIENT_ID') ||
      (identity.iss !== 'accounts.google.com' && identity.iss !== 'https://accounts.google.com') ||
      identity.nonce !== oauthState.nonce ||
      !Number.isFinite(expiresAt) || expiresAt <= Date.now() ||
      identity.email_verified !== 'true' ||
      typeof identity.sub !== 'string' || typeof identity.email !== 'string'
    ) {
      throw new UnauthorizedException('Google sign-in could not be verified');
    }

    const email = this.normalizeEmail(identity.email);
    const existing = await this.database.select().from(users).where(eq(users.googleSubject, identity.sub)).limit(1);
    let user = existing[0];
    if (!user) {
      const byEmail = await this.database.select().from(users).where(eq(users.email, email)).limit(1);
      if (byEmail[0]) throw new ConflictException('This email already has an account. Sign in with email first.');
      const created = await this.database
        .insert(users)
        .values({ email, googleSubject: identity.sub, emailVerifiedAt: new Date() })
        .returning();
      user = created[0];
    }
    if (!user) throw new UnauthorizedException('Google sign-in could not be completed');
    const token = await this.createSession(user.id);
    return { user: { id: user.id, email: user.email, emailVerified: true }, token };
  }

  private async createSession(userId: string): Promise<string> {
    const token = randomBytes(32).toString('base64url');
    await this.database.insert(authSessions).values({
      id: this.hashToken(token),
      userId,
      expiresAt: new Date(Date.now() + SESSION_LIFETIME_MS),
    });
    return token;
  }

  private async enforceRateLimit(keys: readonly string[]): Promise<void> {
    const now = new Date();
    await this.database
      .delete(authRateLimits)
      .where(lt(authRateLimits.windowStartedAt, new Date(now.getTime() - RATE_LIMIT_WINDOW_MS * 4)));
    const counts = await Promise.all(keys.map(async (key) => {
      const hashedKey = this.hashToken(key);
      const rows = await this.database
        .insert(authRateLimits)
        .values({ key: hashedKey, attempts: 1, windowStartedAt: now })
        .onConflictDoUpdate({
          target: authRateLimits.key,
          set: {
            attempts: sql`case when ${authRateLimits.windowStartedAt} <= now() - interval '15 minutes' then 1 else ${authRateLimits.attempts} + 1 end`,
            windowStartedAt: sql`case when ${authRateLimits.windowStartedAt} <= now() - interval '15 minutes' then now() else ${authRateLimits.windowStartedAt} end`,
          },
        })
        .returning({ attempts: authRateLimits.attempts });
      return rows[0]?.attempts ?? RATE_LIMIT_ATTEMPTS + 1;
    }));
    if (counts.some((count) => count > RATE_LIMIT_ATTEMPTS)) {
      throw new HttpException('Too many attempts. Try again later.', HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  private async hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16).toString('hex');
    const derived = await derivePasswordKey(password, salt, 64);
    return `scrypt$${salt}$${derived.toString('hex')}`;
  }

  private async verifyPassword(password: string, encoded: string | null): Promise<boolean> {
    const [algorithm, salt, expectedHex] = encoded?.split('$') ?? [];
    const effectiveSalt = algorithm === 'scrypt' && salt && expectedHex ? salt : 'workbasis-dummy-salt';
    const expected = algorithm === 'scrypt' && expectedHex ? Buffer.from(expectedHex, 'hex') : Buffer.alloc(64);
    const actual = await derivePasswordKey(password, effectiveSalt, 64);
    return expected.length === actual.length && timingSafeEqual(expected, actual) && algorithm === 'scrypt';
  }

  private validateCredentials(email: string, password: string, signUp: boolean): void {
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('Enter a valid email address');
    }
    if (password.length === 0 || Buffer.byteLength(password, 'utf8') > 4096) {
      throw new BadRequestException('Enter a valid password');
    }
    if (signUp && password.length < 12) {
      throw new BadRequestException('Use at least 12 characters for your password');
    }
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private isUniqueViolation(error: unknown): boolean {
    return typeof error === 'object' && error !== null && 'code' in error && error.code === '23505';
  }

  private requiredEnvironment(name: string): string {
    const value = process.env[name];
    if (!value) throw new Error(`${name} must be set to enable Google sign-in`);
    return value;
  }

  private googleCallbackUrl(): string {
    return `${process.env.BACKEND_URL ?? 'http://localhost:3001'}/v1/auth/google/callback`;
  }
}
