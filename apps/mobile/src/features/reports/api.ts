import type { Schemas } from '@kampus/api-types';
import type { ApiResponse, ReportTargetType } from '@kampus/shared';
import { useMutation } from '@tanstack/react-query';
import { api } from '@/core/api/client';

/** Şikayet et — Sahibi: Üye 6 */
export type ReportInput = Schemas['CreateReportDto'];
type ReportReceipt = Schemas['ReportReceiptDto'];

export function useCreateReport() {
  return useMutation({
    mutationFn: async (input: ReportInput) =>
      (await api.post<ApiResponse<ReportReceipt>>('/reports', input)).data.data,
  });
}

/**
 * Moderatör ve yönetici: içeriği (yorum, cevap, ilan) gerekçeyle yayından kaldırır.
 * Gerekçe yazara bildirim olarak gider; açık şikayetler kapanır.
 */
export function useHideContent() {
  return useMutation({
    mutationFn: async ({
      targetType,
      targetId,
      reason,
    }: {
      targetType: ReportTargetType;
      targetId: string;
      reason: string;
    }) => {
      await api.post(`/admin/reports/${targetType}/${targetId}/hide`, { reason });
    },
  });
}
