import { Test } from '@nestjs/testing';
import type { User } from '../users/users.repository.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

describe('AuthController', () => {
  let controller: AuthController;
  const authService = {
    loginWithGoogle: vi.fn(),
    loginWithUniversitySso: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();
    controller = module.get(AuthController);
  });

  it('passes the ID token to the matching login', async () => {
    authService.loginWithGoogle.mockResolvedValue({});
    authService.loginWithUniversitySso.mockResolvedValue({});

    await controller.loginWithGoogle({ idToken: 'g' });
    await controller.loginWithUniversitySso({ idToken: 'u' });
    expect(authService.loginWithGoogle).toHaveBeenCalledWith('g');
    expect(authService.loginWithUniversitySso).toHaveBeenCalledWith('u');
  });

  it('returns only public fields from /auth/me', () => {
    const user = {
      id: 7,
      publicId: 'pub-7',
      email: 'a@example.ac.th',
      displayName: 'A',
      avatarUrl: null,
      role: 'student',
      isAdmin: false,
      status: 'active',
    } as unknown as User;

    expect(controller.me(user)).toEqual({
      id: 'pub-7',
      email: 'a@example.ac.th',
      displayName: 'A',
      avatarUrl: null,
      role: 'student',
    });
  });

  it('logout returns nothing', () => {
    expect(controller.logout()).toBeUndefined();
  });
});
