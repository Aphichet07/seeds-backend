import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '@nestjs/authentication';
import { IdTokenLoginDto } from './dto/id-token-login.dto.js';
import { SocialAuthService } from './social-auth.service.js';

// login ด้วย ID token จาก provider ภายนอก (Google, Microsoft Entra)
@ApiTags('auth')
@Controller('auth')
export class SocialAuthController {
    constructor(private readonly socialAuth: SocialAuthService) { }

    @Public()
    @Post('google')
    @HttpCode(HttpStatus.OK)
    loginWithGoogle(@Body() dto: IdTokenLoginDto) {
        return this.socialAuth.loginWithGoogle(dto.idToken);
    }

    @Public()
    @Post('university-sso')
    @HttpCode(HttpStatus.OK)
    loginWithUniversitySso(@Body() dto: IdTokenLoginDto) {
        return this.socialAuth.loginWithUniversitySso(dto.idToken);
    }
}
