import { Injectable, NotFoundException } from '@nestjs/common';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';
import {
  EditProfileRepository,
  type ProfileRow,
} from './editprofile.repository.js';
import type { ProfileResponse } from './editprofile.types.js';

@Injectable()
export class EditProfileService {
  constructor(private readonly profiles: EditProfileRepository) {}

  async getProfile(userId: number): Promise<ProfileResponse> {
    const row = await this.profiles.findProfile(userId);
    if (!row) throw new NotFoundException('User not found');
    return toResponse(row);
  }

  async updateProfile(
    userId: number,
    dto: UpdateProfileDto,
  ): Promise<ProfileResponse> {
    // bannerColor, skills กับ contactLinks ยังไม่บันทึก: รอ migration เพิ่มคอลัมน์ (PR ถัดไป)
    const bio = dto.bio.trim();
    const updated = await this.profiles.updateProfile(userId, {
      displayName: dto.displayName.trim(),
      bio: bio === '' ? null : bio,
    });
    if (!updated) throw new NotFoundException('User not found');
    return this.getProfile(userId);
  }
}

function toResponse(row: ProfileRow): ProfileResponse {
  return {
    publicId: row.publicId,
    role: row.role,
    displayName: row.displayName,
    bio: row.bio ?? '',
    avatarUrl: row.avatarUrl ?? '',
    // ยังไม่มีคอลัมน์ใน DB: ส่งค่าว่างไปก่อนให้ frontend แสดงผลได้
    skills: [],
    contactLinks: {
      githubUrl: '',
      linkedinUrl: '',
      portfolioUrl: '',
      contactEmail: '',
      showContactPublicly: false,
    },
    sso: {
      studentId: '', // ยังไม่มีคอลัมน์ student_id ใน student_profiles
      universityEmail: row.role === 'student' ? row.email : '',
      faculty: row.faculty ?? '',
      major: row.major ?? '',
      graduationYear: row.graduationYear,
      university: row.universityName ?? '',
      verifiedAt: row.verifiedAt,
    },
    // ยังไม่ได้นับจากตาราง projects / funding
    stats: {
      totalFundingDisplay: '฿0',
      allProjectsCount: 0,
      totalLikesCount: 0,
      myProjectsCount: 0,
      savedCount: 0,
    },
  };
}
