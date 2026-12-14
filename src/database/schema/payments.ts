// Stripe customers, connected accounts, payments, refunds and webhook events.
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
  smallint,
  char,
  jsonb,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { fundingRounds, fundingInterests } from './funding.js';
import { projects } from './projects.js';
import { users } from './users.js';

export const stripeCustomers = pgTable(
  'stripe_customers',
  {
    userId: bigint('user_id', { mode: 'number' }).primaryKey().notNull(),
    stripeCustomerId: text('stripe_customer_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'stripe_customers_user_id_fkey',
    }).onDelete('cascade'),
    unique('stripe_customers_stripe_customer_id_key').on(
      table.stripeCustomerId,
    ),
    check(
      'stripe_customers_stripe_customer_id_check',
      sql`stripe_customer_id ~~ 'cus_%'::text`,
    ),
  ],
).enableRLS();

export const projectStripeAccounts = pgTable(
  'project_stripe_accounts',
  {
    projectId: bigint('project_id', { mode: 'number' }).primaryKey().notNull(),
    stripeAccountId: text('stripe_account_id').notNull(),
    onboardedBy: bigint('onboarded_by', { mode: 'number' }).notNull(),
    country: char({ length: 2 }).default('TH').notNull(),
    defaultCurrency: char('default_currency', { length: 3 })
      .default('thb')
      .notNull(),
    detailsSubmitted: boolean('details_submitted').default(false).notNull(),
    chargesEnabled: boolean('charges_enabled').default(false).notNull(),
    payoutsEnabled: boolean('payouts_enabled').default(false).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.onboardedBy],
      foreignColumns: [users.id],
      name: 'project_stripe_accounts_onboarded_by_fkey',
    }),
    foreignKey({
      columns: [table.projectId],
      foreignColumns: [projects.id],
      name: 'project_stripe_accounts_project_id_fkey',
    }).onDelete('restrict'),
    unique('project_stripe_accounts_stripe_account_id_key').on(
      table.stripeAccountId,
    ),
    check(
      'project_stripe_accounts_stripe_account_id_check',
      sql`stripe_account_id ~~ 'acct_%'::text`,
    ),
  ],
).enableRLS();

