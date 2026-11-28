import { describe, expect, it } from 'vitest';
import { Test } from '@nestjs/testing';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';

import { configureApp, isSwaggerEnabled, swaggerPath } from '../configure-app.js';
import { AppController } from '../app.controller.js';
import { AppService } from '../app.service.js';
import { AuthController } from '../auth/auth.controller.js';
import { AuthService } from '../auth/auth.service.js';
import { AdminsController } from '../admins/admins.controller.js';
import { AdminsService } from '../admins/admins.service.js';
import { AdminPartnersController, PartnersController } from '../partners/partners.controller.js';
import { PartnersService } from '../partners/partners.service.js';
import { LocationsController } from '../locations/locations.controller.js';
import { LocationsService } from '../locations/locations.service.js';
import { AdminMasterDataController, MasterDataController } from '../master-data/master-data.controller.js';
import { MasterDataService } from '../master-data/master-data.service.js';
import { AdminInventoryController, InventoryController } from '../inventory/inventory.controller.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { ConfigurationsController } from '../configurations/configurations.controller.js';
import { ConfigurationsService } from '../configurations/configurations.service.js';
import { AdminStatusRequestsController, StatusRequestsController } from '../status-requests/status-requests.controller.js';
import { StatusRequestsService } from '../status-requests/status-requests.service.js';

