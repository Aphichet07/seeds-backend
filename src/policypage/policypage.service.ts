import { Injectable } from '@nestjs/common';
import type { AcceptConsentDto } from './dto/accept-consent.dto.js';
import { PolicyPageRepository } from './policypage.repository.js';
import type { ConsentRecord } from './policypage.types.js';

@Injectable()
export class PolicyPageService {
  constructor(private readonly consents: PolicyPageRepository) {}

  /** การยอมรับล่าสุด หรือ null ถ้ายังไม่เคยยอมรับ */
  async getLatest(userId: number): Promise<ConsentRecord | null> {
    return (await this.consents.findLatest(userId)) ?? null;
  }

  async accept(userId: number, dto: AcceptConsentDto): Promise<ConsentRecord> {
    return this.consents.create({
      userId,
      policyVersion: dto.policyVersion,
      acceptedPrivacyPolicy: dto.acceptedPrivacyPolicy,
      acceptedTermsOfService: dto.acceptedTermsOfService,
      acceptedMarketingUpdates: dto.acceptedMarketingUpdates,
      locale: dto.locale,
      // ใช้เวลาของ server เสมอ ไม่ใช้ dto.acceptedAt ที่มาจากเครื่องผู้ใช้
      acceptedAt: new Date().toISOString(),
    });
  }
}
