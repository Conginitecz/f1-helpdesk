import { INestApplication, ValidationPipe, VersioningType } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export const DEFAULT_SWAGGER_PATH = '/api/docs';

export function isSwaggerEnabled(): boolean {
  const explicit = process.env.SWAGGER_ENABLED?.trim().toLowerCase();
  if (explicit === 'true' || explicit === '1') {
    return true;
  }
  if (explicit === 'false' || explicit === '0') {
    return false;
  }
  return process.env.NODE_ENV !== 'production';
}

export function swaggerPath(): string {
  const raw = process.env.SWAGGER_PATH?.trim() || DEFAULT_SWAGGER_PATH;
  return `/${raw.replace(/^\/+/, '').replace(/\/+$/, '')}`;
}

export function configureApp(
  app: INestApplication,
  options: { corsOrigins?: string[] } = {},
): void {
  if (options.corsOrigins) {
    app.enableCors({
      origin: options.corsOrigins,
      methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      credentials: true,
    });
  }

  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.enableVersioning({
    type: VersioningType.URI,
    prefix: 'v',
    defaultVersion: ('1'),
  });
}

export function setupSwagger(app: INestApplication): void {
  if (!isSwaggerEnabled()) {
    return;
  }

  const port = process.env.PORT ?? '3000';
  const serverUrl = (process.env.SWAGGER_SERVER_URL?.trim() || `http://localhost:${port}`).replace(
    /\/+$/,
    '',
  );
  const path = swaggerPath();
  const setupPath = path.replace(/^\/+/, '');

  const config = new DocumentBuilder()
    .setTitle('F1 Help Desk API')
    .setDescription(
      'HTTP API for the F1 Help Desk Super Admin and Admin operations dashboard. ' +
        'It covers authentication, locations, administrators, vendors and service engineers, ' +
        'inventory, master data, configuration, and status-change approvals. ' +
        'Product routes are URI-versioned under `/v1`. Authenticated routes expect a Bearer JWT ' +
        'issued by `POST /v1/auth/login`. Use Authorize in Swagger UI with that token; do not paste secrets into the spec.',
    )
    .setVersion(process.env.API_VERSION || '1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'JWT from POST /v1/auth/login. Send as Authorization: Bearer <token>.',
      },
      'bearer',
    )
    .addServer(serverUrl)
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup(setupPath, app, document, {
    customSiteTitle: 'F1 Help Desk API',
    swaggerOptions: {
      persistAuthorization: true,
    },
  });
}
