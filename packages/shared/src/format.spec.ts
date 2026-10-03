import { describe, expect, it } from 'vitest';
import { formatDateTimeTr, formatPriceKurus, formatPriceShortKurus } from './format.js';

describe('formatPriceKurus', () => {
  it('kuruşu Türk lirası olarak biçimlendirir', () => {
    expect(formatPriceKurus(4500)).toBe('45,00 TL');
    expect(formatPriceKurus(125000)).toBe('1.250,00 TL');
    expect(formatPriceShortKurus(750000)).toBe('7.500 TL');
  });
});

describe('formatDateTimeTr', () => {
  it('UTC tarihi İstanbul saatine çevirir', () => {
    expect(formatDateTimeTr('2026-11-22T14:00:00Z')).toContain('17:00');
  });
});
