import { integer, pgTable, timestamp, varchar } from 'drizzle-orm/pg-core';

export const authRateLimits = pgTable('auth_rate_limits', {
  key: varchar('key', { length: 64 }).primaryKey(),
  attempts: integer('attempts').notNull(),
  windowStartedAt: timestamp('window_started_at', { withTimezone: true }).notNull(),
});
