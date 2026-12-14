// Projects and everything owned by a project: team, invitations, links, milestones, updates, media and awards.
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
  integer,
  date,
  primaryKey,
  type PgTableExtraConfigValue,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { citext } from './columns.js';
import { categories, tags } from './taxonomy.js';
import { universities } from './universities.js';
import { users } from './users.js';

export const projects = pgTable(
  'projects',
  {
    id: bigint({ mode: 'number' })
      .primaryKey()
      .generatedAlwaysAsIdentity({
        name: 'projects_id_seq',
        startWith: 1,
        increment: 1,
        minValue: 1,
        cache: 1,
      }),
    publicId: uuid('public_id').defaultRandom().notNull(),
    slug: text().notNull(),
    title: text().notNull(),
    tagline: text(),
    description: text(),
    problem: text(),
    targetAudience: text('target_audience'),
    solution: text(),
    categoryId: smallint('category_id'),
    universityId: bigint('university_id', { mode: 'number' }),
    stage: text().default('idea').notNull(),
    status: text().default('draft').notNull(),
    coverMediaId: bigint('cover_media_id', { mode: 'number' }),
    createdBy: bigint('created_by', { mode: 'number' }).notNull(),
    publishedAt: timestamp('published_at', {
      withTimezone: true,
      mode: 'string',
    }),
    likeCount: integer('like_count').default(0).notNull(),
    commentCount: integer('comment_count').default(0).notNull(),
    shareCount: integer('share_count').default(0).notNull(),
    wishlistCount: integer('wishlist_count').default(0).notNull(),
    viewCount: bigint('view_count', { mode: 'number' }).default(0).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (table): PgTableExtraConfigValue[] => [
    index('idx_projects_category_newest')
      .using(
        'btree',
        table.categoryId.asc().nullsLast().op('int2_ops'),
        table.publishedAt.desc().nullsFirst().op('timestamptz_ops'),
      )
      .where(sql`((status = 'published'::text) AND (deleted_at IS NULL))`),
    index('idx_projects_created_by').using(
      'btree',
      table.createdBy.asc().nullsLast().op('int8_ops'),
    ),
    index('idx_projects_feed_newest')
      .using(
        'btree',
        table.publishedAt.desc().nullsFirst().op('int8_ops'),
        table.id.desc().nullsFirst().op('int8_ops'),
      )
      .where(sql`((status = 'published'::text) AND (deleted_at IS NULL))`),
    index('idx_projects_feed_popular')
      .using(
        'btree',
        table.likeCount.desc().nullsFirst().op('int4_ops'),
        table.id.desc().nullsFirst().op('int4_ops'),
      )
      .where(sql`((status = 'published'::text) AND (deleted_at IS NULL))`),
    index('idx_projects_stage')
      .using(
        'btree',
        table.stage.asc().nullsLast().op('timestamptz_ops'),
        table.publishedAt.desc().nullsFirst().op('text_ops'),
      )
      .where(sql`((status = 'published'::text) AND (deleted_at IS NULL))`),
    index('idx_projects_tagline_trgm').using(
      'gin',
      table.tagline.asc().nullsLast().op('gin_trgm_ops'),
    ),
    index('idx_projects_title_trgm').using(
      'gin',
      table.title.asc().nullsLast().op('gin_trgm_ops'),
    ),
    index('idx_projects_university_newest')
      .using(
        'btree',
        table.universityId.asc().nullsLast().op('int8_ops'),
        table.publishedAt.desc().nullsFirst().op('int8_ops'),
      )
      .where(sql`((status = 'published'::text) AND (deleted_at IS NULL))`),
    foreignKey({
      columns: [table.coverMediaId],
      foreignColumns: [projectMedia.id],
      name: 'fk_projects_cover_media',
    }).onDelete('set null'),
    foreignKey({
      columns: [table.categoryId],
      foreignColumns: [categories.id],
      name: 'projects_category_id_fkey',
    }),
    foreignKey({
      columns: [table.createdBy],
      foreignColumns: [users.id],
      name: 'projects_created_by_fkey',
    }),
    foreignKey({
      columns: [table.universityId],
      foreignColumns: [universities.id],
      name: 'projects_university_id_fkey',
    }),
    unique('projects_public_id_key').on(table.publicId),
    unique('projects_slug_key').on(table.slug),
    check(
      'projects_check',
      sql`(status <> 'published'::text) OR (published_at IS NOT NULL)`,
    ),
    check('projects_comment_count_check', sql`comment_count >= 0`),
    check('projects_like_count_check', sql`like_count >= 0`),
    check('projects_problem_check', sql`length(problem) <= 3000`),
    check('projects_share_count_check', sql`share_count >= 0`),
    check('projects_solution_check', sql`length(solution) <= 3000`),
    check(
      'projects_stage_check',
      sql`stage = ANY (ARRAY['idea'::text, 'prototype'::text, 'mvp'::text, 'early_traction'::text, 'growth'::text])`,
    ),
    check(
      'projects_status_check',
      sql`status = ANY (ARRAY['draft'::text, 'published'::text, 'archived'::text])`,
    ),
    check('projects_tagline_check', sql`length(tagline) <= 280`),
    check(
      'projects_target_audience_check',
      sql`length(target_audience) <= 2000`,
    ),
    check(
      'projects_title_check',
      sql`(length(title) >= 1) AND (length(title) <= 150)`,
    ),
    check('projects_view_count_check', sql`view_count >= 0`),
    check('projects_wishlist_count_check', sql`wishlist_count >= 0`),
  ],
).enableRLS();

export const projectMembers = pgTable(
  'project_members',
  {
    projectId: bigint('project_id', { mode: 'number' }).notNull(),
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    role: text().default('member').notNull(),
    position: text(),
    joinedAt: timestamp('joined_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('idx_project_members_user').using(
      'btree',
      table.userId.asc().nullsLast().op('int8_ops'),
    ),
    uniqueIndex('uq_project_one_owner')
      .using('btree', table.projectId.asc().nullsLast().op('int8_ops'))
      .where(sql`(role = 'owner'::text)`),
    foreignKey({
      columns: [table.projectId],
      foreignColumns: [projects.id],
      name: 'project_members_project_id_fkey',
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'project_members_user_id_fkey',
    }).onDelete('cascade'),
    primaryKey({
      columns: [table.projectId, table.userId],
      name: 'project_members_pkey',
    }),
    check(
      'project_members_role_check',
      sql`role = ANY (ARRAY['owner'::text, 'editor'::text, 'member'::text])`,
    ),
  ],
).enableRLS();

export const projectInvitations = pgTable(
  'project_invitations',
  {
    id: bigint({ mode: 'number' })
      .primaryKey()
      .generatedAlwaysAsIdentity({
        name: 'project_invitations_id_seq',
        startWith: 1,
        increment: 1,
        minValue: 1,
        cache: 1,
      }),
    projectId: bigint('project_id', { mode: 'number' }).notNull(),
    invitedEmail: citext('invited_email').notNull(),
    invitedUserId: bigint('invited_user_id', { mode: 'number' }),
    invitedBy: bigint('invited_by', { mode: 'number' }).notNull(),
    role: text().default('member').notNull(),
    position: text(),
    message: text(),
    tokenHash: text('token_hash').notNull(),
    status: text().default('pending').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'string' })
      .default(sql`(now() + '7 days'::interval)`)
      .notNull(),
    respondedAt: timestamp('responded_at', {
      withTimezone: true,
      mode: 'string',
    }),
    acceptedUserId: bigint('accepted_user_id', { mode: 'number' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('idx_invitations_email_pending')
      .using('btree', table.invitedEmail.asc().nullsLast().op('citext_ops'))
      .where(sql`(status = 'pending'::text)`),
    index('idx_invitations_project').using(
      'btree',
      table.projectId.asc().nullsLast().op('int8_ops'),
      table.createdAt.desc().nullsFirst().op('timestamptz_ops'),
    ),
    index('idx_invitations_user_pending')
      .using('btree', table.invitedUserId.asc().nullsLast().op('int8_ops'))
      .where(
        sql`((status = 'pending'::text) AND (invited_user_id IS NOT NULL))`,
      ),
    uniqueIndex('uq_invitation_pending')
      .using(
        'btree',
        table.projectId.asc().nullsLast().op('citext_ops'),
        table.invitedEmail.asc().nullsLast().op('citext_ops'),
      )
      .where(sql`(status = 'pending'::text)`),
    foreignKey({
      columns: [table.acceptedUserId],
      foreignColumns: [users.id],
      name: 'project_invitations_accepted_user_id_fkey',
    }).onDelete('set null'),
    foreignKey({
      columns: [table.invitedBy],
      foreignColumns: [users.id],
      name: 'project_invitations_invited_by_fkey',
    }),
    foreignKey({
      columns: [table.invitedUserId],
      foreignColumns: [users.id],
      name: 'project_invitations_invited_user_id_fkey',
    }).onDelete('set null'),
    foreignKey({
      columns: [table.projectId],
      foreignColumns: [projects.id],
      name: 'project_invitations_project_id_fkey',
    }).onDelete('cascade'),
    unique('project_invitations_token_hash_key').on(table.tokenHash),
    check(
      'project_invitations_check',
      sql`(status = 'pending'::text) OR (status = 'expired'::text) OR (responded_at IS NOT NULL)`,
    ),
    check(
      'project_invitations_check1',
      sql`(status = 'accepted'::text) = (accepted_user_id IS NOT NULL)`,
    ),
    check('project_invitations_message_check', sql`length(message) <= 1000`),
    check(
      'project_invitations_role_check',
      sql`role = ANY (ARRAY['editor'::text, 'member'::text])`,
    ),
    check(
      'project_invitations_status_check',
      sql`status = ANY (ARRAY['pending'::text, 'accepted'::text, 'declined'::text, 'revoked'::text, 'expired'::text])`,
    ),
  ],
).enableRLS();

export const projectTags = pgTable(
  'project_tags',
  {
    projectId: bigint('project_id', { mode: 'number' }).notNull(),
    tagId: bigint('tag_id', { mode: 'number' }).notNull(),
  },
  (table) => [
    index('idx_project_tags_tag').using(
      'btree',
      table.tagId.asc().nullsLast().op('int8_ops'),
      table.projectId.asc().nullsLast().op('int8_ops'),
    ),
    foreignKey({
      columns: [table.projectId],
      foreignColumns: [projects.id],
      name: 'project_tags_project_id_fkey',
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.tagId],
      foreignColumns: [tags.id],
      name: 'project_tags_tag_id_fkey',
    }).onDelete('cascade'),
    primaryKey({
      columns: [table.projectId, table.tagId],
      name: 'project_tags_pkey',
    }),
  ],
).enableRLS();

