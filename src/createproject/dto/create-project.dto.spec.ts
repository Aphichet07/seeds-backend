import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { CreateProjectDto } from './create-project.dto.js';

// ใช้ตั้งค่าเดียวกับ main.ts
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
});

function validate(body: unknown) {
  return pipe.transform(body, { type: 'body', metatype: CreateProjectDto });
}

// payload แบบที่ CreateProjectPageClient ของ frontend ส่งมา
const validBody = {
  title: 'Smart Farm IoT',
  tagline: 'Cheap soil sensors',
  category: 'science-tech',
  academicYear: 'Year 3',
  faculty: 'Science',
  media: [
    {
      id: 'm1',
      fileName: 'a.png',
      mimeType: 'image/png',
      dataUrl: 'data:image/png;base64,AAAA',
      isCover: true,
    },
  ],
  coverMediaId: 'm1',
  videoUrl: '',
  githubUrl: 'https://github.com/team/farm',
  figmaUrl: '',
  description: 'Long description',
  tags: ['IoT', 'Arduino'],
  stage: 'prototype',
  fundingGoalThb: null,
  fundingDeadline: '',
  teammates: [{ email: 'b@kmutt.ac.th', position: 'Designer' }],
  sprints: [],
};

describe('CreateProjectDto', () => {
  it('accepts the payload the frontend sends', async () => {
    await expect(validate(validBody)).resolves.toBeDefined();
  });

  it('accepts a payload without the not-yet-saved fields', async () => {
    const {
      academicYear: _a,
      faculty: _f,
      media: _m,
      coverMediaId: _c,
      fundingGoalThb: _g,
      fundingDeadline: _d,
      teammates: _t,
      sprints: _s,
      ...required
    } = validBody;
    await expect(validate(required)).resolves.toBeDefined();
  });

  it.each([
    ['a blank title', { ...validBody, title: '   ' }],
    ['a title over 150 chars', { ...validBody, title: 'a'.repeat(151) }],
    ['a missing tagline', { ...validBody, tagline: undefined }],
    ['a tagline over 200 chars', { ...validBody, tagline: 'a'.repeat(201) }],
    [
      'a description over 500 chars',
      { ...validBody, description: 'a'.repeat(501) },
    ],
    ['an unknown stage', { ...validBody, stage: 'launched' }],
    ['more than 10 tags', { ...validBody, tags: Array(11).fill('x') }],
    ['a tag over 50 chars', { ...validBody, tags: ['a'.repeat(51)] }],
    [
      'a link that is not http(s)',
      { ...validBody, githubUrl: 'javascript:alert(1)' },
    ],
    ['more than 4 teammates', { ...validBody, teammates: Array(5).fill({}) }],
    ['a status set by the client', { ...validBody, status: 'published' }],
  ])('rejects %s', async (_name, body) => {
    await expect(validate(body)).rejects.toBeInstanceOf(BadRequestException);
  });
});
