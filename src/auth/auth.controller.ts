import { Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '@nestjs/authentication';
import type { User } from '../users/users.repository.js';

@ApiTags('auth')
@ApiBearerAuth()
@Controller('auth')
export class AuthController {
    // GET auth/me
    @Get('me')
    me(@CurrentUser() user: User) {
        return {
            id: user.publicId,
            email: user.email,
            displayName: user.displayName,
            avatarUrl: user.avatarUrl,
            role: user.role,
        };
    }

    // POST auth/logout
    @Post('logout')
    @HttpCode(HttpStatus.NO_CONTENT)
    logout(): void {
        // JWT ไม่มี state ฝั่ง server client ต้องลบ token ที่เก็บไว้เอง
    }
}