export const projectLinks = pgTable(
  'project_links',
  {
    id: bigint({ mode: 'number' })
      .primaryKey()
      .generatedAlwaysAsIdentity({
        name: 'project_links_id_seq',
        startWith: 1,
        increment: 1,
        minValue: 1,
        cache: 1,
      }),
    projectId: bigint('project_id', { mode: 'number' }).notNull(),
    linkType: text('link_type').notNull(),
    url: text().notNull(),
    label: text(),
    sortOrder: smallint('sort_order').default(0).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('idx_links_project').using(
      'btree',
      table.projectId.asc().nullsLast().op('int2_ops'),
      table.sortOrder.asc().nullsLast().op('int8_ops'),
    ),
    foreignKey({
      columns: [table.projectId],
      foreignColumns: [projects.id],
      name: 'project_links_project_id_fkey',
    }).onDelete('cascade'),
    unique('project_links_project_id_url_key').on(table.projectId, table.url),
    check('project_links_label_check', sql`length(label) <= 100`),
    check(
      'project_links_link_type_check',
      sql`link_type = ANY (ARRAY['website'::text, 'demo'::text, 'app_store'::text, 'google_play'::text, 'github'::text, 'figma'::text, 'video'::text, 'pitch_deck'::text, 'facebook'::text, 'instagram'::text, 'tiktok'::text, 'linkedin'::text, 'line'::text, 'other'::text])`,
    ),
    check(
      'project_links_url_check',
      sql`(url ~* '^https?://'::text) AND (length(url) <= 2000)`,
    ),
  ],
).enableRLS();

