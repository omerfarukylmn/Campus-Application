import { useJoinedEvents, useUpcomingEvents } from './api';

/** Karşılama kartındaki sıradaki etkinlik: katıldığın ilk etkinlik, yoksa ilk yaklaşan etkinlik */
export function useNextEvent(signedIn: boolean) {
  const joined = useJoinedEvents('upcoming', signedIn);
  const upcoming = useUpcomingEvents(6);
  const mine = joined.data?.items.find((event) => !event.cancelledAt);
  return mine ?? upcoming.data?.[0] ?? null;
}
