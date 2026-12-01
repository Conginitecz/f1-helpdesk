import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/authenticated-user.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Role } from '../auth/roles.enum.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { CreateInventoryDto } from './create-inventory.dto.js';
import { UpdateInventoryDto } from './update-inventory.dto.js';
import { InventoryResponse, InventoryService } from './inventory.service.js';
import { InventoryResponseDto } from '../openapi/response.dtos.js';
import {
  ApiBadRequestError,
  ApiJwtAndRole,
  ApiNotFoundError,
  ApiValidationError,
} from '../openapi/swagger.decorators.js';

@ApiTags('Inventory')
@Controller('super-admin/inventory')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SUPER_ADMIN)
@ApiJwtAndRole('super_admin')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  @ApiOperation({ summary: 'List inventory across locations' })
  @ApiQuery({ name: 'location_id', required: false, type: Number })
  @ApiOkResponse({ type: InventoryResponseDto, isArray: true })
  findAll(
    @Query('location_id', new ParseIntPipe({ optional: true })) locationId?: number,
  ): Promise<InventoryResponse[]> {
    return this.inventoryService.findAll(locationId);
  }

  @Post()
  @ApiOperation({
    summary: 'Create an inventory item',
    description: 'location_id is required for Super Admin creation.',
  })
  @ApiCreatedResponse({ type: InventoryResponseDto })
  @ApiValidationError()
  @ApiBadRequestError('location_id is missing, or the location is missing/inactive.')
  create(
    @Body() dto: CreateInventoryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<InventoryResponse> {
    return this.inventoryService.create(dto, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an inventory item' })
  @ApiParam({ name: 'id', type: Number })
  @ApiOkResponse({ type: InventoryResponseDto })
  @ApiValidationError()
  @ApiNotFoundError('Inventory item was not found.')
  @ApiBadRequestError('Referenced location is missing or inactive.')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateInventoryDto,
  ): Promise<InventoryResponse> {
    return this.inventoryService.update(id, dto);
  }
}

@ApiTags('Inventory')
@Controller('admin/inventory')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@ApiJwtAndRole('admin')
export class AdminInventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  @ApiOperation({
    summary: 'List inventory for the authenticated admin location',
    description: 'Location is taken from the admin record, not from the query string.',
  })
  @ApiOkResponse({ type: InventoryResponseDto, isArray: true })
  findForAdmin(@CurrentUser() user: AuthenticatedUser): Promise<InventoryResponse[]> {
    return this.inventoryService.findForAdmin(user.userId);
  }

  @Post()
  @ApiOperation({
    summary: 'Create inventory at the authenticated admin location',
    description: 'location_id in the body is not trusted; the admin home location is used.',
  })
  @ApiCreatedResponse({ type: InventoryResponseDto })
  @ApiValidationError()
  @ApiNotFoundError('Authenticated admin was not found or unavailable.')
  @ApiBadRequestError('Admin location is missing or inactive.')
  create(
    @Body() dto: CreateInventoryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<InventoryResponse> {
    return this.inventoryService.createForAdmin(dto, user);
  }
}
