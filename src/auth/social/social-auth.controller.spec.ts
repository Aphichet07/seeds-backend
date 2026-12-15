import { Test } from '@nestjs/testing';
import { SocialAuthController } from './social-auth.controller.js';
import { SocialAuthService } from './social-auth.service.js';

describe('SocialAuthController', () => {
  let controller: SocialAuthController;
  const socialAuth = {
    loginWithGoogle: vi.fn(),
    loginWithUniversitySso: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      controllers: [SocialAuthController],
      providers: [{ provide: SocialAuthService, useValue: socialAuth }],
    }).compile();
    controller = module.get(SocialAuthController);
  });

  it('passes the ID token to the matching login', async () => {
    socialAuth.loginWithGoogle.mockResolvedValue({});
    socialAuth.loginWithUniversitySso.mockResolvedValue({});

    await controller.loginWithGoogle({ idToken: 'g' });
    await controller.loginWithUniversitySso({ idToken: 'u' });
    expect(socialAuth.loginWithGoogle).toHaveBeenCalledWith('g');
    expect(socialAuth.loginWithUniversitySso).toHaveBeenCalledWith('u');
  });
});
