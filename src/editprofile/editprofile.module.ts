import { Module } from '@nestjs/common';
import { EditProfileController } from './editprofile.controller.js';
import { EditProfileRepository } from './editprofile.repository.js';
import { EditProfileService } from './editprofile.service.js';

@Module({
  controllers: [EditProfileController],
  providers: [EditProfileService, EditProfileRepository],
})
export class EditProfileModule {}
