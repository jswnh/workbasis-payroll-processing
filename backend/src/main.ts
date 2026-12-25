import { timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { VersioningType } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { apiReference } from '@scalar/nestjs-api-reference';
import { AppModule, ObserveInstrument } from './app.module.js';

function secureDocsAuth() {
  const username = process.env.API_DOCS_USERNAME;
  const password = process.env.API_DOCS_PASSWORD;
  if (!username || !password) return undefined;

  const matches = (provided: string, expected: string) => {
    const left = Buffer.from(provided);
    const right = Buffer.from(expected);
    return left.length === right.length && timingSafeEqual(left, right);
  };

  return (request: Request, response: Response, next: NextFunction) => {
    response.setHeader('Cache-Control', 'no-store');
    const authorization = request.headers.authorization;
    const [scheme, encoded] = authorization?.split(' ') ?? [];
    if (scheme !== 'Basic' || !encoded) {
      response.setHeader('WWW-Authenticate', 'Basic realm="API documentation"');
      response.sendStatus(401);
      return;
    }

    const decoded = Buffer.from(encoded, 'base64').toString('utf8');
    const separator = decoded.indexOf(':');
    const providedUsername = separator < 0 ? '' : decoded.slice(0, separator);
    const providedPassword = separator < 0 ? '' : decoded.slice(separator + 1);

    if (!matches(providedUsername, username) || !matches(providedPassword, password)) {
      response.setHeader('WWW-Authenticate', 'Basic realm="API documentation"');
      response.sendStatus(401);
      return;
    }
    next();
  };
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });
  const frontendUrl = (process.env.FRONTEND_URL ?? 'http://localhost:3000').replace(/\/$/, '');
  app.enableCors({ origin: frontendUrl, credentials: true });
  app.enableCsrfProtection({ trustedOrigins: [frontendUrl] });

  if (process.env.NODE_ENV !== 'production') {
    const docsAuth = secureDocsAuth();
    if (docsAuth) {
      // Protect the UIs and both document formats before registering routes.
      app.use(
        ['/api/docs', '/api/docs-json', '/api/docs-yaml', '/api/reference'],
        docsAuth,
      );

      const config = new DocumentBuilder()
        .setTitle('Payroll Processing API')
        .setDescription('Development API reference')
        .setVersion('1.0')
        .build();
      const document = SwaggerModule.createDocument(app, config);
      SwaggerModule.setup('api/docs', app, document, {
        jsonDocumentUrl: 'api/docs-json',
        yamlDocumentUrl: 'api/docs-yaml',
      });
      app.use('/api/reference', apiReference({ content: document }));
    }
  }

  await app.listen(process.env.PORT ?? 3001);
}
await bootstrap();
