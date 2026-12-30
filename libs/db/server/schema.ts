import { sql } from 'drizzle-orm';
import {
  customType,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { authUsers } from 'drizzle-orm/supabase';

const bytea = customType<{ data: Buffer }>({ dataType: () => 'bytea' });

function instant(name: string) {
  return timestamp(name, { withTimezone: true });
}

function ownerId() {
  return uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' });
}

export const users = pgTable('users', {
  id: uuid('id')
    .primaryKey()
    .references(() => authUsers.id, { onDelete: 'cascade' }),
  mcpTokenHash: bytea('mcp_token_hash').unique(),
  mcpTokenLastUsedAt: instant('mcp_token_last_used_at'),
  // SHA-256 of the user's encryption key, never the key itself.
  encryptionKeyHash: bytea('encryption_key_hash'),
  savedKey: bytea('saved_key'),
  rateLimitAt: instant('rate_limit_at').notNull().defaultNow(),
  createdAt: instant('created_at').notNull().defaultNow(),
});

export const entries = pgTable(
  'entries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: ownerId(),
    payload: bytea('payload').notNull(),
    createdAt: instant('created_at').notNull().defaultNow(),
    updatedAt: instant('updated_at')
      .notNull()
      .defaultNow()
      .$onUpdate(() => sql`now()`),
  },
  (table) => [index('entries_user_id_index').on(table.userId)]
);

export const operation = pgEnum('operation', [
  'push',
  'pull',
  'export',
  'restore',
]);

// Kept when an account is deleted, so that signing up again does not reset its limits.
export const githubAccounts = pgTable('github_accounts', {
  // HMAC of the GitHub user id, never the id itself.
  idHash: bytea('id_hash').primaryKey(),
  weekStart: instant('week_start').notNull(),
  weeklyPushes: integer('weekly_pushes').notNull(),
  createdAt: instant('created_at').notNull().defaultNow(),
});

// One row per operation. The LLM columns are filled only where a model ran.
export const usage = pgTable(
  'usage',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: ownerId(),
    operation: operation('operation').notNull(),
    model: text('model'),
    inputTokens: integer('input_tokens'),
    outputTokens: integer('output_tokens'),
    costMicroUsd: integer('cost_micro_usd'),
    createdAt: instant('created_at').notNull().defaultNow(),
  },
  (table) => [
    index('usage_user_id_created_at_index').on(table.userId, table.createdAt),
  ]
);
