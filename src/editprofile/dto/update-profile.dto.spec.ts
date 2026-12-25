import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { UpdateProfileDto } from './update-profile.dto.js';

// ใช้ตั้งค่าเดียวกับ main.ts
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
});

function validate(body: unknown) {
  return pipe.transform(body, { type: 'body', metatype: UpdateProfileDto });
}

// payload แบบที่ EditProfileForm ของ frontend ส่งมา
const validBody = {
  displayName: 'Somchai',
  bio: 'Applied Computer Science student',
  bannerColor: '#1D6CE2',
  skills: ['TypeScript', 'Next.js'],
  contactLinks: {
    githubUrl: 'https://github.com/somchai',
    linkedinUrl: '',
    portfolioUrl: '',
    contactEmail: '',
    showContactPublicly: false,
  },
};

describe('UpdateProfileDto', () => {
  it('accepts the payload the frontend sends', async () => {
    await expect(validate(validBody)).resolves.toBeDefined();
  });

  it('accepts a payload without bannerColor, skills and contactLinks', async () => {
    await expect(
      validate({ displayName: 'Somchai', bio: '' }),
    ).resolves.toBeDefined();
  });

  it.each([
    ['a blank displayName', { ...validBody, displayName: '   ' }],
    [
      'a displayName over 100 chars',
      { ...validBody, displayName: 'a'.repeat(101) },
    ],
    ['a bio over 300 chars', { ...validBody, bio: 'a'.repeat(301) }],
    ['more than 12 skills', { ...validBody, skills: Array(13).fill('x') }],
    [
      'a contactLinks without showContactPublicly',
      {
        ...validBody,
        contactLinks: {
          ...validBody.contactLinks,
          showContactPublicly: undefined,
        },
      },
    ],
    ['a short hex bannerColor', { ...validBody, bannerColor: '#FFF' }],
    [
      'a bannerColor with extra CSS',
      { ...validBody, bannerColor: '#1D6CE2;background:url(x)' },
    ],
    ['an SSO field such as faculty', { ...validBody, faculty: 'Engineering' }],
    ['a role change', { ...validBody, role: 'student' }],
  ])('rejects %s', async (_name, body) => {
    await expect(validate(body)).rejects.toBeInstanceOf(BadRequestException);
  });
});
