// Universities and their single sign-on settings.
import {
  pgTable,
  unique,
  bigint,
  uuid,
  text,
  timestamp,
  index,
  foreignKey,
  check,
  boolean,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { citext } from './columns.js';

export const universities = pgTable(
  'universities',
  {
    id: bigint({ mode: 'number' })
      .primaryKey()
      .generatedAlwaysAsIdentity({
        name: 'universities_id_seq',
        startWith: 1,
        increment: 1,
        minValue: 1,
        cache: 1,
      }),
    publicId: uuid('public_id').defaultRandom().notNull(),
    nameTh: text('name_th').notNull(),
    nameEn: text('name_en').notNull(),
    slug: text().notNull(),
    websiteUrl: text('website_url'),
    logoUrl: text('logo_url'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    unique('universities_public_id_key').on(table.publicId),
    unique('universities_slug_key').on(table.slug),
  ],
).enableRLS();

export const universitySsoConfigs = pgTable(
  'university_sso_configs',
  {
    id: bigint({ mode: 'number' })
      .primaryKey()
      .generatedAlwaysAsIdentity({
        name: 'university_sso_configs_id_seq',
        startWith: 1,
        increment: 1,
        minValue: 1,
        cache: 1,
      }),
    universityId: bigint('university_id', { mode: 'number' }).notNull(),
    protocol: text().notNull(),
    issuer: text().notNull(),
    emailDomain: citext('email_domain').notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('idx_sso_configs_university').using(
      'btree',
      table.universityId.asc().nullsLast().op('int8_ops'),
    ),
    foreignKey({
      columns: [table.universityId],
      foreignColumns: [universities.id],
      name: 'university_sso_configs_university_id_fkey',
    }).onDelete('cascade'),
    unique('university_sso_configs_issuer_key').on(table.issuer),
    unique('university_sso_configs_email_domain_key').on(table.emailDomain),
    check(
      'university_sso_configs_protocol_check',
      sql`protocol = ANY (ARRAY['oidc'::text, 'saml'::text])`,
    ),
  ],
).enableRLS();
