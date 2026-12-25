import {
  Global,
  Inject,
  Injectable,
  Module,
  OnApplicationShutdown,
  type Provider,
} from '@nestjs/common';
import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres, { type Sql } from 'postgres';
import { DATABASE, DATABASE_CLIENT } from './database.tokens.js';
import { DatabaseRepository } from './database.repository.js';
import { DatabaseService } from './database.service.js';
import * as schema from './schemas/index.js';

export type Database = PostgresJsDatabase<typeof schema>;

const databaseProvider: Provider = {
  provide: DATABASE,
  inject: [DATABASE_CLIENT],
  useFactory: (client: Sql) => drizzle(client, { schema }) satisfies Database,
};

const clientProvider: Provider = {
  provide: DATABASE_CLIENT,
  useFactory: () => {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      throw new Error('DATABASE_URL must be set before the backend can start');
    }
    return postgres(databaseUrl, {
      max: 10,
      prepare: false,
      ssl: 'require',
      connect_timeout: 10,
      idle_timeout: 20,
    });
  },
};

@Injectable()
class DatabaseShutdown implements OnApplicationShutdown {
  constructor(@Inject(DATABASE_CLIENT) private readonly client: Sql) {}

  async onApplicationShutdown(): Promise<void> {
    await this.client.end({ timeout: 5 });
  }
}

@Global()
@Module({
  providers: [
    clientProvider,
    databaseProvider,
    DatabaseShutdown,
    DatabaseRepository,
    DatabaseService,
  ],
  exports: [DATABASE, DatabaseRepository, DatabaseService],
})
export class DatabaseModule {}
