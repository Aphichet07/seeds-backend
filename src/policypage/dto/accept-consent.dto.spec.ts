import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { AcceptConsentDto } from './accept-consent.dto.js';

// ใช้ตั้งค่าเดียวกับ main.ts
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
});

function validate(body: unknown) {
  return pipe.transform(body, { type: 'body', metatype: AcceptConsentDto });
}

// payload แบบที่ consentService.acceptPolicy ของ frontend ส่งมา
const validBody = {
  policyVersion: '1.0.0',
  acceptedPrivacyPolicy: true,
  acceptedTermsOfService: true,
  acceptedMarketingUpdates: false,
  locale: 'TH',
  acceptedAt: '2026-12-23T03:00:00.000Z',
};

describe('AcceptConsentDto', () => {
  it('accepts the payload the frontend sends', async () => {
    await expect(validate(validBody)).resolves.toBeDefined();
  });

  it('accepts a payload without acceptedAt', async () => {
    const { acceptedAt: _ignored, ...body } = validBody;
    await expect(validate(body)).resolves.toBeDefined();
  });

  it.each([
    [
      'privacy policy not accepted',
      { ...validBody, acceptedPrivacyPolicy: false },
    ],
    [
      'terms of service not accepted',
      { ...validBody, acceptedTermsOfService: false },
    ],
    [
      'privacy policy as a string',
      { ...validBody, acceptedPrivacyPolicy: 'true' },
    ],
    [
      'marketing missing',
      { ...validBody, acceptedMarketingUpdates: undefined },
    ],
    ['a malformed policy version', { ...validBody, policyVersion: 'latest' }],
    ['an unknown locale', { ...validBody, locale: 'JP' }],
    ['an extra field', { ...validBody, userId: 1 }],
  ])('rejects %s', async (_name, body) => {
    await expect(validate(body)).rejects.toBeInstanceOf(BadRequestException);
  });
});
