import { formatDateTimeTr, formatDateTr } from '@kampus/shared';
import type { ApprovalStatus, BusinessCategory, CampaignAdmin } from './api';

/** İşletme ve kampanya etiketleri — Sahibi: Üye 5 */
export const BUSINESS_CATEGORY_LABELS: Record<BusinessCategory, string> = {
  FOOD: 'Yeme-içme',
  STATIONERY: 'Kırtasiye',
  SPORTS: 'Spor',
  ENTERTAINMENT: 'Eğlence',
  SERVICES: 'Hizmet',
  OTHER: 'Diğer',
};

export const STATUS_LABELS: Record<ApprovalStatus, string> = {
  DRAFT: 'Taslak',
  PENDING: 'Onay bekliyor',
  APPROVED: 'Onaylandı',
  REJECTED: 'Reddedildi',
};

export const STATUS_COLORS: Record<ApprovalStatus, string> = {
  DRAFT: 'default',
  PENDING: 'gold',
  APPROVED: 'green',
  REJECTED: 'red',
};

export const formatDate = (iso: string | null | undefined) => (iso ? formatDateTimeTr(iso) : '—');

/** "1 Kas 2026 – 30 Kas 2026" (yalnızca günler) */
export const formatPeriod = (campaign: Pick<CampaignAdmin, 'startsAt' | 'endsAt'>) =>
  `${formatDateTr(campaign.startsAt)} – ${formatDateTr(campaign.endsAt)}`;

/** Onaylı kampanyanın yayın durumu: başlamadı / yayında / bitti */
export function liveState(campaign: CampaignAdmin, now: number): string | null {
  if (campaign.status !== 'APPROVED') return null;
  if (Date.parse(campaign.endsAt) <= now) return 'Bitti';
  if (Date.parse(campaign.startsAt) > now) return 'Başlamadı';
  return 'Yayında';
}
