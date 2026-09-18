import 'dotenv/config';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import { EnvConfig } from './config/env.validation';
import { ZodExceptionFilter } from './common/filters/zod-expection.filter';

async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter(),
  );

  app.useGlobalFilters(new ZodExceptionFilter())

  const configService = app.get<ConfigService<EnvConfig, true>>(ConfigService);
  
  const port = configService.get('PORT', { infer: true });
  const host = configService.get('HOST', { infer: true });

  await app.listen(port, host);
  
  console.log(`✅ IncidentLens API is running on: http://${host}:${port}`);
  console.log(`🌍 Environment: ${configService.get('NODE_ENV', { infer: true })}`);
}

bootstrap();