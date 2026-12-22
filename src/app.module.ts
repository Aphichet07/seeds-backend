import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { createObserveModule } from '@nestjs/observe';
import { UsersModule } from './users/users.module.js';
import { AuthModule } from './auth/auth.module.js';
import { validateEnv } from './config/env.validation.js';
import { DatabaseModule } from './database/database.module.js';
import { AppController } from './app.controller.js';
import { ConfigService } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import { CreateProjectModule } from './createproject/createproject.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        accessToken: {
          key: config.getOrThrow<string>('JWT_SECRET'),
          issuer: 'seeds-backend',
          audience: 'seeds-app',
          ttl: '1h',
        },
        refreshToken: false,
        // ลิงก์ในอีเมลชี้ไปหน้า frontend ที่ส่ง token กลับมาที่ POST /auth/verify-email
        emailVerification: {
          url: new URL(
            '/verify-email',
            config.getOrThrow<string>('APP_URL'),
          ).toString(),
          ttl: '24h',
        },
      }),
    }),
    DatabaseModule,
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'seeds-backend',
    }),
    UsersModule,
    AuthModule,
    CreateProjectModule,
  ],
  controllers: [AppController],
  providers: [],
})
export class AppModule {}
