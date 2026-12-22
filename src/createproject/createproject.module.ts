import { Module } from '@nestjs/common';
import { CreateProjectController } from './createproject.controller.js';
import { CreateProjectRepository } from './createproject.repository.js';
import { CreateProjectService } from './createproject.service.js';

@Module({
  controllers: [CreateProjectController],
  providers: [CreateProjectService, CreateProjectRepository],
})
export class CreateProjectModule {}