export const projectMilestones = pgTable(
  'project_milestones',
  {
    id: bigint({ mode: 'number' })
      .primaryKey()
      .generatedAlwaysAsIdentity({
        name: 'project_milestones_id_seq',
        startWith: 1,
        increment: 1,
        minValue: 1,
        cache: 1,
      }),
    projectId: bigint('project_id', { mode: 'number' }).notNull(),
    title: text().notNull(),
    description: text(),
    status: text().default('planned').notNull(),
    targetDate: date('target_date'),
    achievedAt: timestamp('achieved_at', {
      withTimezone: true,
      mode: 'string',
    }),
    sortOrder: smallint('sort_order').default(0).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('idx_milestones_project').using(
      'btree',
      table.projectId.asc().nullsLast().op('int2_ops'),
      table.sortOrder.asc().nullsLast().op('int2_ops'),
    ),
    foreignKey({
      columns: [table.projectId],
      foreignColumns: [projects.id],
      name: 'project_milestones_project_id_fkey',
    }).onDelete('cascade'),
    check(
      'project_milestones_check',
      sql`(status <> 'done'::text) OR (achieved_at IS NOT NULL)`,
    ),
    check(
      'project_milestones_status_check',
      sql`status = ANY (ARRAY['planned'::text, 'in_progress'::text, 'done'::text, 'dropped'::text])`,
    ),
  ],
).enableRLS();

