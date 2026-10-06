import { useCallback, useState } from 'react';

/**
 * Çekip yenileme durumu — Sahibi: Üye 4
 * Yalnızca kullanıcı listeyi aşağı çektiğinde döner; arka plandaki yenilemeler göstergeyi açmaz.
 *   const refresh = usePullToRefresh(() => query.refetch());
 *   <FlatList refreshControl={<RefreshControl {...refresh} />} />
 */
export function usePullToRefresh(refetch: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    refetch().finally(() => setRefreshing(false));
  }, [refetch]);
  return { refreshing, onRefresh };
}
