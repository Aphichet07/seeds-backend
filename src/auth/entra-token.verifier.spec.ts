import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EntraTokenVerifier } from './entra-token.verifier.js';

const encode = (value: unknown) =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

describe('EntraTokenVerifier', () => {
  describe('readIssuer', () => {
    it('reads iss from the payload without verifying', () => {
      const token = `${encode({ alg: 'RS256' })}.${encode({ iss: 'https://x' })}.sig`;
      expect(EntraTokenVerifier.readIssuer(token)).toBe('https://x');
    });

    it.each([
      ['not a token', 'garbage'],
      ['a payload that is not JSON', 'a.@@@.c'],
      ['a payload without iss', `a.${encode({ sub: '1' })}.c`],
      ['a non-string iss', `a.${encode({ iss: 42 })}.c`],
    ])('returns null for %s', (_, token) => {
      expect(EntraTokenVerifier.readIssuer(token)).toBeNull();
    });
  });

  it('refuses an issuer that is not Microsoft Entra before fetching any keys', async () => {
    const verifier = new EntraTokenVerifier(
      new ConfigService({ ENTRA_CLIENT_ID: 'client' }),
    );
    await expect(
      verifier.verify('a.b.c', 'https://accounts.google.com'),
    ).rejects.toThrow(UnauthorizedException);
  });
});
