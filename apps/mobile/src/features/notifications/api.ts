import type { Schemas } from '@kampus/api-types';
import type { ApiListResponse, ApiResponse } from '@kampus/shared';
import { type InfiniteData, useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/core/api/client';
import { queryClient } from '@/core/api/query-client';

/** Bildirim kutusu ve tercihler — Sahibi: Üye 1 (ekranlar) · API: Üye 3 */
export type AppNotification = Schemas['NotificationDto'];
export type NotificationType = Schemas['NotificationType'];
export type ConfigurableNotificationType = Schemas['ConfigurableNotificationType'];
export type NotificationSettings = Schemas['NotificationSettingsDto'];

type Page = ApiListResponse<AppNotification>;
const PAGE_SIZE = 30;

export const notificationsKeys = {
  all: ['notifications'] as const,
  list: () => [...notificationsKeys.all, 'list'] as const,
  unread: () => [...notificationsKeys.all, 'unread'] as const,
  settings: () => [...notificationsKeys.all, 'settings'] as const,
};

export function useNotifications() {
  return useInfiniteQuery({
    queryKey: notificationsKeys.list(),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      (await api.get<Page>('/notifications', { params: { page: pageParam, limit: PAGE_SIZE } }))
        .data,
    getNextPageParam: (last) =>
      last.meta.page * last.meta.limit < last.meta.total ? last.meta.page + 1 : undefined,
    select: (data) => data.pages.flatMap((page) => page.data),
  });
}

/** Anasayfadaki zilin sayısı; dakikada bir tazelenir */
export function useUnreadCount(enabled: boolean) {
  return useQuery({
    queryKey: notificationsKeys.unread(),
    queryFn: async () =>
      (await api.get<ApiResponse<{ count: number }>>('/notifications/unread-count')).data.data
        .count,
    enabled,
    refetchInterval: enabled ? 60_000 : false,
  });
}

/** Önbellekteki bildirimleri anında okundu gösterir (sunucu yanıtını beklemeden) */
function markCached(match: (n: AppNotification) => boolean) {
  const readAt = new Date().toISOString();
  let changed = 0;
  queryClient.setQueryData<InfiniteData<Page>>(notificationsKeys.list(), (old) =>
    old
      ? {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            data: page.data.map((n) => {
              if (n.readAt || !match(n)) return n;
              changed += 1;
              return { ...n, readAt };
            }),
          })),
        }
      : old,
  );
  queryClient.setQueryData<number>(notificationsKeys.unread(), (count) =>
    count === undefined ? count : Math.max(0, count - changed),
  );
}

const refetchAll = () => queryClient.invalidateQueries({ queryKey: notificationsKeys.all });

export function useMarkRead() {
  return useMutation({
    mutationFn: async (id: string) => {
      await api.post(`/notifications/${id}/read`);
    },
    onMutate: (id) => markCached((n) => n.id === id),
    onError: refetchAll,
  });
}

export function useMarkAllRead() {
  return useMutation({
    mutationFn: async () => {
      await api.post('/notifications/read-all');
    },
    onMutate: () => {
      markCached(() => true);
      queryClient.setQueryData(notificationsKeys.unread(), 0);
    },
    onError: refetchAll,
  });
}

export function useNotificationSettings(enabled = true) {
  return useQuery({
    queryKey: notificationsKeys.settings(),
    queryFn: async () =>
      (await api.get<ApiResponse<NotificationSettings>>('/notifications/settings')).data.data,
    enabled,
  });
}

/** Anahtar hemen değişir; kaydedilemezse eski hâline döner */
export function useUpdateNotificationSettings() {
  return useMutation({
    mutationFn: async (input: NotificationSettings) =>
      (await api.put<ApiResponse<NotificationSettings>>('/notifications/settings', input)).data
        .data,
    onMutate: (input) => {
      const previous = queryClient.getQueryData<NotificationSettings>(notificationsKeys.settings());
      queryClient.setQueryData(notificationsKeys.settings(), input);
      return { previous };
    },
    onError: (_error, _input, context) =>
      queryClient.setQueryData(notificationsKeys.settings(), context?.previous),
    onSuccess: (saved) => queryClient.setQueryData(notificationsKeys.settings(), saved),
  });
}
