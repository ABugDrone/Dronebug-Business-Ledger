import { describe, expect, it } from 'vitest';
import { cleanNumeric, groupDigits } from '../NumberField';

describe('typed number grouping', () => {
  it('groups thousands as the user types', () => {
    expect(groupDigits('1000')).toBe('1,000');
    expect(groupDigits('100000')).toBe('100,000');
    expect(groupDigits('1000000')).toBe('1,000,000');
  });

  it('keeps decimals and trailing decimal points intact', () => {
    expect(groupDigits('1250000.50')).toBe('1,250,000.50');
    expect(groupDigits('1000.')).toBe('1,000.');
  });

  it('walks through each typed digit correctly', () => {
    let typed = '';
    const frames = ['1', '10', '100', '1000', '10000', '100000', '1000000'];
    const shown: string[] = [];
    for (const next of frames) {
      typed = cleanNumeric(next);
      shown.push(groupDigits(typed));
    }
    expect(shown).toEqual(['1', '10', '100', '1,000', '10,000', '100,000', '1,000,000']);
  });

  it('strips pasted separators and stray characters back to a numeric value', () => {
    expect(cleanNumeric('₦1,250,000.00')).toBe('1250000.00');
    expect(cleanNumeric('12..5')).toBe('12.5');
    expect(cleanNumeric('0001234')).toBe('1234');
  });
});
