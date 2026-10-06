import { useEffect, useState } from 'react';

const secondsUntil = (target: number) => Math.max(0, Math.ceil((target - Date.now()) / 1000));

/** Verilen ana kadar kalan saniye; her saniye güncellenir (kodu tekrar gönder sayacı) */
export function useCountdown(targetIso: string | undefined): number {
  const target = targetIso ? new Date(targetIso).getTime() : 0;
  const [left, setLeft] = useState(() => secondsUntil(target));
  const [prevTarget, setPrevTarget] = useState(target);
  if (target !== prevTarget) {
    setPrevTarget(target);
    setLeft(secondsUntil(target));
  }

  useEffect(() => {
    if (secondsUntil(target) === 0) return;
    const timer = setInterval(() => {
      const next = secondsUntil(target);
      setLeft(next);
      if (next === 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [target]);

  return left;
}

/** 42 → "0:42" */
export const formatSeconds = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
