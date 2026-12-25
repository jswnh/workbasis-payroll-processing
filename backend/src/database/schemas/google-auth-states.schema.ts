import { pgTable, timestamp, varchar } from 'drizzle-orm/pg-core';

export const googleAuthStates = pgTable('google_auth_states', {
  stateHash: varchar('state_hash', { length: 64 }).primaryKey(),
  codeVerifier: varchar('code_verifier', { length: 128 }).notNull(),
  nonce: varchar('nonce', { length: 64 }).notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
});
