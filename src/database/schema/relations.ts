import { relations } from 'drizzle-orm/relations';
import {
  projectShares,
  comments,
  projectLikes,
  wishlistItems,
} from './engagement.js';
import { fundingRounds, fundingInterests } from './funding.js';
import {
  stripeCustomers,
  projectStripeAccounts,
  payments,
  refunds,
} from './payments.js';
import {
  projectMedia,
  projects,
  projectInvitations,
  projectAwards,
  projectLinks,
  projectMilestones,
  projectUpdates,
  projectTags,
  projectMembers,
} from './projects.js';
import { categories, tags } from './taxonomy.js';
import { universities, universitySsoConfigs } from './universities.js';
import {
  authIdentities,
  users,
  studentProfiles,
  generalProfiles,
  generalProfileInterests,
} from './users.js';

export const universitySsoConfigsRelations = relations(
  universitySsoConfigs,
  ({ one, many }) => ({
    university: one(universities, {
      fields: [universitySsoConfigs.universityId],
      references: [universities.id],
    }),
    authIdentities: many(authIdentities),
  }),
);

export const universitiesRelations = relations(universities, ({ many }) => ({
  universitySsoConfigs: many(universitySsoConfigs),
  studentProfiles: many(studentProfiles),
  projects: many(projects),
}));

export const authIdentitiesRelations = relations(authIdentities, ({ one }) => ({
  universitySsoConfig: one(universitySsoConfigs, {
    fields: [authIdentities.ssoConfigId],
    references: [universitySsoConfigs.id],
  }),
  user: one(users, {
    fields: [authIdentities.userId],
    references: [users.id],
  }),
}));

export const usersRelations = relations(users, ({ many }) => ({
  authIdentities: many(authIdentities),
  studentProfiles: many(studentProfiles),
  generalProfiles: many(generalProfiles),
  projects: many(projects),
  projectInvitations_acceptedUserId: many(projectInvitations, {
    relationName: 'projectInvitations_acceptedUserId_users_id',
  }),
  projectInvitations_invitedBy: many(projectInvitations, {
    relationName: 'projectInvitations_invitedBy_users_id',
  }),
  projectInvitations_invitedUserId: many(projectInvitations, {
    relationName: 'projectInvitations_invitedUserId_users_id',
  }),
  projectAwards_createdBy: many(projectAwards, {
    relationName: 'projectAwards_createdBy_users_id',
  }),
  projectAwards_verifiedBy: many(projectAwards, {
    relationName: 'projectAwards_verifiedBy_users_id',
  }),
  projectUpdates: many(projectUpdates),
  projectMedias: many(projectMedia),
  projectShares: many(projectShares),
  comments: many(comments),
  fundingInterests: many(fundingInterests),
  stripeCustomers: many(stripeCustomers),
  projectStripeAccounts: many(projectStripeAccounts),
  payments: many(payments),
  refunds: many(refunds),
  projectLikes: many(projectLikes),
  wishlistItems: many(wishlistItems),
  projectMembers: many(projectMembers),
}));

export const studentProfilesRelations = relations(
  studentProfiles,
  ({ one }) => ({
    university: one(universities, {
      fields: [studentProfiles.universityId],
      references: [universities.id],
    }),
    user: one(users, {
      fields: [studentProfiles.userId],
      references: [users.id],
    }),
  }),
);

export const generalProfilesRelations = relations(
  generalProfiles,
  ({ one, many }) => ({
    user: one(users, {
      fields: [generalProfiles.userId],
      references: [users.id],
    }),
    generalProfileInterests: many(generalProfileInterests),
  }),
);

