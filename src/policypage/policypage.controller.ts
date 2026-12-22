import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '@nestjs/authentication';
import type { User } from '../users/users.repository.js';
import { AcceptConsentDto } from './dto/accept-consent.dto.js';
import { PolicyPageService } from './policypage.service.js';

// การยอมรับนโยบาย PDPA (Jira PS-15) หน้า frontend: /consent
@ApiTags('consent')
@ApiBearerAuth()
@Controller('users/me')
export class PolicyPageController {
  constructor(private readonly consents: PolicyPageService) {}

  // GET users/me/consent
  // ยังไม่เคยยอมรับ: ตอบ 200 body ว่าง (Nest ส่ง null เป็น body ว่าง)
  // consentService ของ frontend parse ไม่ได้แล้วเข้า catch ซึ่งคืน null ผลจึงถูกต้อง
  @Get('consent')
  getLatest(@CurrentUser() user: User) {
    return this.consents.getLatest(user.id);
  }

  // POST users/me/consent
  @Post('consent')
  accept(@CurrentUser() user: User, @Body() dto: AcceptConsentDto) {
    return this.consents.accept(user.id, dto);
  }
}
