import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
} from 'class-validator';

export const PROJECT_STAGES = [
  'idea',
  'prototype',
  'mvp',
  'early_traction',
  'growth',
] as const;
export type ProjectStage = (typeof PROJECT_STAGES)[number];

// ว่างได้ ถ้าไม่ว่างต้องขึ้นต้นด้วย http(s):// ตาม CHECK ของ project_links.url
const OPTIONAL_URL = /^$|^https?:\/\/\S+$/i;

// คำอธิบายเป็น HTML จาก rich text editor (PS-09): จำกัดข้อความที่อ่านเห็น 2,000 ตัว
// ตรวจใน service หลังตัดแท็กออก ส่วน DTO กันแค่ HTML ทั้งก้อนไม่ให้ใหญ่เกินไป
export const DESCRIPTION_MAX_TEXT = 2000;
const DESCRIPTION_MAX_HTML = 20_000;

const NOT_SAVED_YET = 'ยังไม่บันทึกใน PR นี้';

// ตรงกับ CreateProjectRequestDto ใน seed-frontend (src/types/user/project-create.ts)
// frontend ส่งทุก field มาทุกครั้ง จึงต้องประกาศครบ ไม่งั้น ValidationPipe ตอบ 400
export class CreateProjectDto {
  @ApiProperty({ example: 'Smart Farm IoT', minLength: 1, maxLength: 150 })
  @IsString()
  @Length(1, 150)
  @Matches(/\S/, { message: 'title must not be blank' })
  title: string;

  @ApiProperty({ example: 'เซนเซอร์วัดความชื้นดินราคาถูก', maxLength: 200 })
  @IsString()
  @Length(1, 200)
  @Matches(/\S/, { message: 'tagline must not be blank' })
  tagline: string;

  @ApiProperty({ example: 'science-tech', description: 'categories.slug' })
  @IsString()
  @Length(1, 50)
  category: string;

  @ApiProperty({
    example: '<p>เซนเซอร์วัด<strong>ความชื้นดิน</strong></p>',
    description: `HTML จาก rich text editor ข้อความไม่เกิน ${DESCRIPTION_MAX_TEXT} ตัวอักษร (ไม่นับแท็ก)`,
  })
  @IsString()
  @MaxLength(DESCRIPTION_MAX_HTML)
  description: string;

  @ApiProperty({ enum: PROJECT_STAGES, example: 'prototype' })
  @IsIn(PROJECT_STAGES)
  stage: ProjectStage;

  @ApiProperty({ type: [String], maxItems: 12, example: ['IoT', 'Arduino'] })
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  tags: string[];

  @ApiProperty({ example: 'https://github.com/team/smart-farm' })
  @IsString()
  @MaxLength(2000)
  @Matches(OPTIONAL_URL, { message: 'githubUrl must be an http(s) URL' })
  githubUrl: string;

  @ApiProperty({ example: '' })
  @IsString()
  @MaxLength(2000)
  @Matches(OPTIONAL_URL, { message: 'figmaUrl must be an http(s) URL' })
  figmaUrl: string;

  @ApiProperty({ example: '' })
  @IsString()
  @MaxLength(2000)
  @Matches(OPTIONAL_URL, { message: 'videoUrl must be an http(s) URL' })
  videoUrl: string;

  // ---------- รับได้แต่ยังไม่บันทึก (รอทีมตัดสินใจ) ----------

  @ApiPropertyOptional({ description: `${NOT_SAVED_YET}: ไม่มีคอลัมน์` })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  academicYear?: string;

  @ApiPropertyOptional({ description: `${NOT_SAVED_YET}: ไม่มีคอลัมน์` })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  faculty?: string;

  @ApiPropertyOptional({ description: `${NOT_SAVED_YET}: ไม่มีคอลัมน์` })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  teamName?: string;

  @ApiPropertyOptional({
    description: `${NOT_SAVED_YET}: รออัปโหลดรูปผ่าน Storage`,
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(11) // แบนเนอร์ 1 + แกลเลอรี 10
  media?: unknown[];

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: NOT_SAVED_YET,
  })
  @IsOptional()
  @IsString()
  coverMediaId?: string | null;

  @ApiPropertyOptional({ description: `${NOT_SAVED_YET}: funding_rounds` })
  @IsOptional()
  @IsBoolean()
  isFundingEnabled?: boolean;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    description: `${NOT_SAVED_YET}: funding_rounds`,
  })
  @IsOptional()
  @IsNumber()
  fundingGoalThb?: number | null;

  @ApiPropertyOptional({ description: `${NOT_SAVED_YET}: funding_rounds` })
  @IsOptional()
  @IsString()
  fundingDeadline?: string;

  @ApiPropertyOptional({ description: `${NOT_SAVED_YET}: project_invitations` })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(4)
  teammates?: unknown[];

  @ApiPropertyOptional({ description: `${NOT_SAVED_YET}: project_milestones` })
  @IsOptional()
  @IsArray()
  sprints?: unknown[];
}
