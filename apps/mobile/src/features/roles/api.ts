import type { Schemas } from '@kampus/api-types';
import type { ApiListResponse, ApiResponse, Role } from '@kampus/shared';
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQueries,
  useQuery,
} from '@tanstack/react-query';
import { api } from '@/core/api/client';
import { queryClient } from '@/core/api/query-client';
import { announcementsKeys } from '@/features/announcements/api';
import { campaignsKeys } from '@/features/campaigns/api';
import { dormsKeys } from '@/features/dorms/api';
import { eventsKeys } from '@/features/events/api';
import { usersKeys } from '@/features/users/api';

/**
 * Telefondaki "Yönetim" bölümü (moderatör ve yönetici) — Sahibi: Üye 2
 * Panelin /admin/... uç noktalarını kullanır; yetki API'de denetlenir (@Roles).
 */
export type PendingEvent = Schemas['EventAdminDto'];
export type PendingCampaign = Schemas['CampaignAdminDto'];
export type DormRevision = Schemas['DormRevisionDto'];
export type DormSnapshot = Schemas['DormEditableSnapshotDto'];
export type ReportGroup = Schemas['ReportGroupDto'];
export type ReportDetail = Schemas['ReportDetailDto'];
export type ReportTargetType = Schemas['ReportTargetType'];
export type AdminAnnouncement = Schemas['AnnouncementAdminDto'];
export type AnnouncementInput = Schemas['CreateAnnouncementDto'];
export type AnnouncementCategory = Schemas['AnnouncementCategory'];
export type AdminUser = Schemas['UserAdminDto'];

type Page<T> = ApiListResponse<T>;
const LIMIT = 20;

export const adminKeys = {
  all: ['admin'] as const,
  counts: () => [...adminKeys.all, 'counts'] as const,
  pending: (kind: ApprovalKind) => [...adminKeys.all, 'pending', kind] as const,
  reports: () => [...adminKeys.all, 'reports'] as const,
  report: (type: ReportTargetType, id: string) => [...adminKeys.all, 'report', type, id] as const,
  announcements: () => [...adminKeys.all, 'announcements'] as const,
  users: (search: string) => [...adminKeys.all, 'users', search] as const,
  user: (id: string) => [...adminKeys.all, 'user', id] as const,
};

/** Onay bekleyen kayıt türleri ve API yolları */
export type ApprovalKind = 'events' | 'campaigns' | 'dorms';
const APPROVAL_PATH: Record<ApprovalKind, string> = {
  events: '/admin/events',
  campaigns: '/admin/campaigns',
  dorms: '/admin/dorm-revisions',
};

const nextPage = <T>(last: Page<T>) =>
  last.meta.page * last.meta.limit < last.meta.total ? last.meta.page + 1 : undefined;

const total = async (path: string, params: Record<string, string>) =>
  (await api.get<Page<unknown>>(path, { params: { ...params, limit: 1 } })).data.meta.total;

/** Yönetim girişindeki sayılar: onay bekleyenler ve açık şikayetler (dakikada bir tazelenir) */
export function useAdminCounts(enabled: boolean) {
  const results = useQueries({
    queries: [
      ...(['events', 'campaigns', 'dorms'] as const).map((kind) => ({
        queryKey: [...adminKeys.counts(), kind],
        queryFn: () => total(APPROVAL_PATH[kind], { status: 'PENDING' }),
        enabled,
        refetchInterval: 60_000,
      })),
      {
        queryKey: [...adminKeys.counts(), 'reports'],
        queryFn: () => total('/admin/reports', { status: 'OPEN' }),
        enabled,
        refetchInterval: 60_000,
      },
    ],
  });
  const [events, campaigns, dorms, reports] = results.map((r) => r.data ?? 0);
  return {
    events: events ?? 0,
    campaigns: campaigns ?? 0,
    dorms: dorms ?? 0,
    approvals: (events ?? 0) + (campaigns ?? 0) + (dorms ?? 0),
    reports: reports ?? 0,
    refetch: () => Promise.all(results.map((r) => r.refetch())),
  };
}

function usePendingList<T>(kind: ApprovalKind) {
  return useInfiniteQuery({
    queryKey: adminKeys.pending(kind),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      (
        await api.get<Page<T>>(APPROVAL_PATH[kind], {
          params: { status: 'PENDING', page: pageParam, limit: LIMIT },
        })
      ).data,
    getNextPageParam: nextPage<T>,
    select: (data) => data.pages.flatMap((page) => page.data),
  });
}

export const usePendingEvents = () => usePendingList<PendingEvent>('events');
export const usePendingCampaigns = () => usePendingList<PendingCampaign>('campaigns');
export const usePendingDormRevisions = () => usePendingList<DormRevision>('dorms');

/** Onay veya ret sonrası yönetim sayıları, listeler ve ilgili modülün önbelleği tazelenir */
function afterReview(kind: ApprovalKind) {
  void queryClient.invalidateQueries({ queryKey: adminKeys.all });
  const moduleKey = { events: eventsKeys.all, campaigns: campaignsKeys.all, dorms: dormsKeys.all };
  void queryClient.invalidateQueries({ queryKey: moduleKey[kind] });
}

