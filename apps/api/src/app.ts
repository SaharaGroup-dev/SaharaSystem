import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import express from 'express';
import { AppModule } from './app.module';

export async function createApp(options: { builtWeb?: boolean; swagger?: boolean; quiet?: boolean } = {}) {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: options.quiet ? false : undefined,
  });
  app.disable('x-powered-by');
  app.setGlobalPrefix('api');
  app.use((_request: express.Request, response: express.Response, next: express.NextFunction) => {
    response.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  if (options.swagger) {
    const config = new DocumentBuilder().setTitle('ARA Innovation API').setVersion('0.1.0').build();
    SwaggerModule.setup('api/docs', app, () => SwaggerModule.createDocument(app, config));
  }

  if (options.builtWeb) {
    const web = resolve(__dirname, '../../web/dist');
    const index = resolve(web, 'index.html');
    if (!existsSync(index)) throw new Error('Build frontend belum tersedia. Jalankan pnpm build.');
    const serveStatic = express.static(web, { index: false, redirect: false });
    app.use((request: express.Request, response: express.Response, next: express.NextFunction) => {
      if (/^\/api(?:\/|$)/i.test(request.path)) return next();
      serveStatic(request, response, next);
    });
    app.use((request: express.Request, response: express.Response, next: express.NextFunction) => {
      const navigation = ['GET', 'HEAD'].includes(request.method) && request.accepts('html');
      if (!navigation || /^\/api(?:\/|$)/i.test(request.path) || /\.[^/]+$/.test(request.path)) return next();
      response.sendFile(index);
    });
  }

  return app;
}
