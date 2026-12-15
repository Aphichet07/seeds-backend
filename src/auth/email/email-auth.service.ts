import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, UnauthorizedException, } from '@nestjs/common';
import { EmailVerificationService, PasswordHasher, TokenService, } from '@nestjs/authentication';
import { UsersRepository, type User } from '../../users/users.repository.js';
import { DrizzleEmailTokenStore } from './email-token.store.js';
import type { EmailLoginDto } from './dto/email-login.dto.js';
import type { RegisterDto } from './dto/register.dto.js';

const RESEND_COOLDOWN_MS = 60_000;
const VERIFICATION_TTL_MS = 24 * 3_600_000;

/** สมัคร / ล็อกอินด้วยอีเมลและรหัสผ่าน */
@Injectable()
export class EmailAuthService {
  private readonly logger = new Logger(EmailAuthService.name);

  constructor(
    private readonly tokens: TokenService,
    private readonly hasher: PasswordHasher,
    private readonly verification: EmailVerificationService,
    private readonly tokenStore: DrizzleEmailTokenStore,
    private readonly users: UsersRepository,
  ) { }

  async register(dto: RegisterDto) {
    const email = normalizeEmail(dto.email);

    // บัญชีที่สมัครทิ้งไว้แต่ไม่ยืนยันจนลิงก์หมดอายุ ให้คนอื่นสมัครทับได้
    await this.users.releaseUnverifiedEmail(email, new Date(Date.now() - VERIFICATION_TTL_MS),);

    if (await this.users.emailExists(email)) {
      throw new ConflictException('This email is already registered');
    }

    const user = await this.users.createWithPassword({ email, displayName: dto.displayName.trim(), passwordHash: await this.hasher.hash(dto.password), });

    if (!user) throw new ConflictException('This email is already registered');

    await this.sendVerification(user);
    return { message: 'Check your email to verify your account' };
  }

  async login(dto: EmailLoginDto) {
    const user = await this.users.findByEmail(normalizeEmail(dto.email));

    const valid = await this.hasher.verify(dto.password, user?.passwordHash);

    if (!user?.passwordHash || !valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // ตรวจหลังรหัสผ่านถูกแล้วเท่านั้น
    if (!user.emailVerifiedAt) {
      throw new ForbiddenException('Email is not verified');
    }
    if (user.status !== 'active') {
      throw new ForbiddenException('Account is suspended');
    }

    if (this.hasher.needsRehash(user.passwordHash)) {
      await this.users.updatePasswordHash(user.id, await this.hasher.hash(dto.password),);
    }

    await this.users.recordPasswordLogin(user.id);

    return this.tokens.issue(user.publicId, { method: 'password' });
  }

  async verifyEmail(token: string) {
    const result = await this.verification.verify(token);
    if (!result) {
      throw new BadRequestException('Invalid or expired verification link');
    }
    return { email: result.email };
  }

  /** ตอบเหมือนกันทุกกรณี เพื่อไม่ให้ใช้ endpoint นี้เช็คว่าอีเมลไหนมีบัญชี */
  async resendVerification(rawEmail: string) {
    const user = await this.users.findByEmail(normalizeEmail(rawEmail));
    if (user?.passwordHash && !user.emailVerifiedAt) {
      const sentRecently = await this.tokenStore.hasTokenSince(user.publicId, 'email-verification', new Date(Date.now() - RESEND_COOLDOWN_MS));
      if (!sentRecently) await this.sendVerification(user);
    }
    return { message: 'If this email has an unverified account, a new link has been sent', };
  }

  /** ส่งไม่สำเร็จก็ไม่ล้มการสมัคร user ขอลิงก์ใหม่ได้ที่ /auth/resend-verification */
  private async sendVerification(user: User): Promise<void> {
    try {
      await this.verification.send({ id: user.publicId, email: user.email });
    } catch (error) {
      this.logger.error(`Could not send verification email to user ${user.publicId}`, error instanceof Error ? error.stack : String(error));
    }
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
