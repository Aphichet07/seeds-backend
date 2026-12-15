import { Injectable } from '@nestjs/common';
import { AuthenticationRegistry, EmailVerificationHandler, type EmailVerificationLink } from '@nestjs/authentication';
import { MailService } from '../../mail/mail.service.js';
import { UsersRepository, type User } from '../../users/users.repository.js';

/**
 * ส่วนที่ library ให้แอปเขียนเองสำหรับการยืนยันอีเมล:
 * ส่งลิงก์ (ผ่าน Resend) และบันทึกว่าอีเมลยืนยันแล้ว (ตาราง users)
 */
@Injectable()
export class VerificationEmailHandler extends EmailVerificationHandler {
  constructor(private readonly mail: MailService, private readonly users: UsersRepository, registry: AuthenticationRegistry) {
    super();
    registry.registerHandler('emailVerification', this);
  }

  async send({ email, url, expiresAt }: EmailVerificationLink): Promise<void> {
    const hours = Math.round((expiresAt.getTime() - Date.now()) / 3_600_000);
    await this.mail.send({
      to: email,
      subject: 'ยืนยันอีเมลของคุณ - Seeds',
      text: `กดลิงก์นี้เพื่อยืนยันอีเมล (ใช้ได้ ${hours} ชั่วโมง):\n${url}\n\nถ้าคุณไม่ได้สมัคร ไม่ต้องทำอะไร`,
      html: `
        <p>กดปุ่มด้านล่างเพื่อยืนยันอีเมลของคุณ ลิงก์ใช้ได้ ${hours} ชั่วโมง</p>
        <p><a href="${escapeHtml(url)}">ยืนยันอีเมล</a></p>
        <p>ถ้าคุณไม่ได้สมัคร ไม่ต้องทำอะไร</p>`,
    });
  }

  markVerified(userId: string, email: string): Promise<boolean> {
    return this.users.markEmailVerified(userId, email);
  }

  isVerified(user: unknown): boolean {
    return (user as User).emailVerifiedAt !== null;
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}