export const payments = pgTable(
  'payments',
  {
    id: bigint({ mode: 'number' })
      .primaryKey()
      .generatedAlwaysAsIdentity({
        name: 'payments_id_seq',
        startWith: 1,
        increment: 1,
        minValue: 1,
        cache: 1,
      }),
    publicId: uuid('public_id').defaultRandom().notNull(),
    payerUserId: bigint('payer_user_id', { mode: 'number' }).notNull(),
    purpose: text().notNull(),
    projectId: bigint('project_id', { mode: 'number' }),
    fundingRoundId: bigint('funding_round_id', { mode: 'number' }),
    fundingInterestId: bigint('funding_interest_id', { mode: 'number' }),
    stripeAccountId: text('stripe_account_id'),
    stripePaymentIntentId: text('stripe_payment_intent_id'),
    stripeChargeId: text('stripe_charge_id'),
    paymentMethodType: text('payment_method_type'),
    amountMinor: bigint('amount_minor', { mode: 'number' }).notNull(),
    currency: char({ length: 3 }).default('thb').notNull(),
    applicationFeeMinor: bigint('application_fee_minor', { mode: 'number' })
      .default(0)
      .notNull(),
    amountRefundedMinor: bigint('amount_refunded_minor', { mode: 'number' })
      .default(0)
      .notNull(),
    status: text().default('pending').notNull(),
    idempotencyKey: text('idempotency_key').notNull(),
    failureCode: text('failure_code'),
    failureMessage: text('failure_message'),
    succeededAt: timestamp('succeeded_at', {
      withTimezone: true,
      mode: 'string',
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('idx_payments_interest')
      .using('btree', table.fundingInterestId.asc().nullsLast().op('int8_ops'))
      .where(sql`(funding_interest_id IS NOT NULL)`),
    index('idx_payments_open')
      .using('btree', table.createdAt.asc().nullsLast().op('timestamptz_ops'))
      .where(sql`(status = ANY (ARRAY['pending'::text, 'processing'::text]))`),
    index('idx_payments_payer').using(
      'btree',
      table.payerUserId.asc().nullsLast().op('int8_ops'),
      table.createdAt.desc().nullsFirst().op('timestamptz_ops'),
    ),
    index('idx_payments_project')
      .using(
        'btree',
        table.projectId.asc().nullsLast().op('int8_ops'),
        table.createdAt.desc().nullsFirst().op('timestamptz_ops'),
      )
      .where(sql`(project_id IS NOT NULL)`),
    index('idx_payments_round_succeeded')
      .using(
        'btree',
        table.fundingRoundId.asc().nullsLast().op('int8_ops'),
        table.payerUserId.asc().nullsLast().op('int8_ops'),
      )
      .where(
        sql`((status = 'succeeded'::text) AND (funding_round_id IS NOT NULL))`,
      ),
    foreignKey({
      columns: [table.fundingInterestId],
      foreignColumns: [fundingInterests.id],
      name: 'payments_funding_interest_id_fkey',
    }).onDelete('restrict'),
    foreignKey({
      columns: [table.fundingRoundId],
      foreignColumns: [fundingRounds.id],
      name: 'payments_funding_round_id_fkey',
    }).onDelete('restrict'),
    foreignKey({
      columns: [table.payerUserId],
      foreignColumns: [users.id],
      name: 'payments_payer_user_id_fkey',
    }),
    foreignKey({
      columns: [table.projectId],
      foreignColumns: [projects.id],
      name: 'payments_project_id_fkey',
    }).onDelete('restrict'),
    foreignKey({
      columns: [table.stripeAccountId],
      foreignColumns: [projectStripeAccounts.stripeAccountId],
      name: 'payments_stripe_account_id_fkey',
    }),
    unique('payments_public_id_key').on(table.publicId),
    unique('payments_stripe_payment_intent_id_key').on(
      table.stripePaymentIntentId,
    ),
    unique('payments_stripe_charge_id_key').on(table.stripeChargeId),
    unique('payments_idempotency_key_key').on(table.idempotencyKey),
    check('payments_amount_minor_check', sql`amount_minor > 0`),
    check(
      'payments_application_fee_minor_check',
      sql`application_fee_minor >= 0`,
    ),
    check('payments_check', sql`application_fee_minor < amount_minor`),
    check(
      'payments_check1',
      sql`(amount_refunded_minor >= 0) AND (amount_refunded_minor <= amount_minor)`,
    ),
    check(
      'payments_check2',
      sql`(status <> 'succeeded'::text) OR (succeeded_at IS NOT NULL)`,
    ),
    check(
      'payments_check3',
      sql`(purpose = 'platform_service'::text) = (stripe_account_id IS NULL)`,
    ),
    check(
      'payments_check4',
      sql`(purpose = 'platform_service'::text) OR (project_id IS NOT NULL)`,
    ),
    check(
      'payments_check5',
      sql`(funding_interest_id IS NULL) OR (purpose = 'investment'::text)`,
    ),
    check(
      'payments_check6',
      sql`(funding_round_id IS NULL) OR (purpose <> 'platform_service'::text)`,
    ),
    check(
      'payments_check7',
      sql`(funding_interest_id IS NULL) OR (funding_round_id IS NOT NULL)`,
    ),
    check(
      'payments_payment_method_type_check',
      sql`payment_method_type = ANY (ARRAY['card'::text, 'promptpay'::text])`,
    ),
    check(
      'payments_purpose_check',
      sql`purpose = ANY (ARRAY['project_support'::text, 'investment'::text, 'platform_service'::text])`,
    ),
    check(
      'payments_status_check',
      sql`status = ANY (ARRAY['pending'::text, 'processing'::text, 'succeeded'::text, 'failed'::text, 'canceled'::text])`,
    ),
    check(
      'payments_stripe_payment_intent_id_check',
      sql`stripe_payment_intent_id ~~ 'pi_%'::text`,
    ),
  ],
).enableRLS();

export const refunds = pgTable(
  'refunds',
  {
    id: bigint({ mode: 'number' })
      .primaryKey()
      .generatedAlwaysAsIdentity({
        name: 'refunds_id_seq',
        startWith: 1,
        increment: 1,
        minValue: 1,
        cache: 1,
      }),
    paymentId: bigint('payment_id', { mode: 'number' }).notNull(),
    stripeRefundId: text('stripe_refund_id'),
    amountMinor: bigint('amount_minor', { mode: 'number' }).notNull(),
    reason: text(),
    status: text().default('pending').notNull(),
    requestedBy: bigint('requested_by', { mode: 'number' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('idx_refunds_payment').using(
      'btree',
      table.paymentId.asc().nullsLast().op('int8_ops'),
    ),
    foreignKey({
      columns: [table.paymentId],
      foreignColumns: [payments.id],
      name: 'refunds_payment_id_fkey',
    }).onDelete('restrict'),
    foreignKey({
      columns: [table.requestedBy],
      foreignColumns: [users.id],
      name: 'refunds_requested_by_fkey',
    }),
    unique('refunds_stripe_refund_id_key').on(table.stripeRefundId),
    check('refunds_amount_minor_check', sql`amount_minor > 0`),
    check(
      'refunds_reason_check',
      sql`reason = ANY (ARRAY['requested_by_customer'::text, 'duplicate'::text, 'fraudulent'::text, 'round_cancelled'::text, 'other'::text])`,
    ),
    check(
      'refunds_status_check',
      sql`status = ANY (ARRAY['pending'::text, 'succeeded'::text, 'failed'::text, 'canceled'::text])`,
    ),
    check(
      'refunds_stripe_refund_id_check',
      sql`stripe_refund_id ~~ 're_%'::text`,
    ),
  ],
).enableRLS();

export const stripeWebhookEvents = pgTable(
  'stripe_webhook_events',
  {
    stripeEventId: text('stripe_event_id').primaryKey().notNull(),
    eventType: text('event_type').notNull(),
    stripeAccountId: text('stripe_account_id'),
    livemode: boolean().notNull(),
    payload: jsonb().notNull(),
    receivedAt: timestamp('received_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    processedAt: timestamp('processed_at', {
      withTimezone: true,
      mode: 'string',
    }),
    attempts: smallint().default(0).notNull(),
    lastError: text('last_error'),
  },
  (table) => [
    index('idx_webhooks_unprocessed')
      .using('btree', table.receivedAt.asc().nullsLast().op('timestamptz_ops'))
      .where(sql`(processed_at IS NULL)`),
    check(
      'stripe_webhook_events_stripe_event_id_check',
      sql`stripe_event_id ~~ 'evt_%'::text`,
    ),
  ],
).enableRLS();
