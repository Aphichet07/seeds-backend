import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { CreateProjectDto } from './dto/create-project.dto.js';
import { CreateProjectRepository } from './createproject.repository.js';
import { makeSlug, CreateProjectService } from './createproject.service.js';

function uniqueViolation() {
  return Object.assign(new Error('duplicate key'), { code: '23505' });
}

describe('CreateProjectService', () => {
  let service: CreateProjectService;
  const projects = {
    findCreator: vi.fn(),
    findCategoryId: vi.fn(),
    create: vi.fn(),
    findBySlug: vi.fn(),
    findPublished: vi.fn(),
  };

  const verifiedStudent = {
    role: 'student',
    verifiedAt: '2026-08-15T09:30:00Z',
    universityId: 1,
  };

  const dto: CreateProjectDto = {
    title: '  Smart Farm IoT  ',
    tagline: ' Cheap soil sensors ',
    category: 'science-tech',
    description: '',
    stage: 'prototype',
    tags: ['IoT', ' iot ', '', 'Arduino'],
    githubUrl: 'https://github.com/team/farm',
    figmaUrl: '',
    videoUrl: 'https://github.com/team/farm',
    media: [{ dataUrl: 'data:image/png;base64,AAAA' }],
    teammates: [],
    sprints: [],
  };

  const withDescription = (description: string): CreateProjectDto =>
    Object.assign({}, dto, { description });

  const savedProject = {
    id: 42,
    publicId: 'prj-uuid',
    slug: 'smart-farm-iot-abc123',
    status: 'draft',
    title: 'Smart Farm IoT',
    tagline: 'Cheap soil sensors',
    description: null,
    stage: 'prototype',
    createdBy: 7,
    likeCount: 0,
    commentCount: 0,
    createdAt: '2026-12-23T00:00:00Z',
    updatedAt: '2026-12-23T00:00:00Z',
    categorySlug: 'science-tech',
    creatorName: 'A',
    creatorAvatarUrl: null,
    universityName: 'KMUTT',
    links: [{ linkType: 'github', url: 'https://github.com/team/farm' }],
    tags: ['Arduino', 'IoT'],
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        CreateProjectService,
        { provide: CreateProjectRepository, useValue: projects },
      ],
    }).compile();
    service = module.get(CreateProjectService);
  });

  describe('create', () => {
    beforeEach(() => {
      projects.findCreator.mockResolvedValue(verifiedStudent);
      projects.findCategoryId.mockResolvedValue(3);
      projects.create.mockResolvedValue({ slug: savedProject.slug });
      projects.findBySlug.mockResolvedValue(savedProject);
    });

    it('removes unsafe HTML from the description before saving', async () => {
      await service.create(
        7,
        withDescription('<p onclick="x()">Hi</p><script>alert(1)</script>'),
      );

      expect(projects.create.mock.calls[0][0].description).toBe('<p>Hi</p>');
    });

    it('stores a description with only empty tags as null', async () => {
      await service.create(7, withDescription('<p><br></p>'));

      expect(projects.create.mock.calls[0][0].description).toBeNull();
    });

    it('limits the visible text, not the HTML, to 2000 chars', async () => {
      const html = (n: number) => `<p><strong>${'a'.repeat(n)}</strong></p>`;

      await service.create(7, withDescription(html(2000)));
      expect(projects.create).toHaveBeenCalledTimes(1);

      await expect(
        service.create(7, withDescription(html(2001))),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(projects.create).toHaveBeenCalledTimes(1);
    });

    it('saves a cleaned project as draft and returns it', async () => {
      const result = await service.create(7, dto);

      expect(projects.findCategoryId).toHaveBeenCalledWith('science-tech');
      const saved = projects.create.mock.calls[0][0];
      expect(saved).toMatchObject({
        title: 'Smart Farm IoT',
        tagline: 'Cheap soil sensors',
        description: null,
        categoryId: 3,
        universityId: 1,
        stage: 'prototype',
        status: 'draft',
        createdBy: 7,
      });
      expect(saved.slug).toMatch(/^smart-farm-iot-[0-9a-f]{6}$/);
      expect(result).toMatchObject({
        slug: 'smart-farm-iot-abc123',
        status: 'draft',
        category: 'science-tech',
        githubUrl: 'https://github.com/team/farm',
        figmaUrl: '',
        university: 'KMUTT',
        media: [],
        tags: ['Arduino', 'IoT'],
      });
    });

    it('drops empty and duplicate tags and links', async () => {
      await service.create(7, dto);

      const saved = projects.create.mock.calls[0][0];
      expect(saved.tagNames).toEqual(['IoT', 'Arduino']);
      // videoUrl ซ้ำกับ githubUrl และ figmaUrl ว่าง
      expect(saved.links).toEqual([
        { linkType: 'github', url: 'https://github.com/team/farm' },
      ]);
    });

    it('retries with a new slug when the slug is taken', async () => {
      projects.create
        .mockRejectedValueOnce(uniqueViolation())
        .mockResolvedValueOnce({ slug: savedProject.slug });

      await service.create(7, dto);

      expect(projects.create).toHaveBeenCalledTimes(2);
      const [first, second] = projects.create.mock.calls.map((c) => c[0].slug);
      expect(first).not.toBe(second);
    });

    it('gives up after 3 slug collisions', async () => {
      projects.create.mockRejectedValue(uniqueViolation());

      await expect(service.create(7, dto)).rejects.toMatchObject({
        code: '23505',
      });
      expect(projects.create).toHaveBeenCalledTimes(3);
    });

    it.each([
      ['a general user', { ...verifiedStudent, role: 'general' }],
      ['an unverified student', { ...verifiedStudent, verifiedAt: null }],
      [
        'a student without a university',
        { ...verifiedStudent, universityId: null },
      ],
      ['a deleted user', undefined],
    ])('rejects %s with 403', async (_name, creator) => {
      projects.findCreator.mockResolvedValue(creator);

      await expect(service.create(7, dto)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
      expect(projects.create).not.toHaveBeenCalled();
    });

    it('rejects an unknown category with 400', async () => {
      projects.findCategoryId.mockResolvedValue(undefined);

      await expect(service.create(7, dto)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(projects.create).not.toHaveBeenCalled();
    });
  });

  describe('listPublished', () => {
    it('returns the Explore card shape without internal ids', async () => {
      projects.findPublished.mockResolvedValue([
        { ...savedProject, status: 'published', likeCount: 3 },
      ]);

      const [item, ...rest] = await service.listPublished();

      expect(rest).toEqual([]);
      expect(item).toMatchObject({
        slug: 'smart-farm-iot-abc123',
        status: 'published',
        category: 'science-tech',
        likesCount: 3,
        tags: ['Arduino', 'IoT'],
        media: [],
        teammates: [],
        raisedThb: 0,
        creatorAvatarUrl: '',
      });
      expect(item).not.toHaveProperty('id');
      expect(item).not.toHaveProperty('createdBy');
    });

    it('returns an empty list when nothing is published', async () => {
      projects.findPublished.mockResolvedValue([]);

      await expect(service.listPublished()).resolves.toEqual([]);
    });
  });

  describe('getBySlug', () => {
    it('shows a published project to anyone', async () => {
      projects.findBySlug.mockResolvedValue({
        ...savedProject,
        status: 'published',
      });

      await expect(service.getBySlug('s', null)).resolves.toMatchObject({
        status: 'published',
      });
    });

    it('shows a draft to its creator', async () => {
      projects.findBySlug.mockResolvedValue(savedProject);

      await expect(service.getBySlug('s', 7)).resolves.toMatchObject({
        status: 'draft',
      });
    });

    it.each([
      ['a guest', null],
      ['another user', 8],
    ])('hides a draft from %s with 404', async (_name, viewerId) => {
      projects.findBySlug.mockResolvedValue(savedProject);

      await expect(service.getBySlug('s', viewerId)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('returns 404 for an unknown slug', async () => {
      projects.findBySlug.mockResolvedValue(undefined);

      await expect(service.getBySlug('nope', 7)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('never exposes internal ids', async () => {
      projects.findBySlug.mockResolvedValue(savedProject);

      const result = await service.getBySlug('s', 7);

      expect(result).not.toHaveProperty('id');
      expect(result).not.toHaveProperty('createdBy');
    });
  });
});

describe('makeSlug', () => {
  it.each([
    ['Smart Farm IoT!', /^smart-farm-iot-[0-9a-f]{6}$/],
    ['  ระบบ   จองห้อง  ', /^ระบบ-จองห้อง-[0-9a-f]{6}$/],
    ['!!!', /^project-[0-9a-f]{6}$/],
    ['a'.repeat(100), /^a{48}-[0-9a-f]{6}$/],
  ])('turns %j into a URL-safe slug', (title, pattern) => {
    expect(makeSlug(title)).toMatch(pattern);
  });
});
