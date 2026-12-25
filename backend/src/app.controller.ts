import { Controller, Get, SetMetadata } from '@nestjs/common';
import { AppService } from './app.service.js';
import { PUBLIC_ROUTE } from './auth/auth.guard.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @SetMetadata(PUBLIC_ROUTE, true)
  getHello(): string {
    return this.appService.getHello();
  }
}
