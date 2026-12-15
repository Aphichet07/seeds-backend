import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtError, JwtVerifier } from '@nestjs/authentication';

export interface GoogleProfile {
  subject: string;
  email: string;
  name: string;
  picture: string | null;
}

@Injectable()
export class GoogleTokenVerifier {
  private readonly verifier: JwtVerifier;

  constructor(config: ConfigService) {
    this.verifier = new JwtVerifier({
      jwks: `https://www.googleapis.com/oauth2/v3/certs`,
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      audience: config.getOrThrow<string>('GOOGLE_CLIENT_ID'),
      clockTolerance: '30s',
    });
  }

  async verify(idToken: string): Promise<GoogleProfile> {
    let claims;
    try {
      claims = await this.verifier.verify(idToken);
    } catch (error) {
      if (error instanceof JwtError) {
        throw new UnauthorizedException('Invalid Google ID token');
      }
      throw error;
    }

    if (
      !claims.sub ||
      typeof claims.email !== 'string' ||
      claims.email_verified !== true
    ) {
      throw new UnauthorizedException('Google account email is not verified');
    }

    const name =
      typeof claims.name === 'string' && claims.name.trim()
        ? claims.name.trim()
        : claims.email.split('@')[0];
    return {
      subject: claims.sub,
      email: claims.email,
      name: name.slice(0, 100), // ในตาราง users กำหนดให้ display_name ยาว 1–100 ตัวอักษร
      picture: typeof claims.picture === 'string' ? claims.picture : null,
    };
  }
}
