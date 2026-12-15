import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  // ตรวจ body ทุก request ตาม decorator ใน DTO
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // ตัด field ที่ไม่ได้ประกาศใน DTO ทิ้ง
      forbidNonWhitelisted: true, // ถ้ามี field แปลกปลอม ตอบ 400
    }),
  );

  // หน้าเอกสาร API ที่ลองยิง request ได้: http://localhost:3000/docs
  const config = new DocumentBuilder()
    .setTitle('Seeds API')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, () =>
    SwaggerModule.createDocument(app, config),
  );

  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
