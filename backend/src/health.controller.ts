import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class HealthController {
  @Get()
  ping(): { status: 'ok'; message: 'pong' } {
    return { status: 'ok', message: 'pong' };
  }
}
