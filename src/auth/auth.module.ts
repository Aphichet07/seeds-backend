import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { EntraTokenVerifier } from './entra-token.verifier.js';
import { GoogleTokenVerifier } from './google-token.verifier.js';
import { JwtAuth } from './jwt-auth.provider.js';

@Module({
  imports: [UsersModule],
  controllers: [AuthController],
  providers: [AuthService, GoogleTokenVerifier, EntraTokenVerifier, JwtAuth],
})
export class AuthModule {}
