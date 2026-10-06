import { useEffect, useState } from 'react';

/** Değer `delay` ms boyunca değişmezse güncellenir (yazdıkça her harfte istek atılmasın diye) */
export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
