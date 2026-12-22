import type { ConsentLocale } from './dto/accept-consent.dto.js';

// รูปแบบ response ตรงกับ PdpaConsentRecordDto ใน seed-frontend (src/types/user/consent.ts)
export interface ConsentRecord {
  policyVersion: string;
  acceptedPrivacyPolicy: boolean;
  acceptedTermsOfService: boolean;
  acceptedMarketingUpdates: boolean;
  /** ISO-8601 เวลาของ server ตอนบันทึก */
  acceptedAt: string;
  locale: ConsentLocale;
}

/** หนึ่งครั้งที่ผู้ใช้กดยอมรับ: เพิ่มแถวใหม่ทุกครั้ง ไม่เขียนทับของเดิม */
export interface NewConsent extends ConsentRecord {
  userId: number;
}
