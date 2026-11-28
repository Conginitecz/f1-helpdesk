import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from '../auth/authenticated-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Role } from '../auth/roles.enum.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { ConfigurationsService } from './configurations.service.js';
import type { ConfigurationResponse } from './configurations.service.js';
import { CreateConfigurationDto } from './create-configuration.dto.js';
import { UpdateConfigurationDto } from './update-configuration.dto.js';
import { ConfigurationResponseDto } from '../openapi/response.dtos.js';
import {
  ApiBadRequestError,
  ApiConflictError,
  ApiJwtAndRole,
  ApiNotFoundError,
  ApiValidationError,
} from '../openapi/swagger.decorators.js';

@ApiTags('Configurations')
@Controller('super-admin/config')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SUPER_ADMIN)
@ApiJwtAndRole('super_admin')
export class ConfigurationsController {
  constructor(private readonly configurationsService: ConfigurationsService) {}

  @Get()
  @ApiOperation({ summary: 'List configuration keys' })
  @ApiOkResponse({ type: ConfigurationResponseDto, isArray: true })
  findAll(): Promise<ConfigurationResponse[]> {
    return this.configurationsService.findAll();
  }

  @Post()
  @ApiOperation({
    summary: 'Create a configuration key',
    description: 'updated_by_super_admin_id is taken from the JWT.',
  })
  @ApiCreatedResponse({ type: ConfigurationResponseDto })
  @ApiValidationError()
  @ApiConflictError('Configuration key already exists.')
  create(
    @Body() dto: CreateConfigurationDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ConfigurationResponse> {
    return this.configurationsService.create(dto, user.userId);
  }

  @Patch(':key')
  @ApiOperation({
    summary: 'Update a configuration value',
    description:
      'Only session_idle_timeout_minutes, max_vendor_attachment_mb, and default_timezone are editable.',
  })
  @ApiParam({ name: 'key', type: String })
  @ApiOkResponse({ type: ConfigurationResponseDto })
  @ApiValidationError()
  @ApiNotFoundError('Configuration key was not found.')
  @ApiBadRequestError('Configuration key is not editable.')
  update(
    @Param('key') key: string,
    @Body() dto: UpdateConfigurationDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ConfigurationResponse> {
    return this.configurationsService.update(key, dto, user.userId);
  }
}
