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
import { LocationsService } from './locations.service.js';
import type { LocationResponse } from './locations.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { Role } from '../auth/roles.enum.js';
import { CreateLocationDto } from './create-location.dto.js';
import { UpdateLocationDto } from './update-location.dto.js';
import { LocationResponseDto } from '../openapi/response.dtos.js';
import {
  ApiJwtAndRole,
  ApiNotFoundError,
  ApiValidationError,
} from '../openapi/swagger.decorators.js';

/**
 * Super-admin-only location management (docs §3).
 * Guards: JwtAuthGuard (valid token) then RolesGuard (role must be super_admin).
 */
@ApiTags('Locations')
@Controller('super-admin/locations')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SUPER_ADMIN)
@ApiJwtAndRole('super_admin')
export class LocationsController {
  constructor(private readonly locationsService: LocationsService) {}

  @Get()
  @ApiOperation({ summary: 'List all locations' })
  @ApiOkResponse({ type: LocationResponseDto, isArray: true })
  findAll(): Promise<LocationResponse[]> {
    return this.locationsService.findAll();
  }

  @Post()
  @ApiOperation({
    summary: 'Create a location',
    description: 'Duplicate names are allowed. is_active defaults to true.',
  })
  @ApiCreatedResponse({ type: LocationResponseDto })
  @ApiValidationError()
  create(@Body() dto: CreateLocationDto): Promise<LocationResponse> {
    return this.locationsService.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a location name or active flag' })
  @ApiParam({ name: 'id', type: Number })
  @ApiOkResponse({ type: LocationResponseDto })
  @ApiValidationError()
  @ApiNotFoundError('Location id was not found.')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateLocationDto,
  ): Promise<LocationResponse> {
    return this.locationsService.update(id, dto);
  }
}
