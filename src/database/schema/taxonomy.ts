// Categories and tags used to classify projects.
import {
  pgTable,
  unique,
  bigint,
  text,
  check,
  smallint,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { citext } from './columns.js';

export const categories = pgTable(
  'categories',
  {
    id: smallint()
      .primaryKey()
      .generatedAlwaysAsIdentity({
        name: 'categories_id_seq',
        startWith: 1,
        increment: 1,
        minValue: 1,
        maxValue: 32767,
        cache: 1,
      }),
    slug: text().notNull(),
    nameTh: text('name_th').notNull(),
    nameEn: text('name_en').notNull(),
    sortOrder: smallint('sort_order').default(0).notNull(),
  },
  (table) => [unique('categories_slug_key').on(table.slug)],
).enableRLS();

export const tags = pgTable(
  'tags',
  {
    id: bigint({ mode: 'number' })
      .primaryKey()
      .generatedAlwaysAsIdentity({
        name: 'tags_id_seq',
        startWith: 1,
        increment: 1,
        minValue: 1,
        cache: 1,
      }),
    name: citext('name').notNull(),
  },
  (table) => [
    unique('tags_name_key').on(table.name),
    check(
      'tags_name_check',
      sql`(length((name)::text) >= 1) AND (length((name)::text) <= 50)`,
    ),
  ],
).enableRLS();