describe('Swagger and OpenAPI Specification Generation', () => {
  it('generates a complete, valid OpenAPI document with versioned routes and security schemes', async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [
        AppController,
        AuthController,
        AdminsController,
        PartnersController,
        AdminPartnersController,
        LocationsController,
        MasterDataController,
        AdminMasterDataController,
        InventoryController,
        AdminInventoryController,
        ConfigurationsController,
        StatusRequestsController,
        AdminStatusRequestsController,
      ],
      providers: [
        { provide: AppService, useValue: {} },
        { provide: AuthService, useValue: {} },
        { provide: AdminsService, useValue: {} },
        { provide: PartnersService, useValue: {} },
        { provide: LocationsService, useValue: {} },
        { provide: MasterDataService, useValue: {} },
        { provide: InventoryService, useValue: {} },
        { provide: ConfigurationsService, useValue: {} },
        { provide: StatusRequestsService, useValue: {} },
        { provide: JwtService, useValue: { verifyAsync: () => ({}) } },
        Reflector,
      ],
    }).compile();

    const app = moduleRef.createNestApplication();
    configureApp(app);

    const config = new DocumentBuilder()
      .setTitle('F1 Help Desk API')
      .setDescription('HTTP API for the F1 Help Desk Super Admin and Admin operations dashboard.')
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
      .addServer('http://localhost:3000')
      .build();

    const document = SwaggerModule.createDocument(app, config);
    expect(document).toBeDefined();
    expect(document.openapi).toMatch(/^3\./);
    expect(document.info.title).toBe('F1 Help Desk API');

    // 1. Bearer security scheme is defined
    expect(document.components?.securitySchemes?.bearer).toBeDefined();

    // 2. Unversioned root liveness probe is registered at /
    expect(document.paths['/']).toBeDefined();
    expect(document.paths['/']?.get).toBeDefined();
    expect(document.paths['/']?.get?.security).toBeUndefined();

    // 3. All product paths are URI-versioned under /v1/
    const allPaths = Object.keys(document.paths);
    const productPaths = allPaths.filter((p) => p !== '/');
    expect(productPaths.length).toBeGreaterThanOrEqual(27);
    for (const p of productPaths) {
      expect(p.startsWith('/v1/')).toBe(true);
      expect(p.startsWith('/v1/v1/')).toBe(false);
    }

    // 4. Verify total operations count is 35
    let operationCount = 0;
    const operationIds = new Set<string>();
    for (const methods of Object.values(document.paths)) {
      for (const op of Object.values(methods as Record<string, any>)) {
        operationCount++;
        if (op.operationId) {
          expect(operationIds.has(op.operationId)).toBe(false);
          operationIds.add(op.operationId);
        }
      }
    }
    expect(operationCount).toBe(35);

    // 5. Verify public vs protected routes
    const publicOps = ['GET /', 'POST /v1/auth/login', 'POST /v1/auth/logout'];
    for (const [path, methods] of Object.entries(document.paths)) {
      for (const [method, op] of Object.entries(methods as Record<string, any>)) {
        const key = `${method.toUpperCase()} ${path}`;
        if (publicOps.includes(key)) {
          expect(op.security).toBeUndefined();
        } else {
          expect(op.security).toEqual([{ bearer: [] }]);
        }
      }
    }

    // 6. Verify creation POST endpoints document 201 Created
    const creationPaths = [
      '/v1/super-admin/admins',
      '/v1/super-admin/locations',
      '/v1/super-admin/master-data',
      '/v1/super-admin/inventory',
      '/v1/admin/inventory',
      '/v1/super-admin/config',
      '/v1/admin/partners',
      '/v1/admin/partners/service-engineers',
      '/v1/admin/partners/{vendorPartnerId}/service-engineers',
      '/v1/admin/partners/{id}/request-status-change',
    ];
    for (const cp of creationPaths) {
      const op = document.paths[cp]?.post;
      expect(op, `Expected POST on ${cp}`).toBeDefined();
      expect(op?.responses?.['201'], `Expected 201 response on ${cp}`).toBeDefined();
    }

    // 7. Verify all schema references resolve
    const schemas = document.components?.schemas || {};
    expect(Object.keys(schemas).length).toBeGreaterThanOrEqual(28);

    const refRegex = /#\/components\/schemas\/([^"'\s]+)/g;
    const docString = JSON.stringify(document);
    let match: RegExpExecArray | null;
    while ((match = refRegex.exec(docString)) !== null) {
      const schemaName = match[1];
      expect(schemas[schemaName], `Broken $ref: #${schemaName}`).toBeDefined();
    }

    // 8. Verify nullable request DTO properties emit correct primitive types, not 'object'
    const vendorProps = (schemas['CreateVendorDto'] as any)?.properties || {};
    expect(vendorProps.email?.type).toBe('string');
    expect(vendorProps.email?.nullable).toBe(true);
    expect(vendorProps.address?.type).toBe('string');
    expect(vendorProps.address?.nullable).toBe(true);
    expect(vendorProps.skill_id?.type).toBe('number');
    expect(vendorProps.skill_id?.nullable).toBe(true);
    expect(vendorProps.category_id?.type).toBe('number');
    expect(vendorProps.category_id?.nullable).toBe(true);
    expect(vendorProps.reason?.type).toBe('string');
    expect(vendorProps.reason?.nullable).toBe(true);

    const engineerProps = (schemas['CreateEngineerDto'] as any)?.properties || {};
    expect(engineerProps.email?.type).toBe('string');
    expect(engineerProps.email?.nullable).toBe(true);
    expect(engineerProps.address?.type).toBe('string');
    expect(engineerProps.address?.nullable).toBe(true);
    expect(engineerProps.skill_id?.type).toBe('number');
    expect(engineerProps.skill_id?.nullable).toBe(true);
    expect(engineerProps.category_id?.type).toBe('number');
    expect(engineerProps.category_id?.nullable).toBe(true);
    expect(engineerProps.vendor_id?.type).toBe('number');
    expect(engineerProps.vendor_id?.nullable).toBe(true);

    const statusReqProps = (schemas['CreateStatusRequestDto'] as any)?.properties || {};
    expect(statusReqProps.reason?.type).toBe('string');
    expect(statusReqProps.reason?.nullable).toBe(true);

    await app.close();
  });

  it('evaluates swaggerPath and isSwaggerEnabled configuration cleanly', () => {
    expect(swaggerPath()).toBe('/api/docs');
    expect(typeof isSwaggerEnabled()).toBe('boolean');
  });
});
