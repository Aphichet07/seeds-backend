import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, inArray, isNull } from 'drizzle-orm';
import type { Database } from '../database/database.types.js';
import {
  categories,
  projectLinks,
  projectMembers,
  projects,
  projectTags,
  studentProfiles,
  tags,
  universities,
  users,
} from '../database/schema/index.js';
import type { ProjectStatus } from './createproject.types.js';

export type LinkType = 'github' | 'figma' | 'video';

export interface CreatorInfo {
  role: string;
  verifiedAt: string | null;
  universityId: number | null;
}

export interface NewProject {
  slug: string;
  title: string;
  tagline: string;
  description: string | null;
  categoryId: number;
  universityId: number;
  stage: string;
  status: ProjectStatus;
  createdBy: number;
  links: { linkType: LinkType; url: string }[];
  tagNames: string[];
}

export interface ProjectRow {
  id: number;
  publicId: string;
  slug: string;
  status: string;
  title: string;
  tagline: string | null;
  description: string | null;
  stage: string;
  createdBy: number;
  likeCount: number;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
  categorySlug: string | null;
  creatorName: string;
  universityName: string | null;
}

export interface ProjectDetail extends ProjectRow {
  links: { linkType: string; url: string }[];
  tags: string[];
}

@Injectable()
export class CreateProjectRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findCategoryId(slug: string): Promise<number | undefined> {
    const [row] = await this.db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.slug, slug));
    return row?.id;
  }

  /** ข้อมูลนักศึกษาของคนสร้าง (verifiedAt/universityId เป็น null ถ้าไม่มี student_profiles) */
  async findCreator(userId: number): Promise<CreatorInfo | undefined> {
    const [row] = await this.db
      .select({
        role: users.role,
        verifiedAt: studentProfiles.verifiedAt,
        universityId: studentProfiles.universityId,
      })
      .from(users)
      .leftJoin(studentProfiles, eq(studentProfiles.userId, users.id))
      .where(and(eq(users.id, userId), isNull(users.deletedAt)));
    return row;
  }

  /**
   * สร้าง project + owner + links + tags ใน transaction เดียว
   * ถ้า slug ซ้ำ จะ throw unique violation และไม่มีอะไรถูกบันทึก
   */
  create(input: NewProject): Promise<{ slug: string }> {
    return this.db.transaction(async (tx) => {
      const [project] = await tx
        .insert(projects)
        .values({
          slug: input.slug,
          title: input.title,
          tagline: input.tagline,
          description: input.description,
          categoryId: input.categoryId,
          universityId: input.universityId,
          stage: input.stage,
          status: input.status,
          publishedAt:
            input.status === 'published' ? new Date().toISOString() : null,
          createdBy: input.createdBy,
        })
        .returning({ id: projects.id, slug: projects.slug });

      await tx.insert(projectMembers).values({
        projectId: project.id,
        userId: input.createdBy,
        role: 'owner',
      });

      if (input.links.length > 0) {
        await tx.insert(projectLinks).values(
          input.links.map((link, index) => ({
            projectId: project.id,
            linkType: link.linkType,
            url: link.url,
            sortOrder: index,
          })),
        );
      }

      if (input.tagNames.length > 0) {
        // tags.name เป็น citext: ชื่อเดียวกันต่างตัวพิมพ์ใช้แถวเดียวกัน
        await tx
          .insert(tags)
          .values(input.tagNames.map((name) => ({ name })))
          .onConflictDoNothing({ target: tags.name });
        const tagRows = await tx
          .select({ id: tags.id })
          .from(tags)
          .where(inArray(tags.name, input.tagNames));
        // drizzle ไม่ยอมให้ insert รายการว่าง
        if (tagRows.length > 0) {
          await tx
            .insert(projectTags)
            .values(
              tagRows.map((tag) => ({ projectId: project.id, tagId: tag.id })),
            )
            .onConflictDoNothing();
        }
      }

      return { slug: project.slug };
    });
  }

  async findBySlug(slug: string): Promise<ProjectDetail | undefined> {
    const [row] = await this.db
      .select({
        id: projects.id,
        publicId: projects.publicId,
        slug: projects.slug,
        status: projects.status,
        title: projects.title,
        tagline: projects.tagline,
        description: projects.description,
        stage: projects.stage,
        createdBy: projects.createdBy,
        likeCount: projects.likeCount,
        commentCount: projects.commentCount,
        createdAt: projects.createdAt,
        updatedAt: projects.updatedAt,
        categorySlug: categories.slug,
        creatorName: users.displayName,
        universityName: universities.nameEn,
      })
      .from(projects)
      .innerJoin(users, eq(users.id, projects.createdBy))
      .leftJoin(categories, eq(categories.id, projects.categoryId))
      .leftJoin(universities, eq(universities.id, projects.universityId))
      .where(and(eq(projects.slug, slug), isNull(projects.deletedAt)));
    if (!row) return undefined;

    const links = await this.db
      .select({ linkType: projectLinks.linkType, url: projectLinks.url })
      .from(projectLinks)
      .where(eq(projectLinks.projectId, row.id))
      .orderBy(asc(projectLinks.sortOrder));

    const tagRows = await this.db
      .select({ name: tags.name })
      .from(projectTags)
      .innerJoin(tags, eq(tags.id, projectTags.tagId))
      .where(eq(projectTags.projectId, row.id))
      .orderBy(asc(tags.name));

    return { ...row, links, tags: tagRows.map((tag) => tag.name) };
  }
}
