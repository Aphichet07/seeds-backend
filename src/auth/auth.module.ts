import { Module } from '@nestjs/common';
import { MailModule } from '../mail/mail.module.js';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { JwtAuth } from './jwt-auth.provider.js';
import { EmailAuthController } from './email/email-auth.controller.js';
import { EmailAuthService } from './email/email-auth.service.js';
import { DrizzleEmailTokenStore } from './email/email-token.store.js';
import { VerificationEmailHandler } from './email/verification-email.handler.js';
import { EntraTokenVerifier } from './social/entra-token.verifier.js';
import { GoogleTokenVerifier } from './social/google-token.verifier.js';
import { SocialAuthController } from './social/social-auth.controller.js';
import { SocialAuthService } from './social/social-auth.service.js';

@Module({
  imports: [UsersModule, MailModule],
  controllers: [AuthController, SocialAuthController, EmailAuthController],
  providers: [
    // ตรวจ accessToken ของเราในทุก request
    JwtAuth,
    // Google + SSO มหาวิทยาลัย
    SocialAuthService,
    GoogleTokenVerifier,
    EntraTokenVerifier,
    // อีเมล + รหัสผ่าน
    EmailAuthService,
    DrizzleEmailTokenStore,
    VerificationEmailHandler,
  ],
})
export class AuthModule {}
