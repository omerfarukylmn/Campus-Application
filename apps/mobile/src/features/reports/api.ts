import type { Schemas } from '@kampus/api-types';
import type { ApiResponse } from '@kampus/shared';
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
