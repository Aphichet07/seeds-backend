// Funding rounds and investor interest.
import {
  pgTable,
  unique,
  bigint,
  text,
  timestamp,
  index,
  foreignKey,
  check,
  boolean,
  uniqueIndex,
  char,
  integer,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { projects } from './projects.js';
import { users } from './users.js';

export const fundingRounds = pgTable(
  'funding_rounds',
  {
    id: bigint({ mode: 'number' })
      .primaryKey()
      .generatedAlwaysAsIdentity({
        name: 'funding_rounds_id_seq',
        startWith: 1,
        increment: 1,
        minValue: 1,
        cache: 1,
      }),
    projectId: bigint('project_id', { mode: 'number' }).notNull(),
    roundType: text('round_type').notNull(),
    targetMinor: bigint('target_minor', { mode: 'number' }),
    currency: char({ length: 3 }).default('THB').notNull(),
    status: text().default('open').notNull(),
    raisedMinor: bigint('raised_minor', { mode: 'number' })
      .default(0)
      .notNull(),
    backerCount: integer('backer_count').default(0).notNull(),
    committedMinor: bigint('committed_minor', { mode: 'number' })
      .default(0)
      .notNull(),
    isPublic: boolean('is_public').default(true).notNull(),
    description: text(),
    opensAt: timestamp('opens_at', { withTimezone: true, mode: 'string' }),
    closesAt: timestamp('closes_at', { withTimezone: true, mode: 'string' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('idx_rounds_status_close').using(
      'btree',
      table.status.asc().nullsLast().op('text_ops'),
      table.closesAt.asc().nullsLast().op('text_ops'),
    ),
    uniqueIndex('uq_one_open_round')
      .using('btree', table.projectId.asc().nullsLast().op('int8_ops'))
      .where(sql`(status = 'open'::text)`),
    foreignKey({
      columns: [table.projectId],
      foreignColumns: [projects.id],
      name: 'funding_rounds_project_id_fkey',
    }).onDelete('cascade'),
    check('funding_rounds_backer_count_check', sql`backer_count >= 0`),
    check(
      'funding_rounds_check',
      sql`(closes_at IS NULL) OR (opens_at IS NULL) OR (closes_at > opens_at)`,
    ),
    check(
      'funding_rounds_check1',
      sql`(status <> 'open'::text) OR ((target_minor IS NOT NULL) AND (closes_at IS NOT NULL))`,
    ),
    check('funding_rounds_committed_minor_check', sql`committed_minor >= 0`),
    check('funding_rounds_raised_minor_check', sql`raised_minor >= 0`),
    check(
      'funding_rounds_round_type_check',
      sql`round_type = ANY (ARRAY['grant'::text, 'pre_seed'::text, 'seed'::text, 'competition_prize'::text, 'other'::text])`,
    ),
    check(
      'funding_rounds_status_check',
      sql`status = ANY (ARRAY['draft'::text, 'open'::text, 'closed'::text, 'cancelled'::text])`,
    ),
    check('funding_rounds_target_minor_check', sql`target_minor > 0`),
  ],
).enableRLS();

export const fundingInterests = pgTable(
  'funding_interests',
  {
    id: bigint({ mode: 'number' })
      .primaryKey()
      .generatedAlwaysAsIdentity({
        name: 'funding_interests_id_seq',
        startWith: 1,
        increment: 1,
        minValue: 1,
        cache: 1,
      }),
    roundId: bigint('round_id', { mode: 'number' }).notNull(),
    investorUserId: bigint('investor_user_id', { mode: 'number' }).notNull(),
    amountMinor: bigint('amount_minor', { mode: 'number' }),
    status: text().default('interested').notNull(),
    message: text(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('idx_interests_investor').using(
      'btree',
      table.investorUserId.asc().nullsLast().op('int8_ops'),
      table.createdAt.desc().nullsFirst().op('int8_ops'),
    ),
    foreignKey({
      columns: [table.investorUserId],
      foreignColumns: [users.id],
      name: 'funding_interests_investor_user_id_fkey',
    }),
    foreignKey({
      columns: [table.roundId],
      foreignColumns: [fundingRounds.id],
      name: 'funding_interests_round_id_fkey',
    }).onDelete('cascade'),
    unique('funding_interests_round_id_investor_user_id_key').on(
      table.roundId,
      table.investorUserId,
    ),
    check('funding_interests_amount_minor_check', sql`amount_minor > 0`),
    check(
      'funding_interests_status_check',
      sql`status = ANY (ARRAY['interested'::text, 'in_discussion'::text, 'committed'::text, 'declined'::text, 'withdrawn'::text])`,
    ),
  ],
).enableRLS();
