import { Controller, Get, ServiceUnavailableException, SetMetadata } from '@nestjs/common';
import { DatabaseService } from './database/database.service.js';
import { PUBLIC_ROUTE } from './auth/auth.guard.js';

@Controller('health')
export class HealthController {
  constructor(private readonly databaseService: DatabaseService) {}

  @Get()
  @SetMetadata(PUBLIC_ROUTE, true)
  async ping(): Promise<{ status: 'ok'; database: 'ok' }> {
    try {
      await this.databaseService.checkConnection();
      return { status: 'ok', database: 'ok' };
    } catch {
      throw new ServiceUnavailableException({
        status: 'error',
        database: 'unavailable',
      });
    }
  }
}
