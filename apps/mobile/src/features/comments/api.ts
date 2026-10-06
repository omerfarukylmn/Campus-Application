import type { Schemas } from '@kampus/api-types';
import {
  type ApiListResponse,
  type ApiResponse,
  COMMENT_RULES,
  type CommentSort,
  type CommentTargetType,
} from '@kampus/shared';
import {
  type InfiniteData,
  type QueryKey,
  useInfiniteQuery,
  useMutation,
  useQuery,
} from '@tanstack/react-query';
import { api } from '@/core/api/client';
import { queryClient } from '@/core/api/query-client';

/** Ortak yorum ve puan — Sahibi: Üye 6 */
export type Comment = Schemas['CommentDto'];
export type CommentSummary = Schemas['CommentSummaryDto'];
export type MyComment = Schemas['MyCommentDto'];
type Helpful = Schemas['HelpfulDto'];

/** Yorumların bağlandığı kayıt: { type: 'EVENT', id } */
export interface CommentTargetRef {
  type: CommentTargetType;
  id: string;
}

export interface CommentInput {
  rating: number | null;
  body: string;
  tags: string[];
}

type Page<T> = ApiListResponse<T>;
const PAGE_SIZE = 20;

export const commentsKeys = {
  all: ['comments'] as const,
  /** Bir kayda ait her şey (özet, önizleme, liste): yazınca bu önek tazelenir */
  target: (t: CommentTargetRef) => [...commentsKeys.all, 'target', t.type, t.id] as const,
  summary: (t: CommentTargetRef) => [...commentsKeys.target(t), 'summary'] as const,
  preview: (t: CommentTargetRef) => [...commentsKeys.target(t), 'preview'] as const,
  list: (t: CommentTargetRef, order: CommentSort) =>
    [...commentsKeys.target(t), 'list', order] as const,
  mine: () => [...commentsKeys.all, 'mine'] as const,
};

const targetParams = (t: CommentTargetRef) => ({ targetType: t.type, targetId: t.id });

export function useCommentSummary(target: CommentTargetRef) {
  return useQuery({
    queryKey: commentsKeys.summary(target),
    queryFn: async () =>
      (
        await api.get<ApiResponse<CommentSummary>>('/comments/summary', {
          params: targetParams(target),
        })
      ).data.data,
  });
}

/** Detay ekranındaki ilk birkaç yorum (en yeni) */
export function usePreviewComments(target: CommentTargetRef) {
  return useQuery({
    queryKey: commentsKeys.preview(target),
    queryFn: async () =>
      (
        await api.get<Page<Comment>>('/comments', {
          params: { ...targetParams(target), limit: COMMENT_RULES.PREVIEW_LIMIT },
        })
      ).data,
  });
}

export function useComments(target: CommentTargetRef, order: CommentSort) {
  return useInfiniteQuery({
    queryKey: commentsKeys.list(target, order),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      (
        await api.get<Page<Comment>>('/comments', {
          params: { ...targetParams(target), order, page: pageParam, limit: PAGE_SIZE },
        })
      ).data,
    getNextPageParam: nextPage<Comment>,
    select: (data) => ({
      items: data.pages.flatMap((page) => page.data),
      total: data.pages[0]?.meta.total ?? 0,
    }),
  });
}

export function useMyComments(enabled = true) {
  return useInfiniteQuery({
    queryKey: commentsKeys.mine(),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) =>
      (
        await api.get<Page<MyComment>>('/comments/mine', {
          params: { page: pageParam, limit: PAGE_SIZE },
        })
      ).data,
    getNextPageParam: nextPage<MyComment>,
    select: (data) => ({
      items: data.pages.flatMap((page) => page.data),
      total: data.pages[0]?.meta.total ?? 0,
    }),
    enabled,
  });
}

function nextPage<T>(last: Page<T>) {
  return last.meta.page * last.meta.limit < last.meta.total ? last.meta.page + 1 : undefined;
}

function refreshTarget(target: CommentTargetRef) {
  void queryClient.invalidateQueries({ queryKey: commentsKeys.target(target) });
  void queryClient.invalidateQueries({ queryKey: commentsKeys.mine() });
}

/** Yaz (id yoksa) veya düzenle */
export function useSaveComment(target: CommentTargetRef) {
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: CommentInput }) =>
      id
        ? (await api.patch<ApiResponse<Comment>>(`/comments/${id}`, input)).data.data
        : (await api.post<ApiResponse<Comment>>('/comments', { ...targetParams(target), ...input }))
            .data.data,
    onSuccess: () => refreshTarget(target),
  });
}

export function useDeleteComment(target: CommentTargetRef) {
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/comments/${id}`);
    },
    onSuccess: () => refreshTarget(target),
  });
}

type CommentCache = Page<Comment> | InfiniteData<Page<Comment>> | undefined;

/** Önbellekteki bütün listelerde (önizleme + sıralamalar) tek yorumu günceller */
function patchComment(target: CommentTargetRef, id: string, patch: Partial<Comment>) {
  const update = (page: Page<Comment>): Page<Comment> => ({
    ...page,
    data: page.data.map((c) => (c.id === id ? { ...c, ...patch } : c)),
  });
  queryClient.setQueriesData<CommentCache>(
    { queryKey: commentsKeys.target(target) as QueryKey },
    (old) => {
      if (!old || !('data' in old || 'pages' in old)) return old;
      return 'pages' in old ? { ...old, pages: old.pages.map(update) } : update(old);
    },
  );
}

/** "Faydalı": ekranda hemen değişir, sunucunun sayısıyla düzeltilir */
export function useHelpful(target: CommentTargetRef) {
  return useMutation({
    mutationFn: async ({ comment, helpful }: { comment: Comment; helpful: boolean }) =>
      helpful
        ? (await api.post<ApiResponse<Helpful>>(`/comments/${comment.id}/helpful`)).data.data
        : (await api.delete<ApiResponse<Helpful>>(`/comments/${comment.id}/helpful`)).data.data,
    onMutate: ({ comment, helpful }) =>
      patchComment(target, comment.id, {
        helpful,
        helpfulCount: Math.max(0, comment.helpfulCount + (helpful ? 1 : -1)),
      }),
    onSuccess: (state, { comment }) => patchComment(target, comment.id, state),
    onError: (_error, { comment }) =>
      patchComment(target, comment.id, {
        helpful: comment.helpful,
        helpfulCount: comment.helpfulCount,
      }),
  });
}
