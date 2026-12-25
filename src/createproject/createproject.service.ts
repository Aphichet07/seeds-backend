import { randomBytes } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isUniqueViolation } from '../users/users.repository.js';
import {
  DESCRIPTION_MAX_TEXT,
  type CreateProjectDto,
} from './dto/create-project.dto.js';
import { richTextLength, sanitizeRichText } from './rich-text.js';
import {
  CreateProjectRepository,
  type LinkType,
  type ProjectDetail,
} from './createproject.repository.js';
import type {
  ProjectResponse,
  ProjectStatus,
  PublicProjectResponse,
} from './createproject.types.js';

// TODO: รอทีมตัดสินใจว่าต้องมีขั้นอนุมัติก่อนเผยแพร่ไหม (frontend คาดว่า pending_approval)
const NEW_PROJECT_STATUS: ProjectStatus = 'draft';

// slug ชนกันได้ยากมากเพราะมีตัวสุ่มต่อท้าย ลองใหม่ไม่กี่ครั้งก็พอ
const SLUG_ATTEMPTS = 3;

// หน้า Explore ค้นหา กรอง และแบ่งหน้าเองจากรายการทั้งหมด จึงยังไม่มี ?page=
// จำกัดไว้ไม่ให้ response ใหญ่เกินไป ถ้าผลงานเกินนี้ต้องทำแบ่งหน้าร่วมกับ frontend
const PUBLIC_LIST_LIMIT = 100;

@Injectable()
export class CreateProjectService {
  constructor(private readonly projects: CreateProjectRepository) {}

  async create(
    userId: number,
    dto: CreateProjectDto,
  ): Promise<ProjectResponse> {
    // PS-03: สร้างได้เฉพาะนักศึกษาที่ยืนยันตัวตนผ่าน SSO มหาวิทยาลัยแล้ว
    const creator = await this.projects.findCreator(userId);
    if (
      creator?.role !== 'student' ||
      !creator.verifiedAt ||
      creator.universityId === null
    ) {
      throw new ForbiddenException(
        'Only verified students can create projects',
      );
    }

    const categoryId = await this.projects.findCategoryId(dto.category);
    if (categoryId === undefined) {
      throw new BadRequestException(`Unknown category: ${dto.category}`);
    }

    const description = sanitizeRichText(dto.description);
    const descriptionLength = richTextLength(description);
    if (descriptionLength > DESCRIPTION_MAX_TEXT) {
      throw new BadRequestException(
        `description must be ${DESCRIPTION_MAX_TEXT} characters or fewer`,
      );
    }

    const input = {
      title: dto.title.trim(),
      tagline: dto.tagline.trim(),
      // เหลือแต่แท็กว่าง เช่น <p></p> ถือว่าไม่ได้กรอก
      description: descriptionLength === 0 ? null : description,
      categoryId,
      universityId: creator.universityId,
      stage: dto.stage,
      status: NEW_PROJECT_STATUS,
      createdBy: userId,
      links: toLinks(dto),
      tagNames: toTagNames(dto.tags),
    };

    for (let attempt = 1; ; attempt++) {
      try {
        const { slug } = await this.projects.create({
          ...input,
          slug: makeSlug(input.title),
        });
        return this.getBySlug(slug, userId);
      } catch (error) {
        if (!isUniqueViolation(error) || attempt >= SLUG_ATTEMPTS) throw error;
      }
    }
  }

  /** รายการสำหรับหน้า Explore: เฉพาะผลงานที่ published */
  async listPublished(): Promise<PublicProjectResponse[]> {
    const rows = await this.projects.findPublished(PUBLIC_LIST_LIMIT);
    return rows.map((project) => ({
      ...toResponse(project),
      raisedThb: 0, // TODO: funding_rounds.raised_minor
      creatorAvatarUrl: project.creatorAvatarUrl ?? '',
    }));
  }

  /** ผลงานที่ยังไม่ published เห็นได้เฉพาะคนสร้าง คนอื่นได้ 404 เหมือนไม่มีผลงานนี้ */
  async getBySlug(
    slug: string,
    viewerId: number | null,
  ): Promise<ProjectResponse> {
    const project = await this.projects.findBySlug(slug);
    if (
      !project ||
      (project.status !== 'published' && project.createdBy !== viewerId)
    ) {
      throw new NotFoundException('Project not found');
    }
    return toResponse(project);
  }
}

/** เช่น "Smart Farm IoT!" → "smart-farm-iot-3fa9c1" (เก็บตัวอักษรไทยไว้) */
export function makeSlug(title: string): string {
  const base = title
    .normalize('NFC')
    .toLowerCase()
    .replace(/[^a-z0-9\u0E00-\u0E7F\s-]/g, '')
    .trim()
    .replace(/[\s-]+/g, '-')
    .slice(0, 48)
    .replace(/-+$/, '');
  return `${base || 'project'}-${randomBytes(3).toString('hex')}`;
}

function toLinks(dto: CreateProjectDto): { linkType: LinkType; url: string }[] {
  const candidates: { linkType: LinkType; url: string }[] = [
    { linkType: 'github', url: dto.githubUrl.trim() },
    { linkType: 'figma', url: dto.figmaUrl.trim() },
    { linkType: 'video', url: dto.videoUrl.trim() },
  ];
  // project_links ห้าม url ซ้ำในโปรเจกต์เดียวกัน
  const seen = new Set<string>();
  return candidates.filter((link) => {
    if (link.url === '' || seen.has(link.url)) return false;
    seen.add(link.url);
    return true;
  });
}

/** ตัดช่องว่าง ตัดอันว่าง และตัดชื่อซ้ำแบบไม่สนตัวพิมพ์ (tags.name เป็น citext) */
function toTagNames(rawTags: string[]): string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const raw of rawTags) {
    const name = raw.trim();
    const key = name.toLowerCase();
    if (name === '' || seen.has(key)) continue;
    seen.add(key);
    names.push(name);
  }
  return names;
}

function toResponse(project: ProjectDetail): ProjectResponse {
  const linkOf = (type: string) =>
    project.links.find((link) => link.linkType === type)?.url ?? '';
  return {
    publicId: project.publicId,
    slug: project.slug,
    status: project.status as ProjectStatus,
    title: project.title,
    tagline: project.tagline ?? '',
    category: project.categorySlug ?? '',
    description: project.description ?? '',
    stage: project.stage,
    tags: project.tags,
    githubUrl: linkOf('github'),
    figmaUrl: linkOf('figma'),
    videoUrl: linkOf('video'),
    creatorName: project.creatorName,
    university: project.universityName ?? '',
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
    likesCount: project.likeCount,
    commentsCount: project.commentCount,
    isLikedByMe: false, // TODO: ทำพร้อม POST /projects/:slug/like
    academicYear: '',
    faculty: '',
    media: [],
    coverMediaId: null,
    fundingGoalThb: null,
    fundingDeadline: '',
    teammates: [],
    sprints: [],
    comments: [],
    progressUpdates: [],
  };
}
