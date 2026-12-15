import { Controller, Get } from '@nestjs/common';
import { Public } from '@nestjs/authentication';

@Controller()
export class AppController {
  @Public()
  @Get()
  getHello(): string {
    return 'Hello Jaaa!';
  }
}
