import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from '../auth/authenticated-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Role } from '../auth/roles.enum.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { CreateVendorDto } from './create-vendor.dto.js';
import { CreateEngineerDto } from './create-engineer.dto.js';
import { CreateStatusRequestDto } from '../status-requests/create-status-request.dto.js';
import { PartnersService } from './partners.service.js';
import type { PartnerResponse } from './partners.service.js';
import type { StatusRequestResponse } from '../status-requests/status-requests.service.js';
import { PartnerResponseDto, StatusRequestResponseDto } from '../openapi/response.dtos.js';
import {
  ApiBadRequestError,
  ApiConflictError,
  ApiJwtAndRole,
  ApiNotFoundError,
  ApiValidationError,
} from '../openapi/swagger.decorators.js';

@ApiTags('Partners')
@Controller('super-admin/partners')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SUPER_ADMIN)
@ApiJwtAndRole('super_admin')
export class PartnersController {
  constructor(private readonly partnersService: PartnersService) {}

  @Get()
  @ApiOperation({
    summary: 'List all partners',
    description: 'Optional type filter is vendor or engineer (resolved via master_data codes).',
  })
  @ApiQuery({ name: 'type', required: false, enum: ['vendor', 'engineer'] })
  @ApiOkResponse({ type: PartnerResponseDto, isArray: true })
  @ApiBadRequestError('type is present but is not vendor or engineer.')
  findAll(@Query('type') type?: string): Promise<PartnerResponse[]> {
    return this.partnersService.findAll(type);
  }

  @Patch(':id/activate')
  @ApiOperation({ summary: 'Activate a partner immediately' })
  @ApiParam({ name: 'id', type: Number })
  @ApiOkResponse({ type: PartnerResponseDto })
  @ApiNotFoundError('Partner id was not found.')
  activate(@Param('id', ParseIntPipe) id: number): Promise<PartnerResponse> {
    return this.partnersService.setActive(id, true);
  }

  @Patch(':id/deactivate')
  @ApiOperation({ summary: 'Deactivate a partner immediately' })
  @ApiParam({ name: 'id', type: Number })
  @ApiOkResponse({ type: PartnerResponseDto })
  @ApiNotFoundError('Partner id was not found.')
  deactivate(@Param('id', ParseIntPipe) id: number): Promise<PartnerResponse> {
    return this.partnersService.setActive(id, false);
  }
}

@ApiTags('Partners')
@Controller('admin/partners')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@ApiJwtAndRole('admin')
export class AdminPartnersController {
  constructor(private readonly partnersService: PartnersService) {}

  @Get()
  @ApiOperation({
    summary: 'List partners owned by the authenticated admin',
    description: 'Vendors created by the admin, plus engineers created by the admin or under those vendors.',
  })
  @ApiQuery({ name: 'type', required: false, enum: ['vendor', 'engineer'] })
  @ApiOkResponse({ type: PartnerResponseDto, isArray: true })
  @ApiBadRequestError('type is present but is not vendor or engineer.')
  findForAdmin(
    @CurrentUser() user: AuthenticatedUser,
    @Query('type') type?: string,
  ): Promise<PartnerResponse[]> {
    return this.partnersService.findForAdmin(user.userId, type);
  }

  @Post()
  @ApiOperation({
    summary: 'Create a vendor for the authenticated admin',
    description: 'Creates a vendor partner row and the related vendor onboarding status request.',
  })
  @ApiCreatedResponse({ type: PartnerResponseDto })
  @ApiValidationError()
  @ApiConflictError('An equivalent pending request already exists.')
  create(
    @Body() dto: CreateVendorDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PartnerResponse> {
    return this.partnersService.createVendorForAdmin(dto, user.userId);
  }

  @Post('service-engineers')
  @ApiOperation({
    summary: 'Create a service engineer',
    description:
      'If vendor_id is set, the engineer is created under that vendor. Otherwise the engineer is created directly by the admin.',
  })
  @ApiCreatedResponse({ type: PartnerResponseDto })
  @ApiValidationError()
  @ApiBadRequestError('Vendor is not eligible, or the engineer payload is invalid for the target.')
  @ApiNotFoundError('Vendor partner was not found.')
  createEngineer(
    @Body() dto: CreateEngineerDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PartnerResponse> {
    if (dto.vendor_id) {
      return this.partnersService.createEngineerForVendor(user.userId, dto.vendor_id, dto);
    }
    return this.partnersService.createDirectEngineerForAdmin(user.userId, dto);
  }

  @Post(':vendorPartnerId/service-engineers')
  @ApiOperation({ summary: 'Create a service engineer under a vendor owned by the admin' })
  @ApiParam({ name: 'vendorPartnerId', type: Number })
  @ApiCreatedResponse({ type: PartnerResponseDto })
  @ApiValidationError()
  @ApiBadRequestError('Vendor is not eligible for service engineer creation.')
  @ApiNotFoundError('Vendor partner was not found.')
  createEngineerUnderVendor(
    @Param('vendorPartnerId', ParseIntPipe) vendorPartnerId: number,
    @Body() dto: CreateEngineerDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PartnerResponse> {
    return this.partnersService.createEngineerForVendor(user.userId, vendorPartnerId, dto);
  }

  @Post(':id/request-status-change')
  @ApiOperation({
    summary: 'Submit a partner status-change request',
    description: 'Body uses request_type and optional reason. The partner must be owned by the authenticated admin.',
  })
  @ApiParam({ name: 'id', type: Number })
  @ApiCreatedResponse({ type: StatusRequestResponseDto })
  @ApiValidationError()
  @ApiBadRequestError('Request type does not match the partner, or the partner is not eligible.')
  @ApiNotFoundError('Partner id was not found.')
  @ApiConflictError('An equivalent pending request already exists.')
  requestStatusChange(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateStatusRequestDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<StatusRequestResponse> {
    return this.partnersService.requestStatusChange(user.userId, id, dto);
  }
}
