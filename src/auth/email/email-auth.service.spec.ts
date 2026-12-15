import { BadRequestException, ConflictException, ForbiddenException, UnauthorizedException, } from '@nestjs/common';
import { EmailVerificationService, PasswordHasher, TokenService, } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import { UsersRepository } from '../../users/users.repository.js';
import { EmailAuthService } from './email-auth.service.js';
import { DrizzleEmailTokenStore } from './email-token.store.js';

describe('EmailAuthService', () => {
  let service: EmailAuthService;
  const hasher = new PasswordHasher({ logN: 10 });
  const tokens = { issue: vi.fn() };
  const verification = { send: vi.fn(), verify: vi.fn() };
  const tokenStore = { hasTokenSince: vi.fn() };
  const users = {
    findByEmail: vi.fn(),
    emailExists: vi.fn(),
    releaseUnverifiedEmail: vi.fn(),
    createWithPassword: vi.fn(),
    updatePasswordHash: vi.fn(),
    recordPasswordLogin: vi.fn(),
  };

  let passwordHash: string;
  const verifiedUser = () => ({
    id: 7,
    publicId: 'pub-7',
    email: 'a@example.com',
    status: 'active',
    passwordHash,
    emailVerifiedAt: '2026-12-01T00:00:00Z',
  });

  beforeAll(async () => {
    passwordHash = await hasher.hash('correct horse');
  });

  beforeEach(async () => {
    vi.resetAllMocks();
    tokens.issue.mockResolvedValue({ accessToken: 'jwt', expiresIn: 3600 });
    verification.send.mockResolvedValue({ expiresAt: new Date() });

    const module = await Test.createTestingModule({
      providers: [
        EmailAuthService,
        { provide: PasswordHasher, useValue: hasher },
        { provide: TokenService, useValue: tokens },
        { provide: EmailVerificationService, useValue: verification },
        { provide: DrizzleEmailTokenStore, useValue: tokenStore },
        { provide: UsersRepository, useValue: users },
      ],
    }).compile();
    service = module.get(EmailAuthService);
  });

  describe('register', () => {
    const dto = {
      email: '  A@Example.com ',
      password: 'correct horse',
      displayName: '  A  ',
    };

    it('stores a hashed password and sends a verification link', async () => {
      users.emailExists.mockResolvedValue(false);
      users.createWithPassword.mockResolvedValue({
        publicId: 'pub-7',
        email: 'a@example.com',
      });

      await expect(service.register(dto)).resolves.toEqual({
        message: expect.any(String),
      });

      const input = users.createWithPassword.mock.calls[0][0];
      expect(input.email).toBe('a@example.com');
      expect(input.displayName).toBe('A');
      expect(input.passwordHash).not.toContain('correct horse');
      await expect(
        hasher.verify('correct horse', input.passwordHash),
      ).resolves.toBe(true);
      expect(verification.send).toHaveBeenCalledWith({
        id: 'pub-7',
        email: 'a@example.com',
      });
      expect(tokens.issue).not.toHaveBeenCalled();
    });

    it('frees only sign-ups whose link has expired before checking', async () => {
      users.emailExists.mockResolvedValue(true);

      await expect(service.register(dto)).rejects.toThrow(ConflictException);
      const [email, cutoff] = users.releaseUnverifiedEmail.mock.calls[0];
      expect(email).toBe('a@example.com');
      expect(Date.now() - (cutoff as Date).getTime()).toBeGreaterThanOrEqual(
        24 * 3_600_000,
      );
    });

    it('refuses an email that is already registered', async () => {
      users.emailExists.mockResolvedValue(true);

      await expect(service.register(dto)).rejects.toThrow(ConflictException);
      expect(users.createWithPassword).not.toHaveBeenCalled();
    });

    it('refuses when a concurrent sign-up wins the race', async () => {
      users.emailExists.mockResolvedValue(false);
      users.createWithPassword.mockResolvedValue(null);

      await expect(service.register(dto)).rejects.toThrow(ConflictException);
    });

    it('still succeeds when the email cannot be sent', async () => {
      users.emailExists.mockResolvedValue(false);
      users.createWithPassword.mockResolvedValue({
        publicId: 'pub-7',
        email: 'a@example.com',
      });
      verification.send.mockRejectedValue(new Error('Resend down'));

      await expect(service.register(dto)).resolves.toBeDefined();
    });
  });

  describe('login', () => {
    it('issues a token for the right password', async () => {
      users.findByEmail.mockResolvedValue(verifiedUser());

      await expect(
        service.login({ email: 'A@example.com', password: 'correct horse' }),
      ).resolves.toEqual({ accessToken: 'jwt', expiresIn: 3600 });
      expect(users.findByEmail).toHaveBeenCalledWith('a@example.com');
      expect(users.recordPasswordLogin).toHaveBeenCalledWith(7);
      expect(tokens.issue).toHaveBeenCalledWith('pub-7', {
        method: 'password',
      });
    });

    it('gives the same answer for a wrong password and an unknown email', async () => {
      users.findByEmail.mockResolvedValue(verifiedUser());
      const wrong = service.login({ email: 'a@example.com', password: 'nope' });
      await expect(wrong).rejects.toThrow(UnauthorizedException);

      users.findByEmail.mockResolvedValue(undefined);
      const unknown = service.login({ email: 'x@example.com', password: 'x' });
      await expect(unknown).rejects.toThrow('Invalid email or password');
      expect(tokens.issue).not.toHaveBeenCalled();
    });

    it('refuses a Google-only account (no password)', async () => {
      users.findByEmail.mockResolvedValue({
        ...verifiedUser(),
        passwordHash: null,
      });

      await expect(
        service.login({ email: 'a@example.com', password: 'correct horse' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('refuses an unverified email, but only after the password checks', async () => {
      users.findByEmail.mockResolvedValue({
        ...verifiedUser(),
        emailVerifiedAt: null,
      });

      await expect(
        service.login({ email: 'a@example.com', password: 'correct horse' }),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        service.login({ email: 'a@example.com', password: 'nope' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('refuses a suspended account', async () => {
      users.findByEmail.mockResolvedValue({
        ...verifiedUser(),
        status: 'suspended',
      });

      await expect(
        service.login({ email: 'a@example.com', password: 'correct horse' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('rehashes a password stored with weaker settings', async () => {
      const weak = await new PasswordHasher({ logN: 10, r: 4 }).hash(
        'correct horse',
      );
      users.findByEmail.mockResolvedValue({
        ...verifiedUser(),
        passwordHash: weak,
      });

      await service.login({
        email: 'a@example.com',
        password: 'correct horse',
      });
      expect(users.updatePasswordHash).toHaveBeenCalledWith(
        7,
        expect.stringMatching(/^\$scrypt\$/),
      );
    });
  });

  describe('verifyEmail', () => {
    it('returns the verified address', async () => {
      verification.verify.mockResolvedValue({
        userId: 'pub-7',
        email: 'a@example.com',
      });

      await expect(service.verifyEmail('tok')).resolves.toEqual({
        email: 'a@example.com',
      });
    });

    it('refuses an unknown, used or expired link', async () => {
      verification.verify.mockResolvedValue(null);

      await expect(service.verifyEmail('tok')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('resendVerification', () => {
    const unverified = () => ({ ...verifiedUser(), emailVerifiedAt: null });

    it('sends a new link to an unverified account', async () => {
      users.findByEmail.mockResolvedValue(unverified());
      tokenStore.hasTokenSince.mockResolvedValue(false);

      await service.resendVerification('a@example.com');
      expect(verification.send).toHaveBeenCalledWith({
        id: 'pub-7',
        email: 'a@example.com',
      });
    });

    it('waits out the cooldown', async () => {
      users.findByEmail.mockResolvedValue(unverified());
      tokenStore.hasTokenSince.mockResolvedValue(true);

      await service.resendVerification('a@example.com');
      expect(verification.send).not.toHaveBeenCalled();
    });

    it('answers the same whether or not the account exists', async () => {
      users.findByEmail.mockResolvedValue(verifiedUser());
      const verified = await service.resendVerification('a@example.com');

      users.findByEmail.mockResolvedValue(undefined);
      const unknown = await service.resendVerification('x@example.com');

      expect(verified).toEqual(unknown);
      expect(verification.send).not.toHaveBeenCalled();
    });
  });
});
