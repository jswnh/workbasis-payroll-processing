import { createHash } from 'node:crypto';
import { Inject, Injectable, UnauthorizedException, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { and, eq, gt } from 'drizzle-orm';
import type { Request } from 'express';
import { DATABASE } from '../database/database.tokens.js';
import type { Database } from '../database/database.module.js';
import { authSessions, users } from '../database/schemas/index.js';
import type { AuthUser } from './auth.types.js';

export const PUBLIC_ROUTE = 'auth:public';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(PUBLIC_ROUTE, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<Request>();
    const token = this.readCookie(request.headers.cookie, '__Host-workbasis-session');
    if (!token) throw new UnauthorizedException();

    const sessionId = createHash('sha256').update(token).digest('hex');
    const rows = await this.database
      .select({ id: users.id, email: users.email, emailVerifiedAt: users.emailVerifiedAt })
      .from(authSessions)
      .innerJoin(users, eq(authSessions.userId, users.id))
      .where(and(eq(authSessions.id, sessionId), gt(authSessions.expiresAt, new Date())))
      .limit(1);
    const found = rows[0];
    if (!found) throw new UnauthorizedException();
    const user: AuthUser = {
      id: found.id,
      email: found.email,
      emailVerified: found.emailVerifiedAt !== null,
    };
    request.authUser = user;
    return true;
  }

  private readCookie(header: string | undefined, name: string): string | undefined {
    if (!header) return undefined;
    for (const pair of header.split(';')) {
      const separator = pair.indexOf('=');
      if (separator < 0 || pair.slice(0, separator).trim() !== name) continue;
      const value = pair.slice(separator + 1).trim();
      try {
        return decodeURIComponent(value);
      } catch {
        return undefined;
      }
    }
    return undefined;
  }
}
