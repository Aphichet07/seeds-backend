import { ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { TokenService } from '@nestjs/authentication';
import { UsersRepository, type User } from '../../users/users.repository.js';
import { EntraTokenVerifier } from './entra-token.verifier.js';
import { GoogleTokenVerifier } from './google-token.verifier.js';

@Injectable()
export class SocialAuthService {
  constructor(
    private readonly tokens: TokenService,
    private readonly google: GoogleTokenVerifier,
    private readonly entra: EntraTokenVerifier,
    private readonly users: UsersRepository,
  ) { }

  async loginWithGoogle(idToken: string) {
    const profile = await this.google.verify(idToken);

    let user = await this.users.findByGoogleSubject(profile.subject);
    if (!user) {
      await this.assertEmailFree(profile.email);
      user = await this.users.createWithGoogle({
        subject: profile.subject,
        email: profile.email,
        displayName: profile.name,
        avatarUrl: profile.picture,
      });
    }

    this.assertActive(user);
    await this.users.recordGoogleLogin(user.id, profile.subject);

    return this.tokens.issue(user.publicId, { method: 'google' });
  }

  async loginWithUniversitySso(idToken: string) {
    // ดูว่า token อ้างว่ามาจากไหน
    const issuer = EntraTokenVerifier.readIssuer(idToken);
    if (!issuer) throw new UnauthorizedException('Invalid token');

    // เช็คว่าเป็นมหาวิทยาลัยที่เราเปิดให้ใช้ไหม
    const config = await this.users.findActiveOidcConfig(issuer);
    if (!config) {
      throw new UnauthorizedException('This university is not supported');
    }

    // ตรวจลายเซ็นกับ key ของ tenant ตั้งแต่บรรทัดนี้ถึงเชื่อข้อมูลใน token ได้
    const profile = await this.entra.verify(idToken, config.issuer);

    // email ต้องเป็นโดเมนของมหาวิทยาลัย
    const domain = '@' + config.emailDomain.toLowerCase();
    if (!profile.email.toLowerCase().endsWith(domain)) {
      throw new ForbiddenException('Email does not belong to this university');
    }

    // หาหรือสร้าง user
    let user = await this.users.findBySsoSubject(config.id, profile.subject);
    if (!user) {
      await this.assertEmailFree(profile.email);
      user = await this.users.createWithSso({
        config,
        subject: profile.subject,
        email: profile.email,
        displayName: profile.name,
      });
    }

    this.assertActive(user);
    await this.users.recordSsoLogin(user.id, config.id, profile.subject);

    return this.tokens.issue(user.publicId, { method: 'university_sso' });
  }

  // email นี้มีบัญชีที่ล็อกอินด้วยวิธีอื่นอยู่แล้ว
  // จะไม่รวมบัญชีให้อัตโนมัติแต่จะให้ user ไปกดรวมบัญชีเอง
  private async assertEmailFree(email: string): Promise<void> {
    // provider ยืนยันแล้วว่าเป็นเจ้าของอีเมลนี้: บัญชีรหัสผ่านที่ยังไม่ยืนยันอีเมล ปล่อยทิ้งได้
    await this.users.releaseUnverifiedEmail(email);
    if (await this.users.emailExists(email)) {
      throw new ConflictException('This email is already registered with another sign-in method');
    }
  }

  private assertActive(user: User): void {
    if (user.status !== 'active') {
      throw new ForbiddenException('Account is suspended');
    }
  }
}
