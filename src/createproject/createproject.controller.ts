import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Authenticate, CurrentUser, Public } from '@nestjs/authentication';
import type { User } from '../users/users.repository.js';
import { CreateProjectDto } from './dto/create-project.dto.js';
import { CreateProjectService } from './createproject.service.js';

@ApiTags('projects')
@ApiBearerAuth()
@Controller('projects')
export class CreateProjectController {
  constructor(private readonly projects: CreateProjectService) {}

  // POST projects: นักศึกษาที่ยืนยันแล้วเท่านั้น (ต้องมี token)
  @Post()
  create(@CurrentUser() user: User, @Body() dto: CreateProjectDto) {
    return this.projects.create(user.id, dto);
  }

  // GET projects: รายการผลงานที่ published สำหรับหน้า Explore ไม่ต้อง login
  @Get()
  @Public()
  findAll() {
    return this.projects.listPublished();
  }

  // GET projects/:slug: ไม่ต้อง login ก็ดูผลงานที่ published ได้
  // ถ้าส่ง token ของคนสร้างมา จะเห็นผลงานที่ยังเป็น draft ด้วย
  @Get(':slug')
  @Authenticate({ optional: true })
  findOne(@Param('slug') slug: string, @CurrentUser() user: User | null) {
    return this.projects.getBySlug(slug, user?.id ?? null);
  }
}
