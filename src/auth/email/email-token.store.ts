import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { AuthenticationStorage, type EmailTokenPurpose, type EmailTokenRecord, type EmailTokenStore, } from '@nestjs/authentication';
import { and, desc, eq, gt, inArray, lte } from 'drizzle-orm';
import type { Database } from '../../database/database.types.js';
import { emailTokens } from '../../database/schema/index.js';

const MAX_TOKENS = 10_000;

type Row = typeof emailTokens.$inferSelect;

/**
 * ที่เก็บ token ของลิงก์ในอีเมล (ยืนยันอีเมล / รีเซ็ตรหัสผ่าน) บน Postgres
 * library เก็บแค่ SHA-256 ของ token มาให้ ตัว token จริงอยู่ในอีเมลเท่านั้น
 */
@Injectable()
export class DrizzleEmailTokenStore implements EmailTokenStore {
  constructor(@InjectDrizzle() private readonly db: Database, storage: AuthenticationStorage,) {
    storage.registerSource({ emailTokens: this });
  }

  async saveEmailToken(record: EmailTokenRecord): Promise<void> {
    await this.db.insert(emailTokens).values({
      id: record.id,
      purpose: record.purpose,
      userId: record.userId,
      email: record.email,
      fingerprint: record.fingerprint ?? null,
      createdAt: record.createdAt,
      expiresAt: record.expiresAt,
    });

    await this.db.delete(emailTokens).where(lte(emailTokens.expiresAt, record.createdAt));

    const overflow = this.db
      .select({ id: emailTokens.id })
      .from(emailTokens)
      .orderBy(desc(emailTokens.expiresAt))
      .offset(MAX_TOKENS);

    await this.db.delete(emailTokens).where(inArray(emailTokens.id, overflow));
  }

  /** ลบแล้วคืนค่าในคำสั่งเดียว */
  async consumeEmailToken(id: string, purpose: EmailTokenPurpose): Promise<EmailTokenRecord | undefined> {
    const [row] = await this.db
      .delete(emailTokens)
      .where(and(eq(emailTokens.id, id), eq(emailTokens.purpose, purpose)))
      .returning();
    return row ? toRecord(row) : undefined;
  }

  async deleteUserEmailTokens(userId: string, purpose: EmailTokenPurpose): Promise<void> {
    await this.db.delete(emailTokens).where(and(eq(emailTokens.userId, userId), eq(emailTokens.purpose, purpose)));
  }

  /** มี token ที่สร้างหลัง `since` อยู่ไหม ใช้กันการกดขอลิงก์ใหม่ถี่ ๆ */
  async hasTokenSince(userId: string, purpose: EmailTokenPurpose, since: Date): Promise<boolean> {
    const [row] = await this.db
      .select({ id: emailTokens.id })
      .from(emailTokens)
      .where(
        and(
          eq(emailTokens.userId, userId),
          eq(emailTokens.purpose, purpose),
          gt(emailTokens.createdAt, since),
        ),
      )
      .limit(1);
    return row !== undefined;
  }
}

function toRecord(row: Row): EmailTokenRecord {
  return {
    id: row.id,
    purpose: row.purpose as EmailTokenPurpose,
    userId: row.userId,
    email: row.email,
    ...(row.fingerprint ? { fingerprint: row.fingerprint } : {}),
    createdAt: row.createdAt,
    expiresAt: row.expiresAt,
  };
}
