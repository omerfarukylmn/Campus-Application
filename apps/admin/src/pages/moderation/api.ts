import type { Schemas } from '@kampus/api-types';
import type { ApiListResponse, ApiResponse } from '@kampus/shared';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../core/api-client';

/** Moderasyon (şikayetler ve yorumlar) — Sahibi: Üye 6 */
export type ReportGroup = Schemas['ReportGroupDto'];
export type ReportDetail = Schemas['ReportDetailDto'];
export type ReportPreview = Schemas['ReportPreviewDto'];
export type ReportStatus = Schemas['ReportStatus'];
export type ReportReason = Schemas['ReportReason'];
export type ReportTargetType = Schemas['ReportTargetType'];
export type CommentAdmin = Schemas['CommentAdminDto'];
export type CommentTargetType = Schemas['CommentTargetType'];

export interface ReportFilters {
  page: number;
  limit: number;
  status: ReportStatus;
  targetType?: ReportTargetType;
}

export interface CommentFilters {
  page: number;
  limit: number;
  status?: 'visible' | 'hidden';
  targetType?: CommentTargetType;
  search?: string;
}

export interface TargetRef {
  targetType: ReportTargetType;
  targetId: string;
}

export const moderationKeys = {
  all: ['admin', 'moderation'] as const,
  reports: (filters: ReportFilters) => [...moderationKeys.all, 'reports', filters] as const,
  openCount: () => [...moderationKeys.all, 'open-count'] as const,
  detail: (ref: TargetRef) =>
    [...moderationKeys.all, 'detail', ref.targetType, ref.targetId] as const,
  comments: (filters: CommentFilters) => [...moderationKeys.all, 'comments', filters] as const,
};

export function useReportQueue(filters: ReportFilters) {
  return useQuery({
    queryKey: moderationKeys.reports(filters),
    queryFn: async () =>
      (await api.get<ApiListResponse<ReportGroup>>('/admin/reports', { params: filters })).data,
    placeholderData: keepPreviousData,
  });
}

/** Sekmedeki rozet: inceleme bekleyen içerik sayısı */
export function useOpenReportCount() {
  return useQuery({
    queryKey: moderationKeys.openCount(),
    queryFn: async () =>
      (
        await api.get<ApiListResponse<ReportGroup>>('/admin/reports', {
          params: { status: 'OPEN', limit: 1 },
        })
      ).data.meta.total,
  });
}

export function useReportDetail(ref: TargetRef | null) {
  return useQuery({
    queryKey: ref ? moderationKeys.detail(ref) : [...moderationKeys.all, 'detail', 'none'],
    queryFn: async () =>
      (
        await api.get<ApiResponse<ReportDetail>>(
          `/admin/reports/${ref?.targetType}/${ref?.targetId}`,
        )
      ).data.data,
    enabled: ref !== null,
  });
}

export function useAdminComments(filters: CommentFilters) {
  return useQuery({
    queryKey: moderationKeys.comments(filters),
    queryFn: async () =>
      (await api.get<ApiListResponse<CommentAdmin>>('/admin/comments', { params: filters })).data,
    placeholderData: keepPreviousData,
  });
}

/** Moderasyon işlemlerinden sonra kuyruk, rozet, ayrıntı ve yorum listesi birlikte tazelenir */
function useModerate<T, R>(fn: (input: T) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: moderationKeys.all }),
  });
}

const path = (ref: TargetRef, action: string) =>
  `/admin/reports/${ref.targetType}/${ref.targetId}/${action}`;

export function useHideTarget() {
  return useModerate(
    async ({ ref, reason }: { ref: TargetRef; reason: string }) =>
      (await api.post<ApiResponse<ReportDetail>>(path(ref, 'hide'), { reason })).data.data,
  );
}

export function useDismissReports() {
  return useModerate(
    async ({ ref, note }: { ref: TargetRef; note?: string }) =>
      (await api.post<ApiResponse<ReportDetail>>(path(ref, 'dismiss'), { note })).data.data,
  );
}

export function useRestoreTarget() {
  return useModerate(
    async (ref: TargetRef) =>
      (await api.post<ApiResponse<ReportDetail>>(path(ref, 'restore'))).data.data,
  );
}

export function useHideComment() {
  return useModerate(
    async ({ id, reason }: { id: string; reason: string }) =>
      (await api.post<ApiResponse<CommentAdmin>>(`/admin/comments/${id}/hide`, { reason })).data
        .data,
  );
}

export function useRestoreComment() {
  return useModerate(
    async (id: string) =>
      (await api.post<ApiResponse<CommentAdmin>>(`/admin/comments/${id}/restore`)).data.data,
  );
}
