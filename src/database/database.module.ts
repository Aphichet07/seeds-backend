import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/postgres-js';
import * as schema from './schema/index.js';

@Module({
  imports: [
    DrizzleModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        drizzle,
        connection: {
          url: config.getOrThrow<string>('DATABASE_URL'),
          prepare: false,
        },
        schema,
        casing: 'snake_case' as const,
      }),
    }),
  ],
})
export class DatabaseModule {}
