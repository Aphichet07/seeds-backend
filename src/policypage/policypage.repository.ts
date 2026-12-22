import type { ConsentRecord, NewConsent } from './policypage.types.js';

/**
 * ที่เก็บการยอมรับนโยบาย (PS-15)
 *
 * TODO: ยังไม่มีตารางใน DB รอทีมตกลงโครงตาราง user_consents
 * พอมีตารางแล้ว ให้สร้าง class ที่ implements ตัวนี้ด้วย drizzle
 * แล้วค่อยสร้าง PolicyPageModule และลงทะเบียนใน app.module.ts
 * (ตอนนี้ยังไม่ลงทะเบียน เพราะ Nest จะหา implementation ไม่เจอและแอปจะ start ไม่ขึ้น)
 */
export abstract class PolicyPageRepository {
  /** การยอมรับครั้งล่าสุดของ user; undefined ถ้ายังไม่เคยยอมรับ */
  abstract findLatest(userId: number): Promise<ConsentRecord | undefined>;

  /** บันทึกการยอมรับครั้งใหม่ แล้วคืนแถวที่บันทึก */
  abstract create(input: NewConsent): Promise<ConsentRecord>;
}
