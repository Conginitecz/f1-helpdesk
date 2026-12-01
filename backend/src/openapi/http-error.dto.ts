import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** NestJS default HTTP exception body. */
export class HttpErrorDto {
  @ApiProperty()
  statusCode: number;

  @ApiProperty({
    description: 'Error message, or an array of class-validator messages for 400 responses.',
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
  })
  message: string | string[];

  @ApiPropertyOptional()
  error?: string;
}
