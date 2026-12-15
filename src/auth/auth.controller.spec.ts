import { Test } from '@nestjs/testing';
import type { User } from '../users/users.repository.js';
import { AuthController } from './auth.controller.js';

describe('AuthController', () => {
  let controller: AuthController;

  beforeEach(async () => {
    const module = await Test.createTestingModule({ controllers: [AuthController], }).compile();
    controller = module.get(AuthController);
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
      passwordHash: '$scrypt$secret',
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
