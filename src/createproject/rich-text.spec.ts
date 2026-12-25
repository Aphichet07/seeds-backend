import { richTextLength, sanitizeRichText } from './rich-text.js';

describe('sanitizeRichText', () => {
  it('keeps the formatting the editor can produce', () => {
    const html =
      '<h2>หัวข้อ</h2><p>a <strong>b</strong> <em>c</em> <u>d</u></p><ul><li>e</li></ul><blockquote>f</blockquote>';
    expect(sanitizeRichText(html)).toBe(html);
  });

  it.each([
    ['script', '<p>a</p><script>alert(1)</script>', '<p>a</p>'],
    ['event handlers', '<p onclick="alert(1)">a</p>', '<p>a</p>'],
    ['style attributes', '<p style="position:fixed">a</p>', '<p>a</p>'],
    ['images', '<p>a<img src=x onerror=alert(1)></p>', '<p>a</p>'],
    ['svg content', '<svg><script>alert(1)</script></svg><p>a</p>', '<p>a</p>'],
    [
      'iframes',
      '<iframe src="https://evil.test"></iframe><p>a</p>',
      '<p>a</p>',
    ],
  ])('removes %s', (_name, html, expected) => {
    expect(sanitizeRichText(html)).toBe(expected);
  });

  it.each(['javascript:alert(1)', 'java\nscript:alert(1)', 'data:text/html,x'])(
    'drops the unsafe link %j',
    (href) => {
      expect(sanitizeRichText(`<a href="${href}">a</a>`)).not.toContain('href');
    },
  );

  it('keeps safe links and forces rel and target', () => {
    const result = sanitizeRichText(
      '<a href="https://kmutt.ac.th" target="_self">a</a>',
    );
    expect(result).toContain('href="https://kmutt.ac.th"');
    expect(result).toContain('target="_blank"');
    expect(result).toContain('rel="noopener noreferrer nofollow"');
  });
});

describe('richTextLength', () => {
  it('counts only visible text', () => {
    expect(richTextLength('<p><strong>abc</strong></p>')).toBe(3);
    expect(richTextLength('<p>a &amp; b</p>')).toBe(5);
    expect(richTextLength('<p><br></p>')).toBe(0);
  });
});
