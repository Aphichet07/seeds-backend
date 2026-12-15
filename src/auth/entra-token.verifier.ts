import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtError, JwtVerifier } from '@nestjs/authentication';

export interface EntraProfile {
  subject: string;
  email: string;
  name: string;
}

// issuer ของ Entra v2.0: https://login.microsoftonline.com/<tenant-id>/v2.0
const ENTRA_ISSUER =
  /^https:\/\/login\.microsoftonline\.com\/([0-9a-f-]{36})\/v2\.0$/i;

@Injectable()
export class EntraTokenVerifier {
  private readonly clientId: string;
  private readonly verifiers = new Map<string, JwtVerifier>();

  constructor(config: ConfigService) {
    this.clientId = config.getOrThrow<string>('ENTRA_CLIENT_ID');
  }

  static readIssuer(token: string): string | null {
    const payload = token.split('.')[1];
    if (!payload) return null;
    try {
      const claims: unknown = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'),);
      return typeof claims === 'object' &&
        claims !== null &&
        'iss' in claims &&
        typeof claims.iss === 'string'
        ? claims.iss
        : null;
    } catch {
      return null;
    }
  }

  async verify(idToken: string, issuer: string): Promise<EntraProfile> {
    let claims;
    try {
      claims = await this.verifierFor(issuer).verify(idToken);
    } catch (error) {
      // token ผิด, หมดอายุ หรือปลอม = 401
      // error อื่น (เช่นต่อ Microsoft ไม่ได้) ปล่อยผ่านไปเป็น 500
      if (error instanceof JwtError) {
        throw new UnauthorizedException('Invalid Microsoft token');
      }
      throw error;
    }

    if (typeof claims.oid !== 'string' || !claims.oid) {
      throw new UnauthorizedException('Token has no oid');
    }

    // email เป็น optional claim ถ้าไม่มี ใช้ preferred_username ซึ่งมักเป็น email ของมหาวิทยาลัย
    const email =
      typeof claims.email === 'string'
        ? claims.email
        : typeof claims.preferred_username === 'string'
          ? claims.preferred_username
          : null;
    if (!email || !email.includes('@')) {
      throw new UnauthorizedException('Token has no email');
    }

    const name =
      typeof claims.name === 'string' && claims.name.trim()
        ? claims.name.trim()
        : email.split('@')[0];

    return {
      subject: claims.oid,
      email,
      name: name.slice(0, 100), // ตาราง users กำหนดให้ display_name ยาว 1–100 ตัวอักษร
    };
  }

  private verifierFor(issuer: string): JwtVerifier {
    const tenant = ENTRA_ISSUER.exec(issuer)?.[1];
    if (!tenant) {
      throw new UnauthorizedException('Not a Microsoft Entra issuer');
    }

    let verifier = this.verifiers.get(issuer);
    if (!verifier) {
      verifier = new JwtVerifier({
        jwks: `https://login.microsoftonline.com/${tenant}/discovery/v2.0/keys`,
        issuer, // ต้องตรงกับ tenant ที่อยู่ในตาราง university_sso_configs
        audience: this.clientId, 
        clockTolerance: '30s',
      });
      this.verifiers.set(issuer, verifier);
    }
    return verifier;
  }
}
