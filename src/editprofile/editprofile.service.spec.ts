import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { EditProfileRepository } from './editprofile.repository.js';
import { EditProfileService } from './editprofile.service.js';

describe('EditProfileService', () => {
  let service: EditProfileService;
  const profiles = { findProfile: vi.fn(), updateProfile: vi.fn() };

  const studentRow = {
    publicId: 'pub-7',
    role: 'student',
    email: 'a@kmutt.ac.th',
    displayName: 'A',
    bio: 'hello',
    avatarUrl: 'https://cdn.example/a.png',
    faculty: 'Science',
    major: 'Applied Computer Science',
    graduationYear: 2027,
    verifiedAt: '2026-08-15T09:30:00Z',
    universityName: 'KMUTT',
  };

  const generalRow = {
    ...studentRow,
    role: 'general',
    email: 'b@gmail.com',
    bio: null,
    avatarUrl: null,
    faculty: null,
    major: null,
    graduationYear: null,
    verifiedAt: null,
    universityName: null,
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        EditProfileService,
        { provide: EditProfileRepository, useValue: profiles },
      ],
    }).compile();
    service = module.get(EditProfileService);
  });

  describe('getProfile', () => {
    it('maps a student to the shape the frontend expects', async () => {
      profiles.findProfile.mockResolvedValue(studentRow);

      const profile = await service.getProfile(7);

      expect(profiles.findProfile).toHaveBeenCalledWith(7);
      expect(profile).toMatchObject({
        publicId: 'pub-7',
        role: 'student',
        displayName: 'A',
        bio: 'hello',
        avatarUrl: 'https://cdn.example/a.png',
        skills: [],
        sso: {
          studentId: '',
          universityEmail: 'a@kmutt.ac.th',
          faculty: 'Science',
          major: 'Applied Computer Science',
          graduationYear: 2027,
          university: 'KMUTT',
          verifiedAt: '2026-08-15T09:30:00Z',
        },
      });
      expect(profile.contactLinks.showContactPublicly).toBe(false);
      expect(profile.stats.allProjectsCount).toBe(0);
    });

    it('fills empty values for a general user without a student profile', async () => {
      profiles.findProfile.mockResolvedValue(generalRow);

      const profile = await service.getProfile(7);

      expect(profile.bio).toBe('');
      expect(profile.avatarUrl).toBe('');
      expect(profile.sso).toEqual({
        studentId: '',
        universityEmail: '',
        faculty: '',
        major: '',
        graduationYear: null,
        university: '',
        verifiedAt: null,
      });
    });

    it('never exposes the internal id or the password hash', async () => {
      profiles.findProfile.mockResolvedValue({
        ...studentRow,
        id: 7,
        passwordHash: '$scrypt$secret',
      });

      const profile = await service.getProfile(7);

      expect(profile).not.toHaveProperty('id');
      expect(JSON.stringify(profile)).not.toContain('scrypt');
    });

    it('throws 404 when the user no longer exists', async () => {
      profiles.findProfile.mockResolvedValue(undefined);

      await expect(service.getProfile(7)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('updateProfile', () => {
    const dto = {
      displayName: '  New Name  ',
      bio: '  new bio  ',
      skills: ['TypeScript'],
      contactLinks: {
        githubUrl: 'https://github.com/a',
        linkedinUrl: '',
        portfolioUrl: '',
        contactEmail: '',
        showContactPublicly: true,
      },
    };

    it('saves trimmed displayName and bio, then returns the fresh profile', async () => {
      profiles.updateProfile.mockResolvedValue(true);
      profiles.findProfile.mockResolvedValue({
        ...studentRow,
        displayName: 'New Name',
        bio: 'new bio',
      });

      const profile = await service.updateProfile(7, dto);

      expect(profiles.updateProfile).toHaveBeenCalledWith(7, {
        displayName: 'New Name',
        bio: 'new bio',
      });
      expect(profile.displayName).toBe('New Name');
    });

    it('stores an empty bio as null', async () => {
      profiles.updateProfile.mockResolvedValue(true);
      profiles.findProfile.mockResolvedValue(studentRow);

      await service.updateProfile(7, { ...dto, bio: '   ' });

      expect(profiles.updateProfile).toHaveBeenCalledWith(7, {
        displayName: 'New Name',
        bio: null,
      });
    });

    it('throws 404 when the user no longer exists', async () => {
      profiles.updateProfile.mockResolvedValue(false);

      await expect(service.updateProfile(7, dto)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(profiles.findProfile).not.toHaveBeenCalled();
    });
  });
});
