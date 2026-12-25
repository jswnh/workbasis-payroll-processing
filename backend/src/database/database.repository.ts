import { Inject, Injectable } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import { DATABASE } from './database.tokens.js';
import type { Database } from './database.module.js';

@Injectable()
export class DatabaseRepository {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async isAvailable(): Promise<boolean> {
    await this.database.execute(sql`select 1`);
    return true;
  }
}
