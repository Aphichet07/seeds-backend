import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';

export class ContactLinksDto {
  @ApiProperty({ example: 'https://github.com/somchai' })
  @IsString()
  @MaxLength(300)
  githubUrl: string;

  @ApiProperty({ example: 'https://linkedin.com/in/somchai' })
  @IsString()
  @MaxLength(300)
  linkedinUrl: string;

  @ApiProperty({ example: 'https://somchai.dev' })
  @IsString()
  @MaxLength(300)
  portfolioUrl: string;

  @ApiProperty({ example: 'somchai@example.com' })
  @IsString()
  @MaxLength(254)
  contactEmail: string;

  @ApiProperty()
  @IsBoolean()
  showContactPublicly: boolean;
}

// ฟิลด์จาก SSO (รหัสนักศึกษา คณะ สาขา ปีที่จบ มหาวิทยาลัย) ไม่อยู่ใน DTO นี้
// ถ้าส่งมา ValidationPipe จะตอบ 400 เพราะตั้ง forbidNonWhitelisted ไว้
export class UpdateProfileDto {
  @ApiProperty({ example: 'Somchai', minLength: 1, maxLength: 100 })
  @IsString()
  @Length(1, 100)
  @Matches(/\S/, { message: 'displayName must not be blank' })
  displayName: string;

  @ApiProperty({ example: 'Applied Computer Science student', maxLength: 300 })
  @IsString()
  @MaxLength(300)
  bio: string;

  // frontend ส่งมาทุกครั้ง แต่ยังไม่มีคอลัมน์ใน DB: ตรวจรูปแบบแล้วยังไม่บันทึก
  // รับเฉพาะ #RRGGBB เพราะ frontend เอาค่านี้ไปใส่ใน CSS
  @ApiPropertyOptional({
    example: '#1D6CE2',
    description: 'ยังไม่บันทึก: รอ migration เพิ่มคอลัมน์ banner_color',
  })
  @IsOptional()
  @IsString()
  @Matches(/^#[0-9a-fA-F]{6}$/, {
    message: 'bannerColor must look like #1D6CE2',
  })
  bannerColor?: string;

  @ApiPropertyOptional({
    type: [String],
    maxItems: 12,
    description: 'ยังไม่บันทึก: รอ migration เพิ่มคอลัมน์ skills',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  skills?: string[];

  @ApiPropertyOptional({
    type: ContactLinksDto,
    description: 'ยังไม่บันทึก: รอ migration เพิ่มคอลัมน์ลิงก์ติดต่อ',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => ContactLinksDto)
  contactLinks?: ContactLinksDto;
}
