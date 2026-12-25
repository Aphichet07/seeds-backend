import { drizzle } from 'drizzle-orm/pg-proxy';
import type { Database } from '../database/database.types.js';
import { CreateProjectRepository } from './createproject.repository.js';

// ฐานข้อมูลจำลอง: เก็บ SQL ที่ drizzle สร้าง แล้วตอบแถวที่เตรียมไว้ตามตาราง
function setup(rowsByTable: Record<string, unknown[][]>) {
  const queries: { sql: string; params: unknown[] }[] = [];
  const db = drizzle(
    (sql, params) => {
      queries.push({ sql, params });
      const table = /from "(\w+)"/.exec(sql)?.[1] ?? '';
      return Promise.resolve({ rows: rowsByTable[table] ?? [] });
    },
    { casing: 'snake_case' },
  );
  const repository = new CreateProjectRepository(db as unknown as Database);
  return { repository, queries };
}

// ลำดับคอลัมน์ตาม PROJECT_COLUMNS
const row = (id: number) => [
  id,
  `uuid-${id}`,
  `slug-${id}`,
  'published',
  'Title',
  null,
  null,
  'idea',
  7,
  0,
  0,
  '2026-12-25',
  '2026-12-25',
  'science-tech',
  'A',
  null,
  'KMUTT',
];

describe('CreateProjectRepository.findPublished', () => {
  it('reads only published, not deleted projects, newest first', async () => {
    const { repository, queries } = setup({});

    await expect(repository.findPublished(100)).resolves.toEqual([]);

    // ไม่มีผลงาน: ไม่ต้อง query ลิงก์และ tag
    expect(queries).toHaveLength(1);
    expect(queries[0].sql).toContain(
      'where ("projects"."status" = $1 and "projects"."deleted_at" is null)',
    );
    expect(queries[0].sql).toContain(
      'order by "projects"."published_at" desc, "projects"."id" desc limit $2',
    );
    expect(queries[0].params).toEqual(['published', 100]);
  });

  it('gives each project its own links and tags using 3 queries', async () => {
    const { repository, queries } = setup({
      projects: [row(2), row(1)],
      project_links: [
        [1, 'github', 'https://github.com/a'],
        [2, 'video', 'https://youtu.be/b'],
      ],
      project_tags: [
        [1, 'Arduino'],
        [1, 'IoT'],
      ],
    });

    const result = await repository.findPublished(100);

    expect(queries).toHaveLength(3);
    expect(result.map(({ id, links, tags }) => ({ id, links, tags }))).toEqual([
      {
        id: 2,
        links: [{ linkType: 'video', url: 'https://youtu.be/b' }],
        tags: [],
      },
      {
        id: 1,
        links: [{ linkType: 'github', url: 'https://github.com/a' }],
        tags: ['Arduino', 'IoT'],
      },
    ]);
  });
});