/** Onayla / reddet (etkinlik, kampanya, yurt güncellemesi) */
export function useReview(kind: ApprovalKind) {
  return useMutation({
    mutationFn: async ({ id, reject }: { id: string; reject?: string }) => {
      if (reject === undefined) await api.post(`${APPROVAL_PATH[kind]}/${id}/approve`);
      else await api.post(`${APPROVAL_PATH[kind]}/${id}/reject`, { reason: reject });
    },
    onSuccess: () => afterReview(kind),
  });
}

// ------------------------------------------------------------------ şikayetler

export function useOpenReports() {
  return useInfiniteQuery({
    queryKey: adminKeys.reports(),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      (
        await api.get<Page<ReportGroup>>('/admin/reports', {
          params: { status: 'OPEN', page: pageParam, limit: LIMIT },
        })
      ).data,
    getNextPageParam: nextPage<ReportGroup>,
    select: (data) => ({
      items: data.pages.flatMap((page) => page.data),
      total: data.pages[0]?.meta.total ?? 0,
    }),
  });
}

/** Şikayeti kapat (içerik yayında kalır) ya da gizlenmiş içeriği geri al */
export function useResolveReport() {
  return useMutation({
    mutationFn: async ({
      targetType,
      targetId,
      action,
    }: {
      targetType: ReportTargetType;
      targetId: string;
      action: 'dismiss' | 'restore';
    }) => {
      await api.post(`/admin/reports/${targetType}/${targetId}/${action}`, {});
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: adminKeys.all }),
  });
}

// ------------------------------------------------------------------ duyurular (yalnız ADMIN)

export function useAdminAnnouncements() {
  return useInfiniteQuery({
    queryKey: adminKeys.announcements(),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      (
        await api.get<Page<AdminAnnouncement>>('/admin/announcements', {
          params: { page: pageParam, limit: LIMIT },
        })
      ).data,
    getNextPageParam: nextPage<AdminAnnouncement>,
    select: (data) => data.pages.flatMap((page) => page.data),
  });
}

/** Düzenleme ekranı: listedeki kayıt önbellekten okunur */
export function useAdminAnnouncement(id: string | undefined) {
  const list = useAdminAnnouncements();
  return { ...list, data: list.data?.find((a) => a.id === id) };
}

function afterAnnouncement() {
  void queryClient.invalidateQueries({ queryKey: adminKeys.announcements() });
  // Anasayfa, duyuru listesi ve Üniversite sekmesi aynı anahtarın altında
  void queryClient.invalidateQueries({ queryKey: announcementsKeys.all });
}

export function useSaveAnnouncement() {
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: Partial<AnnouncementInput> }) =>
      id
        ? (await api.patch<ApiResponse<AdminAnnouncement>>(`/admin/announcements/${id}`, input))
            .data.data
        : (await api.post<ApiResponse<AdminAnnouncement>>('/admin/announcements', input)).data.data,
    onSuccess: afterAnnouncement,
  });
}

export function useDeleteAnnouncement() {
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/admin/announcements/${id}`);
    },
    onSuccess: afterAnnouncement,
  });
}

// ------------------------------------------------------------------ üyeler (yalnız ADMIN)

export function useAdminUsers(search: string) {
  return useInfiniteQuery({
    queryKey: adminKeys.users(search),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      (
        await api.get<Page<AdminUser>>('/admin/users', {
          params: { search: search || undefined, page: pageParam, limit: LIMIT },
        })
      ).data,
    getNextPageParam: nextPage<AdminUser>,
    select: (data) => ({
      items: data.pages.flatMap((page) => page.data),
      total: data.pages[0]?.meta.total ?? 0,
    }),
    placeholderData: keepPreviousData,
  });
}

export function useAdminUser(id: string) {
  return useQuery({
    queryKey: adminKeys.user(id),
    queryFn: async () => (await api.get<ApiResponse<AdminUser>>(`/admin/users/${id}`)).data.data,
    enabled: !!id,
  });
}

type UserAction =
  { kind: 'roles'; roles: Role[] } | { kind: 'suspend'; reason: string } | { kind: 'unsuspend' };

/** Rolleri değiştir, askıya al veya askıyı kaldır */
export function useUpdateUser(id: string) {
  return useMutation({
    mutationFn: async (action: UserAction) => {
      const path = `/admin/users/${id}`;
      const response =
        action.kind === 'roles'
          ? await api.put<ApiResponse<AdminUser>>(`${path}/roles`, { roles: action.roles })
          : action.kind === 'suspend'
            ? await api.post<ApiResponse<AdminUser>>(`${path}/suspend`, { reason: action.reason })
            : await api.post<ApiResponse<AdminUser>>(`${path}/unsuspend`);
      return response.data.data;
    },
    onSuccess: (user) => {
      queryClient.setQueryData(adminKeys.user(id), user);
      void queryClient.invalidateQueries({ queryKey: [...adminKeys.all, 'users'] });
      void queryClient.invalidateQueries({ queryKey: usersKeys.all });
    },
  });
}
