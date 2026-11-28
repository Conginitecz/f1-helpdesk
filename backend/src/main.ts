import 'dotenv/config';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { AppModule } from './app.module.js';
import { configureApp, isSwaggerEnabled, setupSwagger, swaggerPath } from './configure-app.js';

async function bootstrap() {
  if (!process.env.DATABASE_URL_UNPOOLED) {
    throw new Error('DATABASE_URL_UNPOOLED is not set in the environment (.env)');
  }
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not set in the environment (.env)');
  }
  if (!process.env.CORS_ALLOWED_ORIGINS) {
    throw new Error('CORS_ALLOWED_ORIGINS is not set in the environment (.env)');
  }
  const allowedOrigins = process.env.CORS_ALLOWED_ORIGINS.split(';').filter(
    (url) => url.trim() !== '',
  );

  const app = await NestFactory.create(AppModule);
  configureApp(app, { corsOrigins: allowedOrigins });
  setupSwagger(app);

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  Logger.log(`F1 Help Desk backend listening on port ${port}`);
  if (isSwaggerEnabled()) {
    const docsPath = swaggerPath();
    Logger.log(`Swagger UI: http://localhost:${port}${docsPath}`);
    Logger.log(`OpenAPI JSON: http://localhost:${port}${docsPath}-json`);
  }
  const dataSource = app.get(DataSource);
  Logger.log(`Database connection established: ${dataSource.isInitialized}`);
}
await bootstrap();
