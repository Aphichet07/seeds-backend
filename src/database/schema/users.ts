// User accounts, sign-in identities and profiles.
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
  uniqueIndex,
  smallint,
  numeric,
  char,
  primaryKey,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { citext } from './columns.js';
import { categories } from './taxonomy.js';
import { universities, universitySsoConfigs } from './universities.js';

export const users = pgTable(
  'users',
  {
    id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity({
      name: 'users_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    publicId: uuid('public_id').defaultRandom().notNull(),
    email: citext('email').notNull(),
    displayName: text('display_name').notNull(),
    avatarUrl: text('avatar_url'),
    bio: text(),
    role: text().notNull(),
    isAdmin: boolean('is_admin').default(false).notNull(),
    status: text().default('active').notNull(),
    lastLoginAt: timestamp('last_login_at', {
      withTimezone: true,
      mode: 'string',
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
    // scrypt hash จาก PasswordHasher; null = ไม่ได้สมัครด้วยรหัสผ่าน (Google/SSO อย่างเดียว)
    passwordHash: text('password_hash'),
    // null = ยังไม่ยืนยันอีเมล (Google/SSO ถือว่ายืนยันแล้วตั้งแต่สร้าง)
    emailVerifiedAt: timestamp('email_verified_at', {
      withTimezone: true,
      mode: 'string',
    }),
  },
  (table) => [
    index('idx_users_role')
      .using('btree', table.role.asc().nullsLast().op('text_ops'))
      .where(sql`(deleted_at IS NULL)`),
    uniqueIndex('uq_users_email_active')
      .using('btree', table.email.asc().nullsLast().op('citext_ops'))
      .where(sql`(deleted_at IS NULL)`),
    unique('users_public_id_key').on(table.publicId),
    check(
      'users_display_name_check',
      sql`(length(display_name) >= 1) AND (length(display_name) <= 100)`,
    ),
    check(
      'users_role_check',
      sql`role = ANY (ARRAY['student'::text, 'general'::text])`,
    ),
    check(
      'users_status_check',
      sql`status = ANY (ARRAY['active'::text, 'suspended'::text])`,
    ),
  ],
).enableRLS();

export const authIdentities = pgTable(
  'auth_identities',
  {
    id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity({
      name: 'auth_identities_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    provider: text().notNull(),
    ssoConfigId: bigint('sso_config_id', { mode: 'number' }),
    providerSubject: text('provider_subject').notNull(),
    providerEmail: citext('provider_email'),
    lastUsedAt: timestamp('last_used_at', {
      withTimezone: true,
      mode: 'string',
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('idx_identities_user').using(
      'btree',
      table.userId.asc().nullsLast().op('int8_ops'),
    ),
    uniqueIndex('uq_identity_google')
      .using('btree', table.providerSubject.asc().nullsLast().op('text_ops'))
      .where(sql`(provider = 'google'::text)`),
    uniqueIndex('uq_identity_sso')
      .using(
        'btree',
        table.ssoConfigId.asc().nullsLast().op('text_ops'),
        table.providerSubject.asc().nullsLast().op('text_ops'),
      )
      .where(sql`(provider = 'university_sso'::text)`),
    foreignKey({
      columns: [table.ssoConfigId],
      foreignColumns: [universitySsoConfigs.id],
      name: 'auth_identities_sso_config_id_fkey',
    }),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'auth_identities_user_id_fkey',
    }).onDelete('cascade'),
    check(
      'auth_identities_check',
      sql`(provider = 'university_sso'::text) = (sso_config_id IS NOT NULL)`,
    ),
    check(
      'auth_identities_provider_check',
      sql`provider = ANY (ARRAY['university_sso'::text, 'google'::text])`,
    ),
  ],
).enableRLS();

export const studentProfiles = pgTable(
  'student_profiles',
  {
    userId: bigint('user_id', { mode: 'number' }).primaryKey().notNull(),
    universityId: bigint('university_id', { mode: 'number' }).notNull(),
    faculty: text(),
    major: text(),
    graduationYear: smallint('graduation_year'),
    verifiedAt: timestamp('verified_at', {
      withTimezone: true,
      mode: 'string',
    }),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('idx_student_profiles_university').using(
      'btree',
      table.universityId.asc().nullsLast().op('int8_ops'),
    ),
    foreignKey({
      columns: [table.universityId],
      foreignColumns: [universities.id],
      name: 'student_profiles_university_id_fkey',
    }),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'student_profiles_user_id_fkey',
    }).onDelete('cascade'),
    check(
      'student_profiles_graduation_year_check',
      sql`(graduation_year >= 1990) AND (graduation_year <= 2100)`,
    ),
  ],
).enableRLS();

export const generalProfiles = pgTable(
  'general_profiles',
  {
    userId: bigint('user_id', { mode: 'number' }).primaryKey().notNull(),
    persona: text().default('other').notNull(),
    headline: text(),
    companyName: text('company_name'),
    jobTitle: text('job_title'),
    linkedinUrl: text('linkedin_url'),
    ticketMin: numeric('ticket_min', { precision: 14, scale: 2 }),
    ticketMax: numeric('ticket_max', { precision: 14, scale: 2 }),
    currency: char({ length: 3 }).default('THB').notNull(),
    openToContact: boolean('open_to_contact').default(true).notNull(),
    verifiedAt: timestamp('verified_at', {
      withTimezone: true,
      mode: 'string',
    }),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('idx_general_profiles_persona')
      .using('btree', table.persona.asc().nullsLast().op('text_ops'))
      .where(sql`open_to_contact`),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'general_profiles_user_id_fkey',
    }).onDelete('cascade'),
    check(
      'general_profiles_check',
      sql`(ticket_max IS NULL) OR (ticket_min IS NULL) OR (ticket_max >= ticket_min)`,
    ),
    check('general_profiles_headline_check', sql`length(headline) <= 150`),
    check(
      'general_profiles_persona_check',
      sql`persona = ANY (ARRAY['angel_investor'::text, 'mentor'::text, 'corporate'::text, 'government_officer'::text, 'other'::text])`,
    ),
    check('general_profiles_ticket_min_check', sql`ticket_min >= (0)::numeric`),
  ],
).enableRLS();

export const generalProfileInterests = pgTable(
  'general_profile_interests',
  {
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    categoryId: smallint('category_id').notNull(),
  },
  (table) => [
    index('idx_profile_interests_category').using(
      'btree',
      table.categoryId.asc().nullsLast().op('int2_ops'),
      table.userId.asc().nullsLast().op('int2_ops'),
    ),
    foreignKey({
      columns: [table.categoryId],
      foreignColumns: [categories.id],
      name: 'general_profile_interests_category_id_fkey',
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [generalProfiles.userId],
      name: 'general_profile_interests_user_id_fkey',
    }).onDelete('cascade'),
    primaryKey({
      columns: [table.userId, table.categoryId],
      name: 'general_profile_interests_pkey',
    }),
  ],
).enableRLS();

// ลิงก์ที่ส่งทางอีเมล (ยืนยันอีเมล / รีเซ็ตรหัสผ่าน) เก็บแค่ SHA-256 ของ token
// ตัว token จริงอยู่ในอีเมลเท่านั้น ใช้ผ่าน EmailTokenStore ของ @nestjs/authentication
export const emailTokens = pgTable(
  'email_tokens',
  {
    id: text().primaryKey(),
    purpose: text().notNull(),
    // users.public_id: id เดียวกับ sub ใน JWT
    userId: uuid('user_id').notNull(),
    email: citext('email').notNull(),
    fingerprint: text(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    index('idx_email_tokens_user').on(table.userId, table.purpose),
    index('idx_email_tokens_expires').on(table.expiresAt),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.publicId],
      name: 'email_tokens_user_id_fkey',
    }).onDelete('cascade'),
    check(
      'email_tokens_purpose_check',
      sql`purpose = ANY (ARRAY['password-reset'::text, 'email-verification'::text])`,
    ),
  ],
).enableRLS();
