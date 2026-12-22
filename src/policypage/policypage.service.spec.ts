import { Test } from '@nestjs/testing';
import { PolicyPageRepository } from './policypage.repository.js';
import { PolicyPageService } from './policypage.service.js';

describe('PolicyPageService', () => {
  let service: PolicyPageService;
  const consents = { findLatest: vi.fn(), create: vi.fn() };

  const record = {
    policyVersion: '1.0.0',
    acceptedPrivacyPolicy: true,
    acceptedTermsOfService: true,
    acceptedMarketingUpdates: false,
    acceptedAt: '2026-12-23T03:00:00.000Z',
    locale: 'TH' as const,
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    vi.useRealTimers();
    const module = await Test.createTestingModule({
      providers: [
        PolicyPageService,
        { provide: PolicyPageRepository, useValue: consents },
      ],
    }).compile();
    service = module.get(PolicyPageService);
  });

  describe('getLatest', () => {
    it('returns the latest consent of the user', async () => {
      consents.findLatest.mockResolvedValue(record);

      await expect(service.getLatest(7)).resolves.toEqual(record);
      expect(consents.findLatest).toHaveBeenCalledWith(7);
    });

    it('returns null when the user has never accepted', async () => {
      consents.findLatest.mockResolvedValue(undefined);

      await expect(service.getLatest(7)).resolves.toBeNull();
    });
  });

  describe('accept', () => {
    const dto = {
      policyVersion: '1.0.0',
      acceptedPrivacyPolicy: true,
      acceptedTermsOfService: true,
      acceptedMarketingUpdates: true,
      locale: 'EN' as const,
      acceptedAt: '1999-01-01T00:00:00.000Z',
    };

    it('records the server time, not the time the browser sent', async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-12-23T03:00:00.000Z'));
      consents.create.mockImplementation(({ userId: _u, ...saved }) =>
        Promise.resolve(saved),
      );

      const saved = await service.accept(7, dto);

      expect(consents.create).toHaveBeenCalledWith({
        userId: 7,
        policyVersion: '1.0.0',
        acceptedPrivacyPolicy: true,
        acceptedTermsOfService: true,
        acceptedMarketingUpdates: true,
        locale: 'EN',
        acceptedAt: '2026-12-23T03:00:00.000Z',
      });
      expect(saved.acceptedAt).toBe('2026-12-23T03:00:00.000Z');
      expect(saved).not.toHaveProperty('userId');
    });
  });
});
