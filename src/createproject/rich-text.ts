import sanitizeHtml from 'sanitize-html';

// กติกาเดียวกับ src/lib/sanitize-html.ts ใน seed-frontend (PS-09)
// ต้องกรองที่ backend ด้วย เพราะเรียก API ตรงได้โดยไม่ผ่านหน้าเว็บ
const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    'h2',
    'h3',
    'p',
    'br',
    'strong',
    'b',
    'em',
    'i',
    'u',
    'ul',
    'ol',
    'li',
    'a',
    'blockquote',
    'code',
  ],
  allowedAttributes: { a: ['href', 'target', 'rel'] },
  allowedSchemes: ['http', 'https', 'mailto'],
  allowProtocolRelative: false,
  // ลบทั้งแท็กและเนื้อหาข้างใน (แท็กอื่นที่ไม่อนุญาตจะเหลือแต่ข้อความ)
  nonTextTags: [
    'script',
    'style',
    'iframe',
    'object',
    'svg',
    'math',
    'noscript',
    'template',
    'form',
    'textarea',
    'select',
    'option',
    'button',
  ],
  transformTags: {
    h1: 'h2',
    h4: 'h3',
    h5: 'h3',
    h6: 'h3',
    div: 'p',
    a: sanitizeHtml.simpleTransform('a', {
      target: '_blank',
      rel: 'noopener noreferrer nofollow',
    }),
  },
};

/** ตัดแท็กและ attribute ที่ไม่ปลอดภัยออกก่อนบันทึกลง DB */
export function sanitizeRichText(html: string): string {
  return sanitizeHtml(html, OPTIONS).trim();
}

/** ความยาวเฉพาะข้อความที่คนอ่านเห็น ไม่นับแท็ก (นับแบบเดียวกับ frontend) */
export function richTextLength(html: string): number {
  return sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} })
    .replace(/&(?:amp|lt|gt|quot);/g, '_')
    .trim().length;
}
