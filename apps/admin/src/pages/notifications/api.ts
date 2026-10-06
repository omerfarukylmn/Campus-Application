import type { Schemas } from '@kampus/api-types';
import type { ApiListResponse, ApiResponse } from '@kampus/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../core/api-client';

/** Bildirim gönder — Sahibi: Üye 3 */
export type BroadcastInput = Schemas['BroadcastDto'];
export type NotificationStats = Schemas['NotificationStatsDto'];
export type AuditLog = Schemas['AuditLogDto'];

/** Panelden gönderilenlerin işlem kaydındaki ayrıntısı */
export interface BroadcastMeta {
  title: string;
  body: string;
  route: string | null;
  recipients: number;
}

const keys = {
  all: ['admin', 'notifications'] as const,
  stats: () => [...keys.all, 'stats'] as const,
  history: (page: number) => [...keys.all, 'history', { page }] as const,
};

export function useNotificationStats() {
  return useQuery({
    queryKey: keys.stats(),
    queryFn: async () =>
      (await api.get<ApiResponse<NotificationStats>>('/admin/notifications/stats')).data.data,
  });
}

/** Geçmiş gönderimler işlem kayıtlarından okunur (notifications.broadcast) */
export function useBroadcastHistory(page: number) {
  return useQuery({
    queryKey: keys.history(page),
    queryFn: async () =>
      (
        await api.get<ApiListResponse<AuditLog>>('/admin/audit-logs', {
          params: { action: 'notifications.broadcast', page, limit: 10 },
        })
      ).data,
  });
}

export function useBroadcast() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: BroadcastInput) =>
      (
        await api.post<ApiResponse<Schemas['BroadcastResultDto']>>(
          '/admin/notifications/broadcast',
          input,
        )
      ).data.data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.all }),
  });
}