export const projectUpdates = pgTable(
  'project_updates',
  {
    id: bigint({ mode: 'number' })
      .primaryKey()
      .generatedAlwaysAsIdentity({
        name: 'project_updates_id_seq',
        startWith: 1,
        increment: 1,
        minValue: 1,
        cache: 1,
      }),
    projectId: bigint('project_id', { mode: 'number' }).notNull(),
    milestoneId: bigint('milestone_id', { mode: 'number' }),
    authorId: bigint('author_id', { mode: 'number' }).notNull(),
    title: text().notNull(),
    body: text(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'string' }),
  },
  (table) => [
    index('idx_updates_project_time')
      .using(
        'btree',
        table.projectId.asc().nullsLast().op('int8_ops'),
        table.createdAt.desc().nullsFirst().op('int8_ops'),
      )
      .where(sql`(deleted_at IS NULL)`),
    foreignKey({
      columns: [table.authorId],
      foreignColumns: [users.id],
      name: 'project_updates_author_id_fkey',
    }),
    foreignKey({
      columns: [table.milestoneId],
      foreignColumns: [projectMilestones.id],
      name: 'project_updates_milestone_id_fkey',
    }).onDelete('set null'),
    foreignKey({
      columns: [table.projectId],
      foreignColumns: [projects.id],
      name: 'project_updates_project_id_fkey',
    }).onDelete('cascade'),
  ],
).enableRLS();

export const projectMedia = pgTable(
  'project_media',
  {
    id: bigint({ mode: 'number' })
      .primaryKey()
      .generatedAlwaysAsIdentity({
        name: 'project_media_id_seq',
        startWith: 1,
        increment: 1,
        minValue: 1,
        cache: 1,
      }),
    projectId: bigint('project_id', { mode: 'number' }).notNull(),
    updateId: bigint('update_id', { mode: 'number' }),
    uploadedBy: bigint('uploaded_by', { mode: 'number' }).notNull(),
    mediaType: text('media_type').notNull(),
    storageKey: text('storage_key').notNull(),
    mimeType: text('mime_type').notNull(),
    sizeBytes: bigint('size_bytes', { mode: 'number' }).notNull(),
    width: integer(),
    height: integer(),
    durationSec: numeric('duration_sec', { precision: 8, scale: 2 }),
    thumbnailKey: text('thumbnail_key'),
    processingStatus: text('processing_status').default('pending').notNull(),
    sortOrder: smallint('sort_order').default(0).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table): PgTableExtraConfigValue[] => [
    index('idx_media_project').using(
      'btree',
      table.projectId.asc().nullsLast().op('int8_ops'),
      table.sortOrder.asc().nullsLast().op('int2_ops'),
    ),
    index('idx_media_update')
      .using('btree', table.updateId.asc().nullsLast().op('int8_ops'))
      .where(sql`(update_id IS NOT NULL)`),
    foreignKey({
      columns: [table.projectId],
      foreignColumns: [projects.id],
      name: 'project_media_project_id_fkey',
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.updateId],
      foreignColumns: [projectUpdates.id],
      name: 'project_media_update_id_fkey',
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.uploadedBy],
      foreignColumns: [users.id],
      name: 'project_media_uploaded_by_fkey',
    }),
    unique('project_media_storage_key_key').on(table.storageKey),
    check(
      'project_media_check',
      sql`(media_type = 'video'::text) OR (duration_sec IS NULL)`,
    ),
    check(
      'project_media_media_type_check',
      sql`media_type = ANY (ARRAY['image'::text, 'video'::text])`,
    ),
    check(
      'project_media_processing_status_check',
      sql`processing_status = ANY (ARRAY['pending'::text, 'ready'::text, 'failed'::text])`,
    ),
    check('project_media_size_bytes_check', sql`size_bytes > 0`),
  ],
).enableRLS();

