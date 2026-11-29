import type { Tone } from '@/components/ui';
import type { ManagedCampaign } from './api';

/** İşletme sahibinin gördüğü durum: onaylı kampanya başlamamış veya bitmiş olabilir */
export type CampaignStage = ManagedCampaign['status'] | 'ENDED' | 'UPCOMING';

export function stageOf(
  campaign: Pick<ManagedCampaign, 'status' | 'startsAt' | 'endsAt'>,
  now: number,
): CampaignStage {
  if (campaign.status !== 'APPROVED') return campaign.status;
  if (Date.parse(campaign.endsAt) <= now) return 'ENDED';
  if (Date.parse(campaign.startsAt) > now) return 'UPCOMING';
  return 'APPROVED';
}

export const STAGE_TONE: Record<CampaignStage, Tone> = {
  DRAFT: 'neutral',
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
  ENDED: 'neutral',
  UPCOMING: 'primary',
};
