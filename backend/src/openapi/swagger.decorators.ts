import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { HttpErrorDto } from './http-error.dto.js';

export function ApiJwtAuth() {
  return applyDecorators(
    ApiBearerAuth('bearer'),
    ApiUnauthorizedResponse({
      description: 'Missing, invalid, or expired Bearer token.',
      type: HttpErrorDto,
    }),
  );
}

export function ApiJwtAndRole(role: 'super_admin' | 'admin') {
  return applyDecorators(
    ApiJwtAuth(),
    ApiForbiddenResponse({
      description: `Authenticated user does not have the ${role} role.`,
      type: HttpErrorDto,
    }),
  );
}

export function ApiValidationError() {
  return ApiBadRequestResponse({
    description: 'Request body or query failed class-validator checks.',
    type: HttpErrorDto,
  });
}

export function ApiNotFoundError(description = 'Requested resource was not found.') {
  return ApiNotFoundResponse({ description, type: HttpErrorDto });
}

export function ApiConflictError(description = 'The request conflicts with existing data.') {
  return ApiConflictResponse({ description, type: HttpErrorDto });
}

export function ApiBadRequestError(description = 'The request is not valid for the current state.') {
  return ApiBadRequestResponse({ description, type: HttpErrorDto });
}