export const projectAwards = pgTable(
  'project_awards',
  {
    id: bigint({ mode: 'number' })
      .primaryKey()
      .generatedAlwaysAsIdentity({
        name: 'project_awards_id_seq',
        startWith: 1,
        increment: 1,
        minValue: 1,
        cache: 1,
      }),
    projectId: bigint('project_id', { mode: 'number' }).notNull(),
    title: text().notNull(),
    organizer: text(),
    awardLevel: text('award_level').notNull(),
    scope: text(),
    awardedOn: date('awarded_on').notNull(),
    description: text(),
    evidenceUrl: text('evidence_url'),
    certificateMediaId: bigint('certificate_media_id', { mode: 'number' }),
    isFeatured: boolean('is_featured').default(false).notNull(),
    sortOrder: smallint('sort_order').default(0).notNull(),
    verifiedAt: timestamp('verified_at', {
      withTimezone: true,
      mode: 'string',
    }),
    verifiedBy: bigint('verified_by', { mode: 'number' }),
    createdBy: bigint('created_by', { mode: 'number' }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('idx_awards_project').using(
      'btree',
      table.projectId.asc().nullsLast().op('date_ops'),
      table.isFeatured.desc().nullsFirst().op('bool_ops'),
      table.awardedOn.desc().nullsFirst().op('int8_ops'),
    ),
    index('idx_awards_unverified')
      .using('btree', table.createdAt.asc().nullsLast().op('timestamptz_ops'))
      .where(sql`(verified_at IS NULL)`),
    foreignKey({
      columns: [table.certificateMediaId],
      foreignColumns: [projectMedia.id],
      name: 'fk_awards_certificate_media',
    }).onDelete('set null'),
    foreignKey({
      columns: [table.createdBy],
      foreignColumns: [users.id],
      name: 'project_awards_created_by_fkey',
    }),
    foreignKey({
      columns: [table.projectId],
      foreignColumns: [projects.id],
      name: 'project_awards_project_id_fkey',
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.verifiedBy],
      foreignColumns: [users.id],
      name: 'project_awards_verified_by_fkey',
    }),
    check(
      'project_awards_award_level_check',
      sql`award_level = ANY (ARRAY['winner'::text, 'runner_up'::text, 'second_runner_up'::text, 'finalist'::text, 'honorable_mention'::text, 'grant_recipient'::text, 'other'::text])`,
    ),
    check(
      'project_awards_check',
      sql`(verified_at IS NULL) = (verified_by IS NULL)`,
    ),
    check('project_awards_description_check', sql`length(description) <= 1000`),
    check(
      'project_awards_evidence_url_check',
      sql`evidence_url ~* '^https?://'::text`,
    ),
    check('project_awards_organizer_check', sql`length(organizer) <= 200`),
    check(
      'project_awards_scope_check',
      sql`scope = ANY (ARRAY['university'::text, 'national'::text, 'international'::text])`,
    ),
    check(
      'project_awards_title_check',
      sql`(length(title) >= 1) AND (length(title) <= 200)`,
    ),
  ],
).enableRLS();
