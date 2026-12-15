import { Body, Controller, Get, HttpCode, HttpStatus, Post, } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, Public } from '@nestjs/authentication';
import type { User } from '../users/users.repository.js';
import { AuthService } from './auth.service.js';
import { IdTokenLoginDto } from './dto/id-token-login.dto.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) { }

    @Public()
    @Post('google')
    @HttpCode(HttpStatus.OK)
    loginWithGoogle(@Body() dto: IdTokenLoginDto) {
        return this.authService.loginWithGoogle(dto.idToken);
    }

    @Public()
    @Post('university-sso')
    @HttpCode(HttpStatus.OK)
    loginWithUniversitySso(@Body() dto: IdTokenLoginDto) {
        return this.authService.loginWithUniversitySso(dto.idToken);
    }

    @ApiBearerAuth()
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

    @ApiBearerAuth()
    @Post('logout')
    @HttpCode(HttpStatus.NO_CONTENT)
    logout(): void {}
}
