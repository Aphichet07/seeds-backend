// รูปแบบ response ตรงกับ CreatedProjectDto ใน seed-frontend (src/types/user/project-create.ts)
// หน้า /projects/[slug] เรียก .map() กับ media และ tags ตรงๆ จึงต้องเป็น array เสมอ

export type ProjectStatus = 'draft' | 'published' | 'archived';

export interface ProjectResponse {
  publicId: string;
  slug: string;
  status: ProjectStatus;
  title: string;
  tagline: string;
  category: string;
  description: string;
  stage: string;
  tags: string[];
  githubUrl: string;
  figmaUrl: string;
  videoUrl: string;
  creatorName: string;
  university: string;
  createdAt: string;
  updatedAt: string;
  likesCount: number;
  commentsCount: number;
  isLikedByMe: boolean;
  // ยังไม่ได้ทำใน PR นี้: ส่งค่าว่างให้ frontend แสดงผลได้
  academicYear: string;
  faculty: string;
  media: unknown[];
  coverMediaId: string | null;
  fundingGoalThb: number | null;
  fundingDeadline: string;
  teammates: unknown[];
  sprints: unknown[];
  comments: unknown[];
  progressUpdates: unknown[];
}

// ตรงกับ PublicProjectCatalogItemDto ใน seed-frontend (หน้า /explore)
export interface PublicProjectResponse extends ProjectResponse {
  raisedThb: number;
  creatorAvatarUrl: string;
}
