import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { adminEventsKeys, usePendingEventCount } from '../pages/approvals/api';
import { adminCampaignsKeys, usePendingCampaignCount } from '../pages/campaigns/api';
import { adminDormsKeys, usePendingDormRevisionCount } from '../pages/dorms/api';
import { moderationKeys, useOpenReportCount } from '../pages/moderation/api';

/** Sayılar bu aralıkla tazelenir (sekmeye dönünce de) */
const REFRESH_MS = 60_000;

/**
 * Sol menüdeki sayılar — Sahibi: Üye 1
 * Onay kuyruğu: bekleyen etkinlik + kampanya + yurt güncellemesi; Moderasyon: açık şikayet.
 * Panel açıkken yeni bir paylaşım onaya gelince sayı kendiliğinden artar.
 */
export function useMenuBadges(): Record<string, number> {
  const queryClient = useQueryClient();
  const events = usePendingEventCount();
  const campaigns = usePendingCampaignCount();
  const dorms = usePendingDormRevisionCount();
  const reports = useOpenReportCount();

  useEffect(() => {
    const timer = setInterval(() => {
      for (const queryKey of [
        adminEventsKeys.pendingCount(),
        adminCampaignsKeys.pendingCount(),
        adminDormsKeys.pendingCount(),
        moderationKeys.openCount(),
      ]) {
        void queryClient.invalidateQueries({ queryKey });
      }
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [queryClient]);

  return {
    '/approvals': (events.data ?? 0) + (campaigns.data ?? 0) + (dorms.data ?? 0),
    '/moderation': reports.data ?? 0,
  };
}
