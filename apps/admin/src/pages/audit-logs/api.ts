import type { Schemas } from '@kampus/api-types';
import type { ApiListResponse } from '@kampus/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '../../core/api-client';

/** İşlem kayıtları — Sahibi: Üye 2 */
export type AuditLog = Schemas['AuditLogDto'];

export interface AuditFilters {
  page: number;
  limit: number;
  action?: string;
  targetType?: string;
}

export function useAuditLogs(filters: AuditFilters) {
  return useQuery({
    queryKey: ['admin', 'audit-logs', 'list', filters],
    queryFn: async () =>
      (await api.get<ApiListResponse<AuditLog>>('/admin/audit-logs', { params: filters })).data,
    placeholderData: keepPreviousData,
  });
}
