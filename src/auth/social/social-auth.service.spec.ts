import { ConflictException, ForbiddenException, UnauthorizedException, } from '@nestjs/common';
import { TokenService } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import { UsersRepository } from '../../users/users.repository.js';
import { SocialAuthService } from './social-auth.service.js';
import { EntraTokenVerifier } from './entra-token.verifier.js';
import { GoogleTokenVerifier } from './google-token.verifier.js';

const TENANT = '11111111-2222-3333-4444-555555555555';
const ISSUER = `https://login.microsoftonline.com/${TENANT}/v2.0`;

// A token-shaped string whose payload carries the given issuer (not signed:
// signature checks are the verifier's job, mocked here).
function tokenWithIssuer(iss: string) {
  const payload = Buffer.from(JSON.stringify({ iss })).toString('base64url');
  return `header.${payload}.signature`;
}

describe('SocialAuthService', () => {
  let service: SocialAuthService;
  const tokens = { issue: vi.fn() };
  const google = { verify: vi.fn() };
  const entra = { verify: vi.fn() };
  const users = {
    findByGoogleSubject: vi.fn(),
    createWithGoogle: vi.fn(),
    recordGoogleLogin: vi.fn(),
    emailExists: vi.fn(),
    releaseUnverifiedEmail: vi.fn(),
    findActiveOidcConfig: vi.fn(),
    findBySsoSubject: vi.fn(),
    createWithSso: vi.fn(),
    recordSsoLogin: vi.fn(),
  };

  const activeUser = { id: 7, publicId: 'pub-7', status: 'active' };
  const ssoConfig = {
    id: 3,
    universityId: 1,
    issuer: ISSUER,
    emailDomain: 'Example.ac.th',
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    tokens.issue.mockResolvedValue({ accessToken: 'jwt', expiresIn: 3600 });

    const module = await Test.createTestingModule({
      providers: [
        SocialAuthService,
        { provide: TokenService, useValue: tokens },
        { provide: GoogleTokenVerifier, useValue: google },
        { provide: EntraTokenVerifier, useValue: entra },
        { provide: UsersRepository, useValue: users },
      ],
    }).compile();
    service = module.get(SocialAuthService);
  });

  describe('loginWithGoogle', () => {
    const profile = {
      subject: 'g-1',
      email: 'a@gmail.com',
      name: 'A',
      picture: null,
    };

    it('signs in an existing user without creating a new one', async () => {
      google.verify.mockResolvedValue(profile);
      users.findByGoogleSubject.mockResolvedValue(activeUser);

      await expect(service.loginWithGoogle('t')).resolves.toEqual({
        accessToken: 'jwt',
        expiresIn: 3600,
      });
      expect(users.createWithGoogle).not.toHaveBeenCalled();
      expect(users.recordGoogleLogin).toHaveBeenCalledWith(7, 'g-1');
      expect(tokens.issue).toHaveBeenCalledWith('pub-7', { method: 'google' });
    });

    it('creates a user on first sign-in', async () => {
      google.verify.mockResolvedValue(profile);
      users.findByGoogleSubject.mockResolvedValue(undefined);
      users.emailExists.mockResolvedValue(false);
      users.createWithGoogle.mockResolvedValue(activeUser);

      await service.loginWithGoogle('t');
      expect(users.createWithGoogle).toHaveBeenCalledWith({
        subject: 'g-1',
        email: 'a@gmail.com',
        displayName: 'A',
        avatarUrl: null,
      });
    });

    it('frees the email from an unverified password sign-up first', async () => {
      google.verify.mockResolvedValue(profile);
      users.findByGoogleSubject.mockResolvedValue(undefined);
      users.emailExists.mockResolvedValue(false);
      users.createWithGoogle.mockResolvedValue(activeUser);

      await service.loginWithGoogle('t');
      expect(users.releaseUnverifiedEmail).toHaveBeenCalledWith('a@gmail.com');
      expect(
        users.releaseUnverifiedEmail.mock.invocationCallOrder[0],
      ).toBeLessThan(users.emailExists.mock.invocationCallOrder[0]);
    });

    it('refuses an email that another sign-in method already uses', async () => {
      google.verify.mockResolvedValue(profile);
      users.findByGoogleSubject.mockResolvedValue(undefined);
      users.emailExists.mockResolvedValue(true);

      await expect(service.loginWithGoogle('t')).rejects.toThrow(
        ConflictException,
      );
      expect(users.createWithGoogle).not.toHaveBeenCalled();
    });

    it('refuses a suspended user', async () => {
      google.verify.mockResolvedValue(profile);
      users.findByGoogleSubject.mockResolvedValue({
        ...activeUser,
        status: 'suspended',
      });

      await expect(service.loginWithGoogle('t')).rejects.toThrow(
        ForbiddenException,
      );
      expect(tokens.issue).not.toHaveBeenCalled();
    });
  });

  describe('loginWithUniversitySso', () => {
    const profile = {
      subject: 'oid-1',
      email: 'student@example.ac.th',
      name: 'S',
    };

    it('refuses a token without a readable issuer', async () => {
      await expect(service.loginWithUniversitySso('garbage')).rejects.toThrow(
        UnauthorizedException,
      );
      expect(entra.verify).not.toHaveBeenCalled();
    });

    it('refuses an issuer that is not a configured university', async () => {
      users.findActiveOidcConfig.mockResolvedValue(undefined);

      await expect(
        service.loginWithUniversitySso(tokenWithIssuer('https://evil.example')),
      ).rejects.toThrow(UnauthorizedException);
      expect(entra.verify).not.toHaveBeenCalled();
    });

    it('verifies against the configured issuer and creates a student', async () => {
      users.findActiveOidcConfig.mockResolvedValue(ssoConfig);
      entra.verify.mockResolvedValue(profile);
      users.findBySsoSubject.mockResolvedValue(undefined);
      users.emailExists.mockResolvedValue(false);
      users.createWithSso.mockResolvedValue(activeUser);

      await service.loginWithUniversitySso(tokenWithIssuer(ISSUER));

      expect(entra.verify).toHaveBeenCalledWith(expect.any(String), ISSUER);
      expect(users.createWithSso).toHaveBeenCalledWith({
        config: ssoConfig,
        subject: 'oid-1',
        email: 'student@example.ac.th',
        displayName: 'S',
      });
      expect(users.recordSsoLogin).toHaveBeenCalledWith(7, 3, 'oid-1');
      expect(tokens.issue).toHaveBeenCalledWith('pub-7', {
        method: 'university_sso',
      });
    });

    it('refuses an email outside the university domain', async () => {
      users.findActiveOidcConfig.mockResolvedValue(ssoConfig);
      entra.verify.mockResolvedValue({
        ...profile,
        email: 'guest@gmail.com',
      });

      await expect(
        service.loginWithUniversitySso(tokenWithIssuer(ISSUER)),
      ).rejects.toThrow(ForbiddenException);
      expect(users.createWithSso).not.toHaveBeenCalled();
    });

    it('does not accept a look-alike domain', async () => {
      users.findActiveOidcConfig.mockResolvedValue(ssoConfig);
      entra.verify.mockResolvedValue({
        ...profile,
        email: 'x@notexample.ac.th',
      });

      await expect(
        service.loginWithUniversitySso(tokenWithIssuer(ISSUER)),
      ).rejects.toThrow(ForbiddenException);
    });

    it('signs in an existing student without creating a new one', async () => {
      users.findActiveOidcConfig.mockResolvedValue(ssoConfig);
      entra.verify.mockResolvedValue(profile);
      users.findBySsoSubject.mockResolvedValue(activeUser);

      await service.loginWithUniversitySso(tokenWithIssuer(ISSUER));
      expect(users.findBySsoSubject).toHaveBeenCalledWith(3, 'oid-1');
      expect(users.createWithSso).not.toHaveBeenCalled();
    });
  });
});
