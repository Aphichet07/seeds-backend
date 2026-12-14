// How users interact with projects: comments, likes, shares and wishlists.
import {
  pgTable,
  bigint,
  text,
  timestamp,
  index,
  foreignKey,
  check,
  primaryKey,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { projects } from './projects.js';
import { users } from './users.js';

export const comments = pgTable(
  'comments',
  {
    id: bigint({ mode: 'number' })
      .primaryKey()
      .generatedAlwaysAsIdentity({
        name: 'comments_id_seq',
        startWith: 1,
        increment: 1,
        minValue: 1,
        cache: 1,
      }),
    projectId: bigint('project_id', { mode: 'number' }).notNull(),
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    parentId: bigint('parent_id', { mode: 'number' }),
    body: text().notNull(),
    editedAt: timestamp('edited_at', { withTimezone: true, mode: 'string' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (table) => [
    index('idx_comments_parent')
      .using(
        'btree',
        table.parentId.asc().nullsLast().op('int8_ops'),
        table.createdAt.asc().nullsLast().op('int8_ops'),
      )
      .where(sql`(parent_id IS NOT NULL)`),
    index('idx_comments_project_time')
      .using(
        'btree',
        table.projectId.asc().nullsLast().op('timestamptz_ops'),
        table.createdAt.desc().nullsFirst().op('timestamptz_ops'),
      )
      .where(sql`(parent_id IS NULL)`),
    index('idx_comments_user').using(
      'btree',
      table.userId.asc().nullsLast().op('int8_ops'),
    ),
    foreignKey({
      columns: [table.parentId],
      foreignColumns: [table.id],
      name: 'comments_parent_id_fkey',
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.projectId],
      foreignColumns: [projects.id],
      name: 'comments_project_id_fkey',
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'comments_user_id_fkey',
    }),
    check(
      'comments_body_check',
      sql`(length(body) >= 1) AND (length(body) <= 5000)`,
    ),
    check('comments_check', sql`(parent_id IS NULL) OR (parent_id <> id)`),
  ],
).enableRLS();

export const projectLikes = pgTable(
  'project_likes',
  {
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    projectId: bigint('project_id', { mode: 'number' }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('idx_likes_project').using(
      'btree',
      table.projectId.asc().nullsLast().op('int8_ops'),
      table.createdAt.desc().nullsFirst().op('int8_ops'),
    ),
    foreignKey({
      columns: [table.projectId],
      foreignColumns: [projects.id],
      name: 'project_likes_project_id_fkey',
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'project_likes_user_id_fkey',
    }).onDelete('cascade'),
    primaryKey({
      columns: [table.userId, table.projectId],
      name: 'project_likes_pkey',
    }),
  ],
).enableRLS();

export const projectShares = pgTable(
  'project_shares',
  {
    id: bigint({ mode: 'number' })
      .primaryKey()
      .generatedAlwaysAsIdentity({
        name: 'project_shares_id_seq',
        startWith: 1,
        increment: 1,
        minValue: 1,
        cache: 1,
      }),
    projectId: bigint('project_id', { mode: 'number' }).notNull(),
    userId: bigint('user_id', { mode: 'number' }),
    channel: text().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('idx_shares_project_time').using(
      'btree',
      table.projectId.asc().nullsLast().op('int8_ops'),
      table.createdAt.desc().nullsFirst().op('int8_ops'),
    ),
    foreignKey({
      columns: [table.projectId],
      foreignColumns: [projects.id],
      name: 'project_shares_project_id_fkey',
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'project_shares_user_id_fkey',
    }).onDelete('set null'),
    check(
      'project_shares_channel_check',
      sql`channel = ANY (ARRAY['copy_link'::text, 'facebook'::text, 'line'::text, 'x'::text, 'linkedin'::text, 'email'::text, 'other'::text])`,
    ),
  ],
).enableRLS();

export const wishlistItems = pgTable(
  'wishlist_items',
  {
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    projectId: bigint('project_id', { mode: 'number' }).notNull(),
    note: text(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('idx_wishlist_project').using(
      'btree',
      table.projectId.asc().nullsLast().op('int8_ops'),
    ),
    index('idx_wishlist_user_time').using(
      'btree',
      table.userId.asc().nullsLast().op('int8_ops'),
      table.createdAt.desc().nullsFirst().op('timestamptz_ops'),
    ),
    foreignKey({
      columns: [table.projectId],
      foreignColumns: [projects.id],
      name: 'wishlist_items_project_id_fkey',
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'wishlist_items_user_id_fkey',
    }).onDelete('cascade'),
    primaryKey({
      columns: [table.userId, table.projectId],
      name: 'wishlist_items_pkey',
    }),
  ],
).enableRLS();
