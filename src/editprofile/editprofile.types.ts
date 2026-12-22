// รูปแบบ response ตรงกับ StudentProfileDto ใน seed-frontend (src/types/user/profile.ts)
// frontend อ่านทุก field โดยไม่เช็ก null จึงต้องส่งครบทุกตัวเสมอ

export interface ProfileContactLinks {
  githubUrl: string;
  linkedinUrl: string;
  portfolioUrl: string;
  contactEmail: string;
  showContactPublicly: boolean;
}

export interface ProfileSso {
  studentId: string;
  universityEmail: string;
  faculty: string;
  major: string;
  graduationYear: number | null;
  university: string;
  verifiedAt: string | null;
}

export interface ProfileStats {
  totalFundingDisplay: string;
  allProjectsCount: number;
  totalLikesCount: number;
  myProjectsCount: number;
  savedCount: number;
}

export interface ProfileResponse {
  publicId: string;
  role: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  skills: string[];
  contactLinks: ProfileContactLinks;
  sso: ProfileSso;
  stats: ProfileStats;
}
