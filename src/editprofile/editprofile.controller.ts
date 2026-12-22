import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '@nestjs/authentication';
import type { User } from '../users/users.repository.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { EditProfileService } from './editprofile.service.js';

// โปรไฟล์ของคนที่ login อยู่ (ต้องมี Bearer token)
// หน้า frontend: /profile และ /profile/edit
@ApiTags('profile')
@ApiBearerAuth()
@Controller('users/me')
export class EditProfileController {
  constructor(private readonly profiles: EditProfileService) {}

  // GET users/me/profile
  @Get('profile')
  getProfile(@CurrentUser() user: User) {
    return this.profiles.getProfile(user.id);
  }

  // PATCH users/me/profile
  @Patch('profile')
  updateProfile(@CurrentUser() user: User, @Body() dto: UpdateProfileDto) {
    return this.profiles.updateProfile(user.id, dto);
  }
}
