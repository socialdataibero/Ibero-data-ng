import { describe, expect, it } from 'vitest';
import { DEFAULT_PAGE_SIZE, pageSizeFrom } from './page-size';

describe('pageSizeFrom', () => {
  it('toma de la URL uno de los tamaños ofrecidos', () => {
    expect(pageSizeFrom('18')).toBe(18);
    expect(pageSizeFrom('36')).toBe(36);
    expect(pageSizeFrom('72')).toBe(72);
  });

  it('sin tamaño, o con uno que no se ofrece, usa el de siempre', () => {
    expect(pageSizeFrom(null)).toBe(DEFAULT_PAGE_SIZE);
    expect(pageSizeFrom('')).toBe(DEFAULT_PAGE_SIZE);
    expect(pageSizeFrom('500')).toBe(DEFAULT_PAGE_SIZE);
    expect(pageSizeFrom('muchos')).toBe(DEFAULT_PAGE_SIZE);
  });
});
