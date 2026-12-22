import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Equals,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export const CONSENT_LOCALES = ['EN', 'TH'] as const;
export type ConsentLocale = (typeof CONSENT_LOCALES)[number];

// ตรงกับ AcceptPdpaConsentRequestDto ใน seed-frontend (src/types/user/consent.ts)
export class AcceptConsentDto {
  @ApiProperty({ example: '1.0.0', description: 'เวอร์ชันนโยบายที่ผู้ใช้อ่าน' })
  @IsString()
  @MaxLength(20)
  @Matches(/^\d+\.\d+\.\d+$/, {
    message: 'policyVersion must look like 1.0.0',
  })
  policyVersion: string;

  // PS-15: สองช่องนี้บังคับ ต้องเป็น true เท่านั้น
  @ApiProperty({ example: true, description: 'ต้องเป็น true' })
  @Equals(true, { message: 'acceptedPrivacyPolicy must be accepted' })
  acceptedPrivacyPolicy: boolean;

  @ApiProperty({ example: true, description: 'ต้องเป็น true' })
  @Equals(true, { message: 'acceptedTermsOfService must be accepted' })
  acceptedTermsOfService: boolean;

  // ไม่บังคับตาม พ.ร.บ. PDPA: ส่ง false ได้
  @ApiProperty({ example: false })
  @IsBoolean()
  acceptedMarketingUpdates: boolean;

  @ApiProperty({ enum: CONSENT_LOCALES, example: 'TH' })
  @IsIn(CONSENT_LOCALES)
  locale: ConsentLocale;

  // frontend ส่งเวลาจากเครื่องผู้ใช้มาด้วย: รับไว้ไม่ให้ตอบ 400 แต่ไม่ใช้
  // เวลาที่บันทึกจริงคือเวลาของ server (ผู้ใช้แก้นาฬิกาเครื่องตัวเองได้)
  @ApiPropertyOptional({ description: 'ไม่ใช้: server บันทึกเวลาเอง' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  acceptedAt?: string;
}
