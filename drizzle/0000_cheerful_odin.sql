-- Current sql file was generated after introspecting the database
-- If you want to run this migration please uncomment this code before executing migrations
/*
CREATE TABLE "universities" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "universities_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"public_id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"name_th" text NOT NULL,
	"name_en" text NOT NULL,
	"slug" text NOT NULL,
	"website_url" text,
	"logo_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "universities_public_id_key" UNIQUE("public_id"),
	CONSTRAINT "universities_slug_key" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "universities" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "university_sso_configs" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "university_sso_configs_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"university_id" bigint NOT NULL,
	"protocol" text NOT NULL,
	"issuer" text NOT NULL,
	"email_domain" "citext" NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "university_sso_configs_issuer_key" UNIQUE("issuer"),
	CONSTRAINT "university_sso_configs_email_domain_key" UNIQUE("email_domain"),
	CONSTRAINT "university_sso_configs_protocol_check" CHECK (protocol = ANY (ARRAY['oidc'::text, 'saml'::text]))
);
--> statement-breakpoint
ALTER TABLE "university_sso_configs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "users" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "users_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"public_id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"email" "citext" NOT NULL,
	"display_name" text NOT NULL,
	"avatar_url" text,
	"bio" text,
	"role" text NOT NULL,
	"is_admin" boolean DEFAULT false NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"last_login_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "users_public_id_key" UNIQUE("public_id"),
	CONSTRAINT "users_display_name_check" CHECK ((length(display_name) >= 1) AND (length(display_name) <= 100)),
	CONSTRAINT "users_role_check" CHECK (role = ANY (ARRAY['student'::text, 'general'::text])),
	CONSTRAINT "users_status_check" CHECK (status = ANY (ARRAY['active'::text, 'suspended'::text]))
);
--> statement-breakpoint
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "auth_identities" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "auth_identities_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"user_id" bigint NOT NULL,
	"provider" text NOT NULL,
	"sso_config_id" bigint,
	"provider_subject" text NOT NULL,
	"provider_email" "citext",
	"last_used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "auth_identities_check" CHECK ((provider = 'university_sso'::text) = (sso_config_id IS NOT NULL)),
	CONSTRAINT "auth_identities_provider_check" CHECK (provider = ANY (ARRAY['university_sso'::text, 'google'::text]))
);
--> statement-breakpoint
ALTER TABLE "auth_identities" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "student_profiles" (
	"user_id" bigint PRIMARY KEY NOT NULL,
	"university_id" bigint NOT NULL,
	"faculty" text,
	"major" text,
	"graduation_year" smallint,
	"verified_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "student_profiles_graduation_year_check" CHECK ((graduation_year >= 1990) AND (graduation_year <= 2100))
);
--> statement-breakpoint
ALTER TABLE "student_profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "general_profiles" (
	"user_id" bigint PRIMARY KEY NOT NULL,
	"persona" text DEFAULT 'other' NOT NULL,
	"headline" text,
	"company_name" text,
	"job_title" text,
	"linkedin_url" text,
	"ticket_min" numeric(14, 2),
	"ticket_max" numeric(14, 2),
	"currency" char(3) DEFAULT 'THB' NOT NULL,
	"open_to_contact" boolean DEFAULT true NOT NULL,
	"verified_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "general_profiles_check" CHECK ((ticket_max IS NULL) OR (ticket_min IS NULL) OR (ticket_max >= ticket_min)),
	CONSTRAINT "general_profiles_headline_check" CHECK (length(headline) <= 150),
	CONSTRAINT "general_profiles_persona_check" CHECK (persona = ANY (ARRAY['angel_investor'::text, 'mentor'::text, 'corporate'::text, 'government_officer'::text, 'other'::text])),
	CONSTRAINT "general_profiles_ticket_min_check" CHECK (ticket_min >= (0)::numeric)
);
--> statement-breakpoint
ALTER TABLE "general_profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "categories" (
	"id" smallint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "categories_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 32767 START WITH 1 CACHE 1),
	"slug" text NOT NULL,
	"name_th" text NOT NULL,
	"name_en" text NOT NULL,
	"sort_order" smallint DEFAULT 0 NOT NULL,
	CONSTRAINT "categories_slug_key" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "categories" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "tags" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "tags_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"name" "citext" NOT NULL,
	CONSTRAINT "tags_name_key" UNIQUE("name"),
	CONSTRAINT "tags_name_check" CHECK ((length((name)::text) >= 1) AND (length((name)::text) <= 50))
);
--> statement-breakpoint
ALTER TABLE "tags" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "projects" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "projects_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"public_id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"tagline" text,
	"description" text,
	"problem" text,
	"target_audience" text,
	"solution" text,
	"category_id" smallint,
	"university_id" bigint,
	"stage" text DEFAULT 'idea' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"cover_media_id" bigint,
	"created_by" bigint NOT NULL,
	"published_at" timestamp with time zone,
	"like_count" integer DEFAULT 0 NOT NULL,
	"comment_count" integer DEFAULT 0 NOT NULL,
	"share_count" integer DEFAULT 0 NOT NULL,
	"wishlist_count" integer DEFAULT 0 NOT NULL,
	"view_count" bigint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "projects_public_id_key" UNIQUE("public_id"),
	CONSTRAINT "projects_slug_key" UNIQUE("slug"),
	CONSTRAINT "projects_check" CHECK ((status <> 'published'::text) OR (published_at IS NOT NULL)),
	CONSTRAINT "projects_comment_count_check" CHECK (comment_count >= 0),
	CONSTRAINT "projects_like_count_check" CHECK (like_count >= 0),
	CONSTRAINT "projects_problem_check" CHECK (length(problem) <= 3000),
	CONSTRAINT "projects_share_count_check" CHECK (share_count >= 0),
	CONSTRAINT "projects_solution_check" CHECK (length(solution) <= 3000),
	CONSTRAINT "projects_stage_check" CHECK (stage = ANY (ARRAY['idea'::text, 'prototype'::text, 'mvp'::text, 'early_traction'::text, 'growth'::text])),
	CONSTRAINT "projects_status_check" CHECK (status = ANY (ARRAY['draft'::text, 'published'::text, 'archived'::text])),
	CONSTRAINT "projects_tagline_check" CHECK (length(tagline) <= 280),
	CONSTRAINT "projects_target_audience_check" CHECK (length(target_audience) <= 2000),
	CONSTRAINT "projects_title_check" CHECK ((length(title) >= 1) AND (length(title) <= 150)),
	CONSTRAINT "projects_view_count_check" CHECK (view_count >= 0),
	CONSTRAINT "projects_wishlist_count_check" CHECK (wishlist_count >= 0)
);
--> statement-breakpoint
ALTER TABLE "projects" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "project_invitations" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "project_invitations_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"project_id" bigint NOT NULL,
	"invited_email" "citext" NOT NULL,
	"invited_user_id" bigint,
	"invited_by" bigint NOT NULL,
	"role" text DEFAULT 'member' NOT NULL,
	"position" text,
	"message" text,
	"token_hash" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"expires_at" timestamp with time zone DEFAULT (now() + '7 days'::interval) NOT NULL,
	"responded_at" timestamp with time zone,
	"accepted_user_id" bigint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_invitations_token_hash_key" UNIQUE("token_hash"),
	CONSTRAINT "project_invitations_check" CHECK ((status = 'pending'::text) OR (status = 'expired'::text) OR (responded_at IS NOT NULL)),
	CONSTRAINT "project_invitations_check1" CHECK ((status = 'accepted'::text) = (accepted_user_id IS NOT NULL)),
	CONSTRAINT "project_invitations_message_check" CHECK (length(message) <= 1000),
	CONSTRAINT "project_invitations_role_check" CHECK (role = ANY (ARRAY['editor'::text, 'member'::text])),
	CONSTRAINT "project_invitations_status_check" CHECK (status = ANY (ARRAY['pending'::text, 'accepted'::text, 'declined'::text, 'revoked'::text, 'expired'::text]))
);
--> statement-breakpoint
ALTER TABLE "project_invitations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "project_awards" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "project_awards_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"project_id" bigint NOT NULL,
	"title" text NOT NULL,
	"organizer" text,
	"award_level" text NOT NULL,
	"scope" text,
	"awarded_on" date NOT NULL,
	"description" text,
	"evidence_url" text,
	"certificate_media_id" bigint,
	"is_featured" boolean DEFAULT false NOT NULL,
	"sort_order" smallint DEFAULT 0 NOT NULL,
	"verified_at" timestamp with time zone,
	"verified_by" bigint,
	"created_by" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_awards_award_level_check" CHECK (award_level = ANY (ARRAY['winner'::text, 'runner_up'::text, 'second_runner_up'::text, 'finalist'::text, 'honorable_mention'::text, 'grant_recipient'::text, 'other'::text])),
	CONSTRAINT "project_awards_check" CHECK ((verified_at IS NULL) = (verified_by IS NULL)),
	CONSTRAINT "project_awards_description_check" CHECK (length(description) <= 1000),
	CONSTRAINT "project_awards_evidence_url_check" CHECK (evidence_url ~* '^https?://'::text),
	CONSTRAINT "project_awards_organizer_check" CHECK (length(organizer) <= 200),
	CONSTRAINT "project_awards_scope_check" CHECK (scope = ANY (ARRAY['university'::text, 'national'::text, 'international'::text])),
	CONSTRAINT "project_awards_title_check" CHECK ((length(title) >= 1) AND (length(title) <= 200))
);
--> statement-breakpoint
ALTER TABLE "project_awards" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "project_links" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "project_links_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"project_id" bigint NOT NULL,
	"link_type" text NOT NULL,
	"url" text NOT NULL,
	"label" text,
	"sort_order" smallint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_links_project_id_url_key" UNIQUE("project_id","url"),
	CONSTRAINT "project_links_label_check" CHECK (length(label) <= 100),
	CONSTRAINT "project_links_link_type_check" CHECK (link_type = ANY (ARRAY['website'::text, 'demo'::text, 'app_store'::text, 'google_play'::text, 'github'::text, 'figma'::text, 'video'::text, 'pitch_deck'::text, 'facebook'::text, 'instagram'::text, 'tiktok'::text, 'linkedin'::text, 'line'::text, 'other'::text])),
	CONSTRAINT "project_links_url_check" CHECK ((url ~* '^https?://'::text) AND (length(url) <= 2000))
);
--> statement-breakpoint
ALTER TABLE "project_links" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "project_milestones" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "project_milestones_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"project_id" bigint NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"status" text DEFAULT 'planned' NOT NULL,
	"target_date" date,
	"achieved_at" timestamp with time zone,
	"sort_order" smallint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_milestones_check" CHECK ((status <> 'done'::text) OR (achieved_at IS NOT NULL)),
	CONSTRAINT "project_milestones_status_check" CHECK (status = ANY (ARRAY['planned'::text, 'in_progress'::text, 'done'::text, 'dropped'::text]))
);
--> statement-breakpoint
ALTER TABLE "project_milestones" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "project_updates" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "project_updates_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"project_id" bigint NOT NULL,
	"milestone_id" bigint,
	"author_id" bigint NOT NULL,
	"title" text NOT NULL,
	"body" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "project_updates" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "project_media" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "project_media_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"project_id" bigint NOT NULL,
	"update_id" bigint,
	"uploaded_by" bigint NOT NULL,
	"media_type" text NOT NULL,
	"storage_key" text NOT NULL,
	"mime_type" text NOT NULL,
	"size_bytes" bigint NOT NULL,
	"width" integer,
	"height" integer,
	"duration_sec" numeric(8, 2),
	"thumbnail_key" text,
	"processing_status" text DEFAULT 'pending' NOT NULL,
	"sort_order" smallint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_media_storage_key_key" UNIQUE("storage_key"),
	CONSTRAINT "project_media_check" CHECK ((media_type = 'video'::text) OR (duration_sec IS NULL)),
	CONSTRAINT "project_media_media_type_check" CHECK (media_type = ANY (ARRAY['image'::text, 'video'::text])),
	CONSTRAINT "project_media_processing_status_check" CHECK (processing_status = ANY (ARRAY['pending'::text, 'ready'::text, 'failed'::text])),
	CONSTRAINT "project_media_size_bytes_check" CHECK (size_bytes > 0)
);
--> statement-breakpoint
ALTER TABLE "project_media" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "project_shares" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "project_shares_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"project_id" bigint NOT NULL,
	"user_id" bigint,
	"channel" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_shares_channel_check" CHECK (channel = ANY (ARRAY['copy_link'::text, 'facebook'::text, 'line'::text, 'x'::text, 'linkedin'::text, 'email'::text, 'other'::text]))
);
--> statement-breakpoint
ALTER TABLE "project_shares" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "comments" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "comments_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"project_id" bigint NOT NULL,
	"user_id" bigint NOT NULL,
	"parent_id" bigint,
	"body" text NOT NULL,
	"edited_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "comments_body_check" CHECK ((length(body) >= 1) AND (length(body) <= 5000)),
	CONSTRAINT "comments_check" CHECK ((parent_id IS NULL) OR (parent_id <> id))
);
--> statement-breakpoint
ALTER TABLE "comments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "funding_rounds" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "funding_rounds_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"project_id" bigint NOT NULL,
	"round_type" text NOT NULL,
	"target_minor" bigint,
	"currency" char(3) DEFAULT 'THB' NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"raised_minor" bigint DEFAULT 0 NOT NULL,
	"backer_count" integer DEFAULT 0 NOT NULL,
	"committed_minor" bigint DEFAULT 0 NOT NULL,
	"is_public" boolean DEFAULT true NOT NULL,
	"description" text,
	"opens_at" timestamp with time zone,
	"closes_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "funding_rounds_backer_count_check" CHECK (backer_count >= 0),
	CONSTRAINT "funding_rounds_check" CHECK ((closes_at IS NULL) OR (opens_at IS NULL) OR (closes_at > opens_at)),
	CONSTRAINT "funding_rounds_check1" CHECK ((status <> 'open'::text) OR ((target_minor IS NOT NULL) AND (closes_at IS NOT NULL))),
	CONSTRAINT "funding_rounds_committed_minor_check" CHECK (committed_minor >= 0),
	CONSTRAINT "funding_rounds_raised_minor_check" CHECK (raised_minor >= 0),
	CONSTRAINT "funding_rounds_round_type_check" CHECK (round_type = ANY (ARRAY['grant'::text, 'pre_seed'::text, 'seed'::text, 'competition_prize'::text, 'other'::text])),
	CONSTRAINT "funding_rounds_status_check" CHECK (status = ANY (ARRAY['draft'::text, 'open'::text, 'closed'::text, 'cancelled'::text])),
	CONSTRAINT "funding_rounds_target_minor_check" CHECK (target_minor > 0)
);
--> statement-breakpoint
ALTER TABLE "funding_rounds" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "funding_interests" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "funding_interests_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"round_id" bigint NOT NULL,
	"investor_user_id" bigint NOT NULL,
	"amount_minor" bigint,
	"status" text DEFAULT 'interested' NOT NULL,
	"message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "funding_interests_round_id_investor_user_id_key" UNIQUE("round_id","investor_user_id"),
	CONSTRAINT "funding_interests_amount_minor_check" CHECK (amount_minor > 0),
	CONSTRAINT "funding_interests_status_check" CHECK (status = ANY (ARRAY['interested'::text, 'in_discussion'::text, 'committed'::text, 'declined'::text, 'withdrawn'::text]))
);
--> statement-breakpoint
ALTER TABLE "funding_interests" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "stripe_customers" (
	"user_id" bigint PRIMARY KEY NOT NULL,
	"stripe_customer_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "stripe_customers_stripe_customer_id_key" UNIQUE("stripe_customer_id"),
	CONSTRAINT "stripe_customers_stripe_customer_id_check" CHECK (stripe_customer_id ~~ 'cus_%'::text)
);
--> statement-breakpoint
ALTER TABLE "stripe_customers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "project_stripe_accounts" (
	"project_id" bigint PRIMARY KEY NOT NULL,
	"stripe_account_id" text NOT NULL,
	"onboarded_by" bigint NOT NULL,
	"country" char(2) DEFAULT 'TH' NOT NULL,
	"default_currency" char(3) DEFAULT 'thb' NOT NULL,
	"details_submitted" boolean DEFAULT false NOT NULL,
	"charges_enabled" boolean DEFAULT false NOT NULL,
	"payouts_enabled" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_stripe_accounts_stripe_account_id_key" UNIQUE("stripe_account_id"),
	CONSTRAINT "project_stripe_accounts_stripe_account_id_check" CHECK (stripe_account_id ~~ 'acct_%'::text)
);
--> statement-breakpoint
ALTER TABLE "project_stripe_accounts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "payments" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "payments_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"public_id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"payer_user_id" bigint NOT NULL,
	"purpose" text NOT NULL,
	"project_id" bigint,
	"funding_round_id" bigint,
	"funding_interest_id" bigint,
	"stripe_account_id" text,
	"stripe_payment_intent_id" text,
	"stripe_charge_id" text,
	"payment_method_type" text,
	"amount_minor" bigint NOT NULL,
	"currency" char(3) DEFAULT 'thb' NOT NULL,
	"application_fee_minor" bigint DEFAULT 0 NOT NULL,
	"amount_refunded_minor" bigint DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"idempotency_key" text NOT NULL,
	"failure_code" text,
	"failure_message" text,
	"succeeded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payments_public_id_key" UNIQUE("public_id"),
	CONSTRAINT "payments_stripe_payment_intent_id_key" UNIQUE("stripe_payment_intent_id"),
	CONSTRAINT "payments_stripe_charge_id_key" UNIQUE("stripe_charge_id"),
	CONSTRAINT "payments_idempotency_key_key" UNIQUE("idempotency_key"),
	CONSTRAINT "payments_amount_minor_check" CHECK (amount_minor > 0),
	CONSTRAINT "payments_application_fee_minor_check" CHECK (application_fee_minor >= 0),
	CONSTRAINT "payments_check" CHECK (application_fee_minor < amount_minor),
	CONSTRAINT "payments_check1" CHECK ((amount_refunded_minor >= 0) AND (amount_refunded_minor <= amount_minor)),
	CONSTRAINT "payments_check2" CHECK ((status <> 'succeeded'::text) OR (succeeded_at IS NOT NULL)),
	CONSTRAINT "payments_check3" CHECK ((purpose = 'platform_service'::text) = (stripe_account_id IS NULL)),
	CONSTRAINT "payments_check4" CHECK ((purpose = 'platform_service'::text) OR (project_id IS NOT NULL)),
	CONSTRAINT "payments_check5" CHECK ((funding_interest_id IS NULL) OR (purpose = 'investment'::text)),
	CONSTRAINT "payments_check6" CHECK ((funding_round_id IS NULL) OR (purpose <> 'platform_service'::text)),
	CONSTRAINT "payments_check7" CHECK ((funding_interest_id IS NULL) OR (funding_round_id IS NOT NULL)),
	CONSTRAINT "payments_payment_method_type_check" CHECK (payment_method_type = ANY (ARRAY['card'::text, 'promptpay'::text])),
	CONSTRAINT "payments_purpose_check" CHECK (purpose = ANY (ARRAY['project_support'::text, 'investment'::text, 'platform_service'::text])),
	CONSTRAINT "payments_status_check" CHECK (status = ANY (ARRAY['pending'::text, 'processing'::text, 'succeeded'::text, 'failed'::text, 'canceled'::text])),
	CONSTRAINT "payments_stripe_payment_intent_id_check" CHECK (stripe_payment_intent_id ~~ 'pi_%'::text)
);
--> statement-breakpoint
ALTER TABLE "payments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "refunds" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "refunds_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"payment_id" bigint NOT NULL,
	"stripe_refund_id" text,
	"amount_minor" bigint NOT NULL,
	"reason" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"requested_by" bigint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "refunds_stripe_refund_id_key" UNIQUE("stripe_refund_id"),
	CONSTRAINT "refunds_amount_minor_check" CHECK (amount_minor > 0),
	CONSTRAINT "refunds_reason_check" CHECK (reason = ANY (ARRAY['requested_by_customer'::text, 'duplicate'::text, 'fraudulent'::text, 'round_cancelled'::text, 'other'::text])),
	CONSTRAINT "refunds_status_check" CHECK (status = ANY (ARRAY['pending'::text, 'succeeded'::text, 'failed'::text, 'canceled'::text])),
	CONSTRAINT "refunds_stripe_refund_id_check" CHECK (stripe_refund_id ~~ 're_%'::text)
);
--> statement-breakpoint
ALTER TABLE "refunds" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "stripe_webhook_events" (
	"stripe_event_id" text PRIMARY KEY NOT NULL,
	"event_type" text NOT NULL,
	"stripe_account_id" text,
	"livemode" boolean NOT NULL,
	"payload" jsonb NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"processed_at" timestamp with time zone,
	"attempts" smallint DEFAULT 0 NOT NULL,
	"last_error" text,
	CONSTRAINT "stripe_webhook_events_stripe_event_id_check" CHECK (stripe_event_id ~~ 'evt_%'::text)
);
--> statement-breakpoint
ALTER TABLE "stripe_webhook_events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "general_profile_interests" (
	"user_id" bigint NOT NULL,
	"category_id" smallint NOT NULL,
	CONSTRAINT "general_profile_interests_pkey" PRIMARY KEY("user_id","category_id")
);
--> statement-breakpoint
ALTER TABLE "general_profile_interests" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "project_tags" (
	"project_id" bigint NOT NULL,
	"tag_id" bigint NOT NULL,
	CONSTRAINT "project_tags_pkey" PRIMARY KEY("project_id","tag_id")
);
--> statement-breakpoint
ALTER TABLE "project_tags" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "project_likes" (
	"user_id" bigint NOT NULL,
	"project_id" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_likes_pkey" PRIMARY KEY("user_id","project_id")
);
--> statement-breakpoint
ALTER TABLE "project_likes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "wishlist_items" (
	"user_id" bigint NOT NULL,
	"project_id" bigint NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wishlist_items_pkey" PRIMARY KEY("user_id","project_id")
);
--> statement-breakpoint
ALTER TABLE "wishlist_items" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "project_members" (
	"project_id" bigint NOT NULL,
	"user_id" bigint NOT NULL,
	"role" text DEFAULT 'member' NOT NULL,
	"position" text,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_members_pkey" PRIMARY KEY("project_id","user_id"),
	CONSTRAINT "project_members_role_check" CHECK (role = ANY (ARRAY['owner'::text, 'editor'::text, 'member'::text]))
);
--> statement-breakpoint
ALTER TABLE "project_members" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "university_sso_configs" ADD CONSTRAINT "university_sso_configs_university_id_fkey" FOREIGN KEY ("university_id") REFERENCES "public"."universities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth_identities" ADD CONSTRAINT "auth_identities_sso_config_id_fkey" FOREIGN KEY ("sso_config_id") REFERENCES "public"."university_sso_configs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth_identities" ADD CONSTRAINT "auth_identities_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_university_id_fkey" FOREIGN KEY ("university_id") REFERENCES "public"."universities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_profiles" ADD CONSTRAINT "student_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "general_profiles" ADD CONSTRAINT "general_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "fk_projects_cover_media" FOREIGN KEY ("cover_media_id") REFERENCES "public"."project_media"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "projects" ADD CONSTRAINT "projects_university_id_fkey" FOREIGN KEY ("university_id") REFERENCES "public"."universities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_invitations" ADD CONSTRAINT "project_invitations_accepted_user_id_fkey" FOREIGN KEY ("accepted_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_invitations" ADD CONSTRAINT "project_invitations_invited_by_fkey" FOREIGN KEY ("invited_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_invitations" ADD CONSTRAINT "project_invitations_invited_user_id_fkey" FOREIGN KEY ("invited_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_invitations" ADD CONSTRAINT "project_invitations_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_awards" ADD CONSTRAINT "fk_awards_certificate_media" FOREIGN KEY ("certificate_media_id") REFERENCES "public"."project_media"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_awards" ADD CONSTRAINT "project_awards_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_awards" ADD CONSTRAINT "project_awards_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_awards" ADD CONSTRAINT "project_awards_verified_by_fkey" FOREIGN KEY ("verified_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_links" ADD CONSTRAINT "project_links_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_milestones" ADD CONSTRAINT "project_milestones_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_updates" ADD CONSTRAINT "project_updates_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_updates" ADD CONSTRAINT "project_updates_milestone_id_fkey" FOREIGN KEY ("milestone_id") REFERENCES "public"."project_milestones"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_updates" ADD CONSTRAINT "project_updates_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_media" ADD CONSTRAINT "project_media_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_media" ADD CONSTRAINT "project_media_update_id_fkey" FOREIGN KEY ("update_id") REFERENCES "public"."project_updates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_media" ADD CONSTRAINT "project_media_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_shares" ADD CONSTRAINT "project_shares_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_shares" ADD CONSTRAINT "project_shares_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "public"."comments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "funding_rounds" ADD CONSTRAINT "funding_rounds_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "funding_interests" ADD CONSTRAINT "funding_interests_investor_user_id_fkey" FOREIGN KEY ("investor_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "funding_interests" ADD CONSTRAINT "funding_interests_round_id_fkey" FOREIGN KEY ("round_id") REFERENCES "public"."funding_rounds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stripe_customers" ADD CONSTRAINT "stripe_customers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_stripe_accounts" ADD CONSTRAINT "project_stripe_accounts_onboarded_by_fkey" FOREIGN KEY ("onboarded_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_stripe_accounts" ADD CONSTRAINT "project_stripe_accounts_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_funding_interest_id_fkey" FOREIGN KEY ("funding_interest_id") REFERENCES "public"."funding_interests"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_funding_round_id_fkey" FOREIGN KEY ("funding_round_id") REFERENCES "public"."funding_rounds"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_payer_user_id_fkey" FOREIGN KEY ("payer_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_stripe_account_id_fkey" FOREIGN KEY ("stripe_account_id") REFERENCES "public"."project_stripe_accounts"("stripe_account_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_requested_by_fkey" FOREIGN KEY ("requested_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "general_profile_interests" ADD CONSTRAINT "general_profile_interests_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "general_profile_interests" ADD CONSTRAINT "general_profile_interests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."general_profiles"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_tags" ADD CONSTRAINT "project_tags_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_tags" ADD CONSTRAINT "project_tags_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "public"."tags"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_likes" ADD CONSTRAINT "project_likes_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_likes" ADD CONSTRAINT "project_likes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_members" ADD CONSTRAINT "project_members_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_members" ADD CONSTRAINT "project_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_sso_configs_university" ON "university_sso_configs" USING btree ("university_id" int8_ops);--> statement-breakpoint
CREATE INDEX "idx_users_role" ON "users" USING btree ("role" text_ops) WHERE (deleted_at IS NULL);--> statement-breakpoint
CREATE UNIQUE INDEX "uq_users_email_active" ON "users" USING btree ("email" citext_ops) WHERE (deleted_at IS NULL);--> statement-breakpoint
CREATE INDEX "idx_identities_user" ON "auth_identities" USING btree ("user_id" int8_ops);--> statement-breakpoint
CREATE UNIQUE INDEX "uq_identity_google" ON "auth_identities" USING btree ("provider_subject" text_ops) WHERE (provider = 'google'::text);--> statement-breakpoint
CREATE UNIQUE INDEX "uq_identity_sso" ON "auth_identities" USING btree ("sso_config_id" text_ops,"provider_subject" text_ops) WHERE (provider = 'university_sso'::text);--> statement-breakpoint
CREATE INDEX "idx_student_profiles_university" ON "student_profiles" USING btree ("university_id" int8_ops);--> statement-breakpoint
CREATE INDEX "idx_general_profiles_persona" ON "general_profiles" USING btree ("persona" text_ops) WHERE open_to_contact;--> statement-breakpoint
CREATE INDEX "idx_projects_category_newest" ON "projects" USING btree ("category_id" int2_ops,"published_at" timestamptz_ops) WHERE ((status = 'published'::text) AND (deleted_at IS NULL));--> statement-breakpoint
CREATE INDEX "idx_projects_created_by" ON "projects" USING btree ("created_by" int8_ops);--> statement-breakpoint
CREATE INDEX "idx_projects_feed_newest" ON "projects" USING btree ("published_at" int8_ops,"id" int8_ops) WHERE ((status = 'published'::text) AND (deleted_at IS NULL));--> statement-breakpoint
CREATE INDEX "idx_projects_feed_popular" ON "projects" USING btree ("like_count" int4_ops,"id" int4_ops) WHERE ((status = 'published'::text) AND (deleted_at IS NULL));--> statement-breakpoint
CREATE INDEX "idx_projects_stage" ON "projects" USING btree ("stage" timestamptz_ops,"published_at" text_ops) WHERE ((status = 'published'::text) AND (deleted_at IS NULL));--> statement-breakpoint
CREATE INDEX "idx_projects_tagline_trgm" ON "projects" USING gin ("tagline" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "idx_projects_title_trgm" ON "projects" USING gin ("title" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "idx_projects_university_newest" ON "projects" USING btree ("university_id" int8_ops,"published_at" int8_ops) WHERE ((status = 'published'::text) AND (deleted_at IS NULL));--> statement-breakpoint
CREATE INDEX "idx_invitations_email_pending" ON "project_invitations" USING btree ("invited_email" citext_ops) WHERE (status = 'pending'::text);--> statement-breakpoint
CREATE INDEX "idx_invitations_project" ON "project_invitations" USING btree ("project_id" int8_ops,"created_at" timestamptz_ops);--> statement-breakpoint
CREATE INDEX "idx_invitations_user_pending" ON "project_invitations" USING btree ("invited_user_id" int8_ops) WHERE ((status = 'pending'::text) AND (invited_user_id IS NOT NULL));--> statement-breakpoint
CREATE UNIQUE INDEX "uq_invitation_pending" ON "project_invitations" USING btree ("project_id" citext_ops,"invited_email" citext_ops) WHERE (status = 'pending'::text);--> statement-breakpoint
CREATE INDEX "idx_awards_project" ON "project_awards" USING btree ("project_id" date_ops,"is_featured" bool_ops,"awarded_on" int8_ops);--> statement-breakpoint
CREATE INDEX "idx_awards_unverified" ON "project_awards" USING btree ("created_at" timestamptz_ops) WHERE (verified_at IS NULL);--> statement-breakpoint
CREATE INDEX "idx_links_project" ON "project_links" USING btree ("project_id" int2_ops,"sort_order" int8_ops);--> statement-breakpoint
CREATE INDEX "idx_milestones_project" ON "project_milestones" USING btree ("project_id" int2_ops,"sort_order" int2_ops);--> statement-breakpoint
CREATE INDEX "idx_updates_project_time" ON "project_updates" USING btree ("project_id" int8_ops,"created_at" int8_ops) WHERE (deleted_at IS NULL);--> statement-breakpoint
CREATE INDEX "idx_media_project" ON "project_media" USING btree ("project_id" int8_ops,"sort_order" int2_ops);--> statement-breakpoint
CREATE INDEX "idx_media_update" ON "project_media" USING btree ("update_id" int8_ops) WHERE (update_id IS NOT NULL);--> statement-breakpoint
CREATE INDEX "idx_shares_project_time" ON "project_shares" USING btree ("project_id" int8_ops,"created_at" int8_ops);--> statement-breakpoint
CREATE INDEX "idx_comments_parent" ON "comments" USING btree ("parent_id" int8_ops,"created_at" int8_ops) WHERE (parent_id IS NOT NULL);--> statement-breakpoint
CREATE INDEX "idx_comments_project_time" ON "comments" USING btree ("project_id" timestamptz_ops,"created_at" timestamptz_ops) WHERE (parent_id IS NULL);--> statement-breakpoint
CREATE INDEX "idx_comments_user" ON "comments" USING btree ("user_id" int8_ops);--> statement-breakpoint
CREATE INDEX "idx_rounds_status_close" ON "funding_rounds" USING btree ("status" text_ops,"closes_at" text_ops);--> statement-breakpoint
CREATE UNIQUE INDEX "uq_one_open_round" ON "funding_rounds" USING btree ("project_id" int8_ops) WHERE (status = 'open'::text);--> statement-breakpoint
CREATE INDEX "idx_interests_investor" ON "funding_interests" USING btree ("investor_user_id" int8_ops,"created_at" int8_ops);--> statement-breakpoint
CREATE INDEX "idx_payments_interest" ON "payments" USING btree ("funding_interest_id" int8_ops) WHERE (funding_interest_id IS NOT NULL);--> statement-breakpoint
CREATE INDEX "idx_payments_open" ON "payments" USING btree ("created_at" timestamptz_ops) WHERE (status = ANY (ARRAY['pending'::text, 'processing'::text]));--> statement-breakpoint
CREATE INDEX "idx_payments_payer" ON "payments" USING btree ("payer_user_id" int8_ops,"created_at" timestamptz_ops);--> statement-breakpoint
CREATE INDEX "idx_payments_project" ON "payments" USING btree ("project_id" int8_ops,"created_at" timestamptz_ops) WHERE (project_id IS NOT NULL);--> statement-breakpoint
CREATE INDEX "idx_payments_round_succeeded" ON "payments" USING btree ("funding_round_id" int8_ops,"payer_user_id" int8_ops) WHERE ((status = 'succeeded'::text) AND (funding_round_id IS NOT NULL));--> statement-breakpoint
CREATE INDEX "idx_refunds_payment" ON "refunds" USING btree ("payment_id" int8_ops);--> statement-breakpoint
CREATE INDEX "idx_webhooks_unprocessed" ON "stripe_webhook_events" USING btree ("received_at" timestamptz_ops) WHERE (processed_at IS NULL);--> statement-breakpoint
CREATE INDEX "idx_profile_interests_category" ON "general_profile_interests" USING btree ("category_id" int2_ops,"user_id" int2_ops);--> statement-breakpoint
CREATE INDEX "idx_project_tags_tag" ON "project_tags" USING btree ("tag_id" int8_ops,"project_id" int8_ops);--> statement-breakpoint
CREATE INDEX "idx_likes_project" ON "project_likes" USING btree ("project_id" int8_ops,"created_at" int8_ops);--> statement-breakpoint
CREATE INDEX "idx_wishlist_project" ON "wishlist_items" USING btree ("project_id" int8_ops);--> statement-breakpoint
CREATE INDEX "idx_wishlist_user_time" ON "wishlist_items" USING btree ("user_id" int8_ops,"created_at" timestamptz_ops);--> statement-breakpoint
CREATE INDEX "idx_project_members_user" ON "project_members" USING btree ("user_id" int8_ops);--> statement-breakpoint
CREATE UNIQUE INDEX "uq_project_one_owner" ON "project_members" USING btree ("project_id" int8_ops) WHERE (role = 'owner'::text);
*/