export const projectsRelations = relations(projects, ({ one, many }) => ({
  projectMedia: one(projectMedia, {
    fields: [projects.coverMediaId],
    references: [projectMedia.id],
    relationName: 'projects_coverMediaId_projectMedia_id',
  }),
  category: one(categories, {
    fields: [projects.categoryId],
    references: [categories.id],
  }),
  user: one(users, {
    fields: [projects.createdBy],
    references: [users.id],
  }),
  university: one(universities, {
    fields: [projects.universityId],
    references: [universities.id],
  }),
  projectInvitations: many(projectInvitations),
  projectAwards: many(projectAwards),
  projectLinks: many(projectLinks),
  projectMilestones: many(projectMilestones),
  projectUpdates: many(projectUpdates),
  projectMedias: many(projectMedia, {
    relationName: 'projectMedia_projectId_projects_id',
  }),
  projectShares: many(projectShares),
  comments: many(comments),
  fundingRounds: many(fundingRounds),
  projectStripeAccounts: many(projectStripeAccounts),
  payments: many(payments),
  projectTags: many(projectTags),
  projectLikes: many(projectLikes),
  wishlistItems: many(wishlistItems),
  projectMembers: many(projectMembers),
}));

export const projectMediaRelations = relations(
  projectMedia,
  ({ one, many }) => ({
    projects: many(projects, {
      relationName: 'projects_coverMediaId_projectMedia_id',
    }),
    projectAwards: many(projectAwards),
    project: one(projects, {
      fields: [projectMedia.projectId],
      references: [projects.id],
      relationName: 'projectMedia_projectId_projects_id',
    }),
    projectUpdate: one(projectUpdates, {
      fields: [projectMedia.updateId],
      references: [projectUpdates.id],
    }),
    user: one(users, {
      fields: [projectMedia.uploadedBy],
      references: [users.id],
    }),
  }),
);

export const categoriesRelations = relations(categories, ({ many }) => ({
  projects: many(projects),
  generalProfileInterests: many(generalProfileInterests),
}));

export const projectInvitationsRelations = relations(
  projectInvitations,
  ({ one }) => ({
    user_acceptedUserId: one(users, {
      fields: [projectInvitations.acceptedUserId],
      references: [users.id],
      relationName: 'projectInvitations_acceptedUserId_users_id',
    }),
    user_invitedBy: one(users, {
      fields: [projectInvitations.invitedBy],
      references: [users.id],
      relationName: 'projectInvitations_invitedBy_users_id',
    }),
    user_invitedUserId: one(users, {
      fields: [projectInvitations.invitedUserId],
      references: [users.id],
      relationName: 'projectInvitations_invitedUserId_users_id',
    }),
    project: one(projects, {
      fields: [projectInvitations.projectId],
      references: [projects.id],
    }),
  }),
);

export const projectAwardsRelations = relations(projectAwards, ({ one }) => ({
  projectMedia: one(projectMedia, {
    fields: [projectAwards.certificateMediaId],
    references: [projectMedia.id],
  }),
  user_createdBy: one(users, {
    fields: [projectAwards.createdBy],
    references: [users.id],
    relationName: 'projectAwards_createdBy_users_id',
  }),
  project: one(projects, {
    fields: [projectAwards.projectId],
    references: [projects.id],
  }),
  user_verifiedBy: one(users, {
    fields: [projectAwards.verifiedBy],
    references: [users.id],
    relationName: 'projectAwards_verifiedBy_users_id',
  }),
}));

export const projectLinksRelations = relations(projectLinks, ({ one }) => ({
  project: one(projects, {
    fields: [projectLinks.projectId],
    references: [projects.id],
  }),
}));

export const projectMilestonesRelations = relations(
  projectMilestones,
  ({ one, many }) => ({
    project: one(projects, {
      fields: [projectMilestones.projectId],
      references: [projects.id],
    }),
    projectUpdates: many(projectUpdates),
  }),
);

export const projectUpdatesRelations = relations(
  projectUpdates,
  ({ one, many }) => ({
    user: one(users, {
      fields: [projectUpdates.authorId],
      references: [users.id],
    }),
    projectMilestone: one(projectMilestones, {
      fields: [projectUpdates.milestoneId],
      references: [projectMilestones.id],
    }),
    project: one(projects, {
      fields: [projectUpdates.projectId],
      references: [projects.id],
    }),
    projectMedias: many(projectMedia),
  }),
);

export const projectSharesRelations = relations(projectShares, ({ one }) => ({
  project: one(projects, {
    fields: [projectShares.projectId],
    references: [projects.id],
  }),
  user: one(users, {
    fields: [projectShares.userId],
    references: [users.id],
  }),
}));

