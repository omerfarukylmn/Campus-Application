import { describe, expect, it } from 'vitest';
import {
  formatDateTimeTr,
  formatDateTr,
  formatPriceKurus,
  formatPriceShortKurus,
  formatRelativeTr,
  kurusToTlInput,
  parseTlToKurus,
} from './format.js';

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

describe('formatDateTr', () => {
  it('yalnızca günü İstanbul saatiyle gösterir', () => {
    expect(formatDateTr('2026-11-21T22:30:00Z')).toBe('22 Kas 2026');
  });
});

describe('formatRelativeTr', () => {
  const now = new Date('2026-11-22T12:00:00Z'); // İstanbul 15:00

  it('yakın zamanı dakika ve saatle yazar', () => {
    expect(formatRelativeTr('2026-11-22T11:59:40Z', { now })).toBe('Şimdi');
    expect(formatRelativeTr('2026-11-22T11:50:00Z', { now })).toBe('10 dk önce');
    expect(formatRelativeTr('2026-11-22T09:00:00Z', { now })).toBe('3 saat önce');
    expect(formatRelativeTr('2026-11-22T09:00:00Z', { now, short: true })).toBe('3 sa');
  });

  it('dünü ve daha eskiyi tarihle yazar', () => {
    expect(formatRelativeTr('2026-11-21T08:00:00Z', { now })).toBe('Dün');
    expect(formatRelativeTr('2026-11-18T08:00:00Z', { now })).toBe('18 Kas');
    expect(formatRelativeTr('2025-11-18T08:00:00Z', { now })).toBe('18 Kas 2025');
  });

  it('İstanbul gece yarısını takvim günü olarak sayar', () => {
    // İstanbul 22 Kas 00:30 → "şimdi" 22 Kas 15:00 aynı gün ama 14 saatten fazla
    expect(formatRelativeTr('2026-11-21T21:30:00Z', { now })).toBe('14 saat önce');
    // İstanbul 21 Kas 23:30 → dün
    expect(formatRelativeTr('2026-11-21T20:30:00Z', { now })).toBe('Dün');
  });
});

describe('parseTlToKurus', () => {
  it('Türkçe yazımları kuruşa çevirir', () => {
    expect(parseTlToKurus('1.250')).toBe(125000);
    expect(parseTlToKurus('9000,50')).toBe(900050);
    expect(parseTlToKurus('45 TL')).toBe(4500);
    expect(parseTlToKurus('0')).toBeNull();
    expect(parseTlToKurus('0', true)).toBe(0);
    expect(parseTlToKurus('abc')).toBeNull();
    expect(kurusToTlInput(900050)).toBe('9000,50');
    expect(kurusToTlInput(125000)).toBe('1250');
  });
});
