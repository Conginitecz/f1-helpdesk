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
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Role } from '../auth/roles.enum.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { CreateMasterDataDto, MASTER_DATA_TYPES } from './create-master-data.dto.js';
import { MasterDataService } from './master-data.service.js';
import type { MasterDataResponse } from './master-data.service.js';
import { UpdateMasterDataDto } from './update-master-data.dto.js';
import { MasterDataResponseDto } from '../openapi/response.dtos.js';
import {
  ApiConflictError,
  ApiJwtAndRole,
  ApiNotFoundError,
  ApiValidationError,
} from '../openapi/swagger.decorators.js';

@ApiTags('Master Data')
@Controller('super-admin/master-data')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SUPER_ADMIN)
@ApiJwtAndRole('super_admin')
export class MasterDataController {
  constructor(private readonly masterDataService: MasterDataService) {}

  @Get()
  @ApiOperation({ summary: 'List master data rows' })
  @ApiQuery({ name: 'type', required: false, enum: MASTER_DATA_TYPES })
  @ApiOkResponse({ type: MasterDataResponseDto, isArray: true })
  findAll(@Query('type') type?: string): Promise<MasterDataResponse[]> {
    return this.masterDataService.findAll(type);
  }

  @Post()
  @ApiOperation({ summary: 'Create a master data row' })
  @ApiCreatedResponse({ type: MasterDataResponseDto })
  @ApiValidationError()
  @ApiConflictError('A row with this type and text already exists.')
  create(@Body() dto: CreateMasterDataDto): Promise<MasterDataResponse> {
    return this.masterDataService.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a master data label' })
  @ApiParam({ name: 'id', type: Number })
  @ApiOkResponse({ type: MasterDataResponseDto })
  @ApiValidationError()
  @ApiNotFoundError('Master data row was not found.')
  @ApiConflictError('A row with this type and text already exists.')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateMasterDataDto,
  ): Promise<MasterDataResponse> {
    return this.masterDataService.update(id, dto);
  }
}

@ApiTags('Master Data')
@Controller('admin/master-data')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@ApiJwtAndRole('admin')
export class AdminMasterDataController {
  constructor(private readonly masterDataService: MasterDataService) {}

  @Get()
  @ApiOperation({
    summary: 'List active master data rows',
    description: 'Read-only. Used to populate dropdowns such as skills and categories.',
  })
  @ApiQuery({ name: 'type', required: false, enum: MASTER_DATA_TYPES })
  @ApiOkResponse({ type: MasterDataResponseDto, isArray: true })
  findActive(@Query('type') type?: string): Promise<MasterDataResponse[]> {
    return this.masterDataService.findActive(type);
  }
}
