import { describe, expect, it } from '@rstest/core';
import { buildQueryExpression } from '../../src/commands/query';

describe('buildQueryExpression', () => {
  it('should build valid JS expression for selector', () => {
    const expr = buildQueryExpression('div.test');
    expect(expr).toContain('document.querySelectorAll');
    expect(expr).toContain('"div.test"');
  });

  it('should escape special characters in selector', () => {
    const expr = buildQueryExpression('div[data-id="123"]');
    expect(expr).toContain('div[data-id=\\"123\\"]');
  });
});
