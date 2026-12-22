import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, isNull } from 'drizzle-orm';
import type { Database } from '../database/database.types.js';
import {
  studentProfiles,
  universities,
  users,
} from '../database/schema/index.js';

export interface ProfileRow {
  publicId: string;
  role: string;
  email: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  faculty: string | null;
  major: string | null;
  graduationYear: number | null;
  verifiedAt: string | null;
  universityName: string | null;
}

@Injectable()
export class EditProfileRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  /** โปรไฟล์ของ user พร้อมข้อมูลนักศึกษา (ไม่มีถ้าเป็น user ทั่วไป) */
  async findProfile(userId: number): Promise<ProfileRow | undefined> {
    const [row] = await this.db
      .select({
        publicId: users.publicId,
        role: users.role,
        email: users.email,
        displayName: users.displayName,
        bio: users.bio,
        avatarUrl: users.avatarUrl,
        faculty: studentProfiles.faculty,
        major: studentProfiles.major,
        graduationYear: studentProfiles.graduationYear,
        verifiedAt: studentProfiles.verifiedAt,
        universityName: universities.nameEn,
      })
      .from(users)
      .leftJoin(studentProfiles, eq(studentProfiles.userId, users.id))
      .leftJoin(universities, eq(universities.id, studentProfiles.universityId))
      .where(and(eq(users.id, userId), isNull(users.deletedAt)));
    return row;
  }

  /** คืน false ถ้า user ถูกลบไปแล้ว */
  async updateProfile(
    userId: number,
    input: { displayName: string; bio: string | null },
  ): Promise<boolean> {
    const rows = await this.db
      .update(users)
      .set({
        displayName: input.displayName,
        bio: input.bio,
        updatedAt: new Date().toISOString(),
      })
      .where(and(eq(users.id, userId), isNull(users.deletedAt)))
      .returning({ id: users.id });
    return rows.length > 0;
  }
}
