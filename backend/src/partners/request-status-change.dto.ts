import { IsIn, IsNotEmpty, IsString } from 'class-validator';

/**
 * @deprecated Legacy Milestone 10 DTO. Superseded by CreateStatusRequestDto.
 * Retained for backward compatibility; not bound to active controller routes.
 */
export class RequestStatusChangeDto {
  @IsString()
  @IsNotEmpty({ message: 'action is required' })
  @IsIn(['activate', 'deactivate'], { message: 'action must be activate or deactivate' })
  action: 'activate' | 'deactivate';
}
