import {
  Body,
  Controller,
  BadRequestException,
  ForbiddenException,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service.js';
import { PUBLIC_ROUTE } from './auth.guard.js';
import type { AuthUser } from './auth.types.js';

const SESSION_COOKIE = '__Host-workbasis-session';
const SESSION_LIFETIME_SECONDS = 60 * 60 * 24 * 14;

type CredentialsBody = Readonly<{ email: string; password: string }>;
const Public = () => SetMetadata(PUBLIC_ROUTE, true);

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('sign-up')
  async signUp(
    @Body() body: CredentialsBody,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ user: AuthUser }> {
    this.checkRequestOrigin(request);
    this.validateBody(body);
    const result = await this.authService.signUp(body.email, body.password, this.clientAddress(request));
    await this.authService.signOut(this.readSessionToken(request));
    this.setSessionCookie(response, result.token);
    return { user: result.user };
  }

  @Public()
  @Post('sign-in')
  @HttpCode(200)
  async signIn(
    @Body() body: CredentialsBody,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<{ user: AuthUser }> {
    this.checkRequestOrigin(request);
    this.validateBody(body);
    const result = await this.authService.signIn(body.email, body.password, this.clientAddress(request));
    await this.authService.signOut(this.readSessionToken(request));
    this.setSessionCookie(response, result.token);
    return { user: result.user };
  }

  @Public()
  @Post('sign-out')
  @HttpCode(204)
  async signOut(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    this.checkRequestOrigin(request);
    await this.authService.signOut(this.readSessionToken(request));
    response.clearCookie(SESSION_COOKIE, {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
    });
  }

  @Get('me')
  currentUser(@Req() request: Request): { user: AuthUser } {
    if (!request.authUser) throw new UnauthorizedException();
    return { user: request.authUser };
  }

  @Public()
  @Get('google/start')
  async googleStart(@Req() request: Request, @Res() response: Response): Promise<void> {
    try {
      response.redirect(302, await this.authService.createGoogleAuthorization(this.clientAddress(request)));
    } catch {
      response.redirect(302, `${this.frontendUrl()}/sign-in?error=google`);
    }
  }

  @Public()
  @Get('google/callback')
  async googleCallback(
    @Req() request: Request,
    @Res() response: Response,
  ): Promise<void> {
    const code = request.query.code;
    const state = request.query.state;
    if (typeof code !== 'string' || typeof state !== 'string') {
      response.redirect(302, `${this.frontendUrl()}/sign-in?error=google`);
      return;
    }
    try {
      const result = await this.authService.finishGoogleAuthorization(code, state);
      await this.authService.signOut(this.readSessionToken(request));
      this.setSessionCookie(response, result.token);
      response.redirect(302, `${this.frontendUrl()}/dashboard`);
    } catch {
      response.redirect(302, `${this.frontendUrl()}/sign-in?error=google`);
    }
  }

  private setSessionCookie(response: Response, token: string): void {
    response.cookie(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_LIFETIME_SECONDS * 1000,
    });
  }

  private readSessionToken(request: Request): string | undefined {
    const value = request.headers.cookie
      ?.split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${SESSION_COOKIE}=`))
      ?.slice(SESSION_COOKIE.length + 1);
    if (!value) return undefined;
    try {
      return decodeURIComponent(value);
    } catch {
      return undefined;
    }
  }

  private checkRequestOrigin(request: Request): void {
    const origin = request.headers.origin;
    if (origin && origin !== this.frontendUrl()) throw new ForbiddenException();
  }

  private validateBody(body: CredentialsBody): void {
    if (
      typeof body !== 'object' || body === null ||
      typeof body.email !== 'string' || typeof body.password !== 'string'
    ) {
      throw new BadRequestException('Enter an email address and password');
    }
  }

  private frontendUrl(): string {
    return (process.env.FRONTEND_URL ?? 'http://localhost:3000').replace(/\/$/, '');
  }

  private clientAddress(request: Request): string {
    return request.ip ?? request.socket.remoteAddress ?? 'unknown';
  }
}
