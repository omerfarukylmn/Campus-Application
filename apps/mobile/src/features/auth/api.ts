import type { Schemas } from '@kampus/api-types';
import type { ApiResponse } from '@kampus/shared';
import { useMutation } from '@tanstack/react-query';
import { api } from '@/core/api/client';
import { ApiClientError } from '@/core/api/errors';
import { queryClient } from '@/core/api/query-client';
import { useAuthStore } from '@/core/auth/auth-store';
import { usePreferences } from '@/core/preferences';
import { unregisterPushDevice } from '@/features/notifications/push';

/**
 * Giriş, kayıt ve şifre işlemleri — Sahibi: Üye 2
 * Oturum açan istekler başarılı olunca oturumu kaydeder; kök yerleşim (Stack.Protected) kullanıcıyı
 * kendiliğinden uygulamaya geçirir, ekranların yönlendirme yapmasına gerek yoktur.
 */
export type Session = Schemas['SessionDto'];
export type CodeSent = Schemas['CodeSentDto'];
export type RegisterInput = Schemas['RegisterDto'];
export type LoginInput = Schemas['LoginDto'];
export type VerifyCodeInput = Schemas['VerifyCodeDto'];

function startSession(session: Session) {
  useAuthStore.getState().setSession(session);
  usePreferences.getState().setGuest(false);
}

const post = async <T>(url: string, body: unknown): Promise<T> =>
  (await api.post<ApiResponse<T>>(url, body)).data.data;

export function useLogin() {
  return useMutation({
    mutationFn: (input: LoginInput) => post<Session>('/auth/login', input),
    onSuccess: startSession,
  });
}

export function useRegister() {
  return useMutation({
    mutationFn: (input: RegisterInput) => post<CodeSent>('/auth/register', input),
  });
}

export function useVerifyEmail() {
  return useMutation({
    mutationFn: (input: VerifyCodeInput) => post<Session>('/auth/verify-email', input),
    onSuccess: startSession,
  });
}

export function useResendVerification() {
  return useMutation({
    mutationFn: (email: string) => post<CodeSent>('/auth/verify-email/resend', { email }),
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (email: string) => post<CodeSent>('/auth/password/forgot', { email }),
  });
}

export function useVerifyResetCode() {
  return useMutation({
    mutationFn: (input: VerifyCodeInput) =>
      post<Schemas['ResetTokenDto']>('/auth/password/verify-code', input),
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: async (input: Schemas['ResetPasswordDto']) => {
      await api.post('/auth/password/reset', input);
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (input: Schemas['ChangePasswordDto']) =>
      post<Schemas['TokensDto']>('/auth/password/change', input),
    onSuccess: ({ accessToken, refreshToken }) =>
      useAuthStore.getState().setTokens(accessToken, refreshToken),
  });
}

/**
 * Çıkış: bu telefonun bildirim kaydını siler, sunucudaki oturumu kapatmaya çalışır
 * (internet yoksa da çıkış yapılır), önbelleği temizler
 */
export async function signOut(): Promise<void> {
  await unregisterPushDevice();
  const { refreshToken } = useAuthStore.getState();
  if (refreshToken) {
    await api.post('/auth/logout', { refreshToken }).catch(() => undefined);
  }
  useAuthStore.getState().signOut();
  queryClient.clear();
}

/** API hata ayrıntısından bir alanı okur: detail<number>(error, 'remainingAttempts') */
export function errorDetail<T>(error: unknown, key: string): T | undefined {
  if (!(error instanceof ApiClientError)) return undefined;
  for (const item of error.details) {
    if (item && typeof item === 'object' && key in item) return (item as Record<string, T>)[key];
  }
  return undefined;
}

export function errorCode(error: unknown): string | undefined {
  return error instanceof ApiClientError ? error.code : undefined;
}

export function errorText(error: unknown): string | undefined {
  return error instanceof Error ? error.message : undefined;
}
