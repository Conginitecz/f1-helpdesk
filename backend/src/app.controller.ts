import { Controller, Get, VERSION_NEUTRAL } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service.js';

@ApiTags('Health')
@Controller({ version: VERSION_NEUTRAL })
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({ summary: 'Unversioned liveness probe' })
  @ApiOkResponse({ description: 'Plain-text hello payload.', schema: { type: 'string' } })
  getHello(): string {
    return this.appService.getHello();
  }
}
