import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, isNotNull, isNull, lt } from 'drizzle-orm';
import type { Database } from '../database/database.types.js';
import {
  authIdentities,
  studentProfiles,
  universitySsoConfigs,
  users,
} from '../database/schema/index.js';

export type User = typeof users.$inferSelect;
export type SsoConfig = typeof universitySsoConfigs.$inferSelect;

@Injectable()
export class UsersRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findById(publicId: string): Promise<User | undefined> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(and(eq(users.publicId, publicId), isNull(users.deletedAt)));
    return user;
  }

  async emailExists(email: string): Promise<boolean> {
    const [row] = await this.db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.email, email), isNull(users.deletedAt)));
    return row !== undefined;
  }

  async findByEmail(email: string): Promise<User | undefined> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(and(eq(users.email, email), isNull(users.deletedAt)));
    return user;
  }

  /**
   * ปล่อยอีเมลที่ถูกจองด้วยการสมัครแบบรหัสผ่านแต่ยังไม่ยืนยัน (soft delete)
   * ใช้ตอน login ด้วย Google/SSO: provider ยืนยันแล้วว่าคนนี้เป็นเจ้าของอีเมลตัวจริง
   * กันไม่ให้ใครสมัครด้วยอีเมลคนอื่นทิ้งไว้แล้วล็อกเจ้าของจริงออก
   * `createdBefore`: ปล่อยเฉพาะบัญชีที่สมัครก่อนเวลานี้ (ตอนสมัครทับ: ลิงก์เดิมหมดอายุแล้ว)
   */
  async releaseUnverifiedEmail(
    email: string,
    createdBefore?: Date,
  ): Promise<void> {
    await this.db
      .update(users)
      .set({ deletedAt: new Date().toISOString() })
      .where(
        and(
          eq(users.email, email),
          isNull(users.deletedAt),
          isNull(users.emailVerifiedAt),
          isNotNull(users.passwordHash),
          createdBefore
            ? lt(users.createdAt, createdBefore.toISOString())
            : undefined,
        ),
      );
  }

  // ---------- Email + password ----------

  /** สร้าง user ที่สมัครด้วยรหัสผ่าน (ยังไม่ยืนยันอีเมล); คืน null ถ้าอีเมลถูกใช้ไปแล้ว */
  async createWithPassword(input: {
    email: string;
    displayName: string;
    passwordHash: string;
  }): Promise<User | null> {
    try {
      const [user] = await this.db
        .insert(users)
        .values({
          email: input.email,
          displayName: input.displayName,
          passwordHash: input.passwordHash,
          role: 'general',
        })
        .returning();
      return user;
    } catch (error) {
      // สมัครพร้อมกันสองครั้ง: uq_users_email_active กันไว้ที่ DB
      if (isUniqueViolation(error)) return null;
      throw error;
    }
  }

  /**
   * ยืนยันอีเมล เฉพาะถ้าอีเมลของ user ยังเป็นอันเดิมที่ส่งลิงก์ไป
   * คืน false ถ้า user ไม่มีแล้ว หรือเปลี่ยนอีเมลไปแล้ว
   */
  async markEmailVerified(publicId: string, email: string): Promise<boolean> {
    const rows = await this.db
      .update(users)
      .set({ emailVerifiedAt: new Date().toISOString() })
      .where(
        and(
          eq(users.publicId, publicId),
          eq(users.email, email),
          isNull(users.deletedAt),
        ),
      )
      .returning({ id: users.id });
    return rows.length > 0;
  }

  async updatePasswordHash(userId: number, passwordHash: string) {
    await this.db
      .update(users)
      .set({ passwordHash })
      .where(eq(users.id, userId));
  }

  async recordPasswordLogin(userId: number): Promise<void> {
    await this.db
      .update(users)
      .set({ lastLoginAt: new Date().toISOString() })
      .where(eq(users.id, userId));
  }

  // ---------- Google ----------

  async findByGoogleSubject(subject: string): Promise<User | undefined> {
    const [row] = await this.db
      .select({ user: users })
      .from(authIdentities)
      .innerJoin(users, eq(users.id, authIdentities.userId))
      .where(
        and(
          eq(authIdentities.provider, 'google'),
          eq(authIdentities.providerSubject, subject),
          isNull(users.deletedAt),
        ),
      );
    return row?.user;
  }

  // สร้าง user กับ identity พร้อมกันใน transaction เดียว
  // ถ้าอันใดอันหนึ่งพัง จะไม่มีอะไรถูกบันทึกเลย
  createWithGoogle(input: {
    subject: string;
    email: string;
    displayName: string;
    avatarUrl: string | null;
  }): Promise<User> {
    return this.db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({
          email: input.email,
          displayName: input.displayName,
          avatarUrl: input.avatarUrl,
          role: 'general',
          emailVerifiedAt: new Date().toISOString(), // Google ยืนยันอีเมลมาแล้ว
        })
        .returning();

      await tx.insert(authIdentities).values({
        userId: user.id,
        provider: 'google',
        providerSubject: input.subject,
        providerEmail: input.email,
      });
      return user;
    });
  }

  async recordGoogleLogin(userId: number, subject: string): Promise<void> {
    const now = new Date().toISOString();
    await this.db
      .update(users)
      .set({ lastLoginAt: now })
      .where(eq(users.id, userId));
    await this.db
      .update(authIdentities)
      .set({ lastUsedAt: now })
      .where(
        and(
          eq(authIdentities.provider, 'google'),
          eq(authIdentities.providerSubject, subject),
        ),
      );
  }

  // ---------- University SSO ----------

  /** SSO config ที่เปิดใช้งานอยู่ หาจาก issuer ของ token */
  async findActiveOidcConfig(issuer: string): Promise<SsoConfig | undefined> {
    const [config] = await this.db
      .select()
      .from(universitySsoConfigs)
      .where(
        and(
          eq(universitySsoConfigs.issuer, issuer),
          eq(universitySsoConfigs.protocol, 'oidc'),
          eq(universitySsoConfigs.isActive, true),
        ),
      );
    return config;
  }

  async findBySsoSubject(
    ssoConfigId: number,
    subject: string,
  ): Promise<User | undefined> {
    const [row] = await this.db
      .select({ user: users })
      .from(authIdentities)
      .innerJoin(users, eq(users.id, authIdentities.userId))
      .where(
        and(
          eq(authIdentities.provider, 'university_sso'),
          eq(authIdentities.ssoConfigId, ssoConfigId),
          eq(authIdentities.providerSubject, subject),
          isNull(users.deletedAt),
        ),
      );
    return row?.user;
  }

  /** สร้าง user นักศึกษา: users + auth_identities + student_profiles ใน transaction เดียว */
  createWithSso(input: {
    config: SsoConfig;
    subject: string;
    email: string;
    displayName: string;
  }): Promise<User> {
    return this.db.transaction(async (tx) => {
      const [user] = await tx
        .insert(users)
        .values({
          email: input.email,
          displayName: input.displayName,
          role: 'student',
          emailVerifiedAt: new Date().toISOString(), // มหาวิทยาลัยยืนยันอีเมลมาแล้ว
        })
        .returning();

      await tx.insert(authIdentities).values({
        userId: user.id,
        provider: 'university_sso',
        ssoConfigId: input.config.id, // provider นี้บังคับให้มีค่า (CHECK constraint)
        providerSubject: input.subject,
        providerEmail: input.email,
      });

      // ล็อกอินผ่าน SSO ของมหาวิทยาลัยได้ = ยืนยันแล้วว่าเป็นนักศึกษาจริง
      await tx.insert(studentProfiles).values({
        userId: user.id,
        universityId: input.config.universityId,
        verifiedAt: new Date().toISOString(),
      });

      return user;
    });
  }

  async recordSsoLogin(
    userId: number,
    ssoConfigId: number,
    subject: string,
  ): Promise<void> {
    const now = new Date().toISOString();
    await this.db
      .update(users)
      .set({ lastLoginAt: now })
      .where(eq(users.id, userId));
    await this.db
      .update(authIdentities)
      .set({ lastUsedAt: now })
      .where(
        and(
          eq(authIdentities.provider, 'university_sso'),
          eq(authIdentities.ssoConfigId, ssoConfigId),
          eq(authIdentities.providerSubject, subject),
        ),
      );
  }
}

/** Postgres 23505 (unique_violation); drizzle ห่อ error ของ driver ไว้ใน cause */
export function isUniqueViolation(error: unknown): boolean {
  for (let e: unknown = error; e instanceof Error; e = e.cause) {
    if ((e as { code?: unknown }).code === '23505') return true;
  }
  return false;
}
