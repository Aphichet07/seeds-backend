import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '@nestjs/authentication';
import { EmailLoginDto } from './dto/email-login.dto.js';
import { EmailDto } from './dto/email.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { VerifyEmailDto } from './dto/verify-email.dto.js';
import { EmailAuthService } from './email-auth.service.js';

// สมัคร / login ด้วยอีเมลและรหัสผ่าน
@ApiTags('auth')
@Controller('auth')
export class EmailAuthController {
    constructor(private readonly emailAuth: EmailAuthService) { }

    // POST auth/register
    @Public()
    @Post('register')
    register(@Body() dto: RegisterDto) {
        return this.emailAuth.register(dto);
    }

    // POST auth/login
    @Public()
    @Post('login')
    @HttpCode(HttpStatus.OK)
    login(@Body() dto: EmailLoginDto) {
        return this.emailAuth.login(dto);
    }

    // POST auth/verify-email
    @Public()
    @Post('verify-email')
    @HttpCode(HttpStatus.OK)
    verifyEmail(@Body() dto: VerifyEmailDto) {
        return this.emailAuth.verifyEmail(dto.token);
    }

    // POST auth/resend-verification
    @Public()
    @Post('resend-verification')
    @HttpCode(HttpStatus.ACCEPTED)
    resendVerification(@Body() dto: EmailDto) {
        return this.emailAuth.resendVerification(dto.email);
    }
}