export const commentsRelations = relations(comments, ({ one, many }) => ({
  comment: one(comments, {
    fields: [comments.parentId],
    references: [comments.id],
    relationName: 'comments_parentId_comments_id',
  }),
  comments: many(comments, {
    relationName: 'comments_parentId_comments_id',
  }),
  project: one(projects, {
    fields: [comments.projectId],
    references: [projects.id],
  }),
  user: one(users, {
    fields: [comments.userId],
    references: [users.id],
  }),
}));

export const fundingRoundsRelations = relations(
  fundingRounds,
  ({ one, many }) => ({
    project: one(projects, {
      fields: [fundingRounds.projectId],
      references: [projects.id],
    }),
    fundingInterests: many(fundingInterests),
    payments: many(payments),
  }),
);

export const fundingInterestsRelations = relations(
  fundingInterests,
  ({ one, many }) => ({
    user: one(users, {
      fields: [fundingInterests.investorUserId],
      references: [users.id],
    }),
    fundingRound: one(fundingRounds, {
      fields: [fundingInterests.roundId],
      references: [fundingRounds.id],
    }),
    payments: many(payments),
  }),
);

export const stripeCustomersRelations = relations(
  stripeCustomers,
  ({ one }) => ({
    user: one(users, {
      fields: [stripeCustomers.userId],
      references: [users.id],
    }),
  }),
);

export const projectStripeAccountsRelations = relations(
  projectStripeAccounts,
  ({ one, many }) => ({
    user: one(users, {
      fields: [projectStripeAccounts.onboardedBy],
      references: [users.id],
    }),
    project: one(projects, {
      fields: [projectStripeAccounts.projectId],
      references: [projects.id],
    }),
    payments: many(payments),
  }),
);

export const paymentsRelations = relations(payments, ({ one, many }) => ({
  fundingInterest: one(fundingInterests, {
    fields: [payments.fundingInterestId],
    references: [fundingInterests.id],
  }),
  fundingRound: one(fundingRounds, {
    fields: [payments.fundingRoundId],
    references: [fundingRounds.id],
  }),
  user: one(users, {
    fields: [payments.payerUserId],
    references: [users.id],
  }),
  project: one(projects, {
    fields: [payments.projectId],
    references: [projects.id],
  }),
  projectStripeAccount: one(projectStripeAccounts, {
    fields: [payments.stripeAccountId],
    references: [projectStripeAccounts.stripeAccountId],
  }),
  refunds: many(refunds),
}));

export const refundsRelations = relations(refunds, ({ one }) => ({
  payment: one(payments, {
    fields: [refunds.paymentId],
    references: [payments.id],
  }),
  user: one(users, {
    fields: [refunds.requestedBy],
    references: [users.id],
  }),
}));

export const generalProfileInterestsRelations = relations(
  generalProfileInterests,
  ({ one }) => ({
    category: one(categories, {
      fields: [generalProfileInterests.categoryId],
      references: [categories.id],
    }),
    generalProfile: one(generalProfiles, {
      fields: [generalProfileInterests.userId],
      references: [generalProfiles.userId],
    }),
  }),
);

export const projectTagsRelations = relations(projectTags, ({ one }) => ({
  project: one(projects, {
    fields: [projectTags.projectId],
    references: [projects.id],
  }),
  tag: one(tags, {
    fields: [projectTags.tagId],
    references: [tags.id],
  }),
}));

export const tagsRelations = relations(tags, ({ many }) => ({
  projectTags: many(projectTags),
}));

export const projectLikesRelations = relations(projectLikes, ({ one }) => ({
  project: one(projects, {
    fields: [projectLikes.projectId],
    references: [projects.id],
  }),
  user: one(users, {
    fields: [projectLikes.userId],
    references: [users.id],
  }),
}));

export const wishlistItemsRelations = relations(wishlistItems, ({ one }) => ({
  project: one(projects, {
    fields: [wishlistItems.projectId],
    references: [projects.id],
  }),
  user: one(users, {
    fields: [wishlistItems.userId],
    references: [users.id],
  }),
}));

export const projectMembersRelations = relations(projectMembers, ({ one }) => ({
  project: one(projects, {
    fields: [projectMembers.projectId],
    references: [projects.id],
  }),
  user: one(users, {
    fields: [projectMembers.userId],
    references: [users.id],
  }),
}));
