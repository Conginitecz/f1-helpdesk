import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import type { AuthenticatedUser } from '../auth/authenticated-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Role } from '../auth/roles.enum.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { StatusRequestsService } from './status-requests.service.js';
import type { StatusRequestResponse } from './status-requests.service.js';
import { StatusRequestResponseDto } from '../openapi/response.dtos.js';
import {
  ApiBadRequestError,
  ApiConflictError,
  ApiJwtAndRole,
  ApiNotFoundError,
} from '../openapi/swagger.decorators.js';

@ApiTags('Status Requests')
@Controller('super-admin/status-requests')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SUPER_ADMIN)
@ApiJwtAndRole('super_admin')
export class StatusRequestsController {
  constructor(private readonly statusRequestsService: StatusRequestsService) {}

  @Get()
  @ApiOperation({ summary: 'List all status-change requests' })
  @ApiOkResponse({ type: StatusRequestResponseDto, isArray: true })
  findAll(): Promise<StatusRequestResponse[]> {
    return this.statusRequestsService.findAll();
  }

  @Patch(':id/approve')
  @ApiOperation({ summary: 'Approve a pending status-change request' })
  @ApiParam({ name: 'id', type: Number })
  @ApiOkResponse({ type: StatusRequestResponseDto })
  @ApiNotFoundError('Status request or related partner was not found.')
  @ApiConflictError('Request is already resolved, or partner lifecycle state is stale.')
  @ApiBadRequestError('Request type is unsupported or does not match the partner.')
  approve(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<StatusRequestResponse> {
    return this.statusRequestsService.approve(id, user.userId);
  }

  @Patch(':id/reject')
  @ApiOperation({ summary: 'Reject a pending status-change request' })
  @ApiParam({ name: 'id', type: Number })
  @ApiOkResponse({ type: StatusRequestResponseDto })
  @ApiNotFoundError('Status request or related partner was not found.')
  @ApiConflictError('Request is already resolved, or partner lifecycle state is stale.')
  @ApiBadRequestError('Request type is unsupported or does not match the partner.')
  reject(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<StatusRequestResponse> {
    return this.statusRequestsService.reject(id, user.userId);
  }
}

@ApiTags('Status Requests')
@Controller('admin/status-requests')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
@ApiJwtAndRole('admin')
export class AdminStatusRequestsController {
  constructor(private readonly statusRequestsService: StatusRequestsService) {}

  @Get()
  @ApiOperation({
    summary: 'List status-change requests submitted by the authenticated admin',
    description: 'Never returns another admin\'s requests.',
  })
  @ApiOkResponse({ type: StatusRequestResponseDto, isArray: true })
  findForAdmin(@CurrentUser() user: AuthenticatedUser): Promise<StatusRequestResponse[]> {
    return this.statusRequestsService.findForAdmin(user.userId);
  }
}