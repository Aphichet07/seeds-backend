import { Test } from '@nestjs/testing';
import { EmailAuthController } from './email-auth.controller.js';
import { EmailAuthService } from './email-auth.service.js';

describe('EmailAuthController', () => {
  let controller: EmailAuthController;
  const emailAuth = {
    register: vi.fn(),
    login: vi.fn(),
    verifyEmail: vi.fn(),
    resendVerification: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      controllers: [EmailAuthController],
      providers: [{ provide: EmailAuthService, useValue: emailAuth }],
    }).compile();
    controller = module.get(EmailAuthController);
  });

  it('passes each request to EmailAuthService', async () => {
    emailAuth.register.mockResolvedValue({});
    emailAuth.login.mockResolvedValue({});
    emailAuth.verifyEmail.mockResolvedValue({});
    emailAuth.resendVerification.mockResolvedValue({});
    const register = {
      email: 'a@b.co',
      password: 'pw-12345',
      displayName: 'A',
    };

    await controller.register(register);
    await controller.login({ email: 'a@b.co', password: 'pw-12345' });
    await controller.verifyEmail({ token: 't' });
    await controller.resendVerification({ email: 'a@b.co' });

    expect(emailAuth.register).toHaveBeenCalledWith(register);
    expect(emailAuth.login).toHaveBeenCalledWith({
      email: 'a@b.co',
      password: 'pw-12345',
    });
    expect(emailAuth.verifyEmail).toHaveBeenCalledWith('t');
    expect(emailAuth.resendVerification).toHaveBeenCalledWith('a@b.co');
  });
});
