import { describe, expect, it } from 'vitest';
import { formatDateTimeTr, formatPriceKurus } from './format.js';

describe('formatPriceKurus', () => {
  it('kuruşu Türk lirası olarak biçimlendirir', () => {
    expect(formatPriceKurus(4500)).toContain('45,00');
  });
});

describe('formatDateTimeTr', () => {
  it('UTC tarihi İstanbul saatine çevirir', () => {
    expect(formatDateTimeTr('2026-11-22T14:00:00Z')).toContain('17:00');
  });
});
