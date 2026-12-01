import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { AdminsService } from './admins.service.js';
import type { AdminResponse } from './admins.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { Role } from '../auth/roles.enum.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/authenticated-user.js';
import { CreateAdminDto } from './create-admin.dto.js';
import { AdminResponseDto } from '../openapi/response.dtos.js';
import {
  ApiBadRequestError,
  ApiConflictError,
  ApiJwtAndRole,
  ApiNotFoundError,
  ApiValidationError,
} from '../openapi/swagger.decorators.js';

/**
 * Super-admin-only admin management (docs §3).
 * Guards: JwtAuthGuard (valid token) then RolesGuard (role must be super_admin).
 * Applied at class level so every route is covered.
 */
@ApiTags('Admins')
@Controller('super-admin/admins')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SUPER_ADMIN)
@ApiJwtAndRole('super_admin')
export class AdminsController {
  constructor(private readonly adminsService: AdminsService) {}

  @Get()
  @ApiOperation({ summary: 'List all admins', description: 'password_hash is never returned.' })
  @ApiOkResponse({ type: AdminResponseDto, isArray: true })
  findAll(): Promise<AdminResponse[]> {
    return this.adminsService.findAll();
  }

  @Post()
  @ApiOperation({
    summary: 'Create an admin',
    description:
      'Password is hashed before storage. location_id must reference an existing active location. created_by_super_admin_id is taken from the JWT, not the body.',
  })
  @ApiCreatedResponse({ type: AdminResponseDto })
  @ApiValidationError()
  @ApiBadRequestError('location_id does not exist or is not active.')
  @ApiConflictError('Email or username already exists.')
  create(
    @Body() dto: CreateAdminDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AdminResponse> {
    return this.adminsService.create(dto, user.userId);
  }

  @Patch(':id/activate')
  @ApiOperation({ summary: 'Activate an admin', description: 'No-op if already active.' })
  @ApiParam({ name: 'id', type: Number })
  @ApiOkResponse({ type: AdminResponseDto })
  @ApiNotFoundError('Admin id was not found.')
  activate(@Param('id', ParseIntPipe) id: number): Promise<AdminResponse> {
    return this.adminsService.activate(id);
  }

  @Patch(':id/deactivate')
  @ApiOperation({ summary: 'Deactivate an admin', description: 'No-op if already inactive.' })
  @ApiParam({ name: 'id', type: Number })
  @ApiOkResponse({ type: AdminResponseDto })
  @ApiNotFoundError('Admin id was not found.')
  deactivate(@Param('id', ParseIntPipe) id: number): Promise<AdminResponse> {
    return this.adminsService.deactivate(id);
  }
}
