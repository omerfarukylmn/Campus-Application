import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { AppText, type AppTextProps } from './app-text';

export interface CountUpProps extends Omit<AppTextProps, 'children'> {
  value: number;
  /** Ondalık basamak sayısı (puan için 1) */
  decimals?: number;
  prefix?: string;
  suffix?: string;
}

const DURATION = 600;
const format = (v: number, decimals: number) =>
  v.toLocaleString('tr-TR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

/** Rakam ilk görünüşte sıfırdan sayarak yükselir (600 ms). "Hareketi azalt" açıksa doğrudan son değer. */
export function CountUp({ value, decimals = 0, prefix = '', suffix = '', ...text }: CountUpProps) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    let raf = 0;
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled) return;
        if (reduce) {
          setShown(value);
          return;
        }
        const t0 = Date.now();
        const tick = () => {
          const k = Math.min(1, (Date.now() - t0) / DURATION);
          setShown(value * (1 - Math.pow(1 - k, 3)));
          if (k < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [value]);

  return (
    <AppText {...text} accessibilityLabel={`${prefix}${format(value, decimals)}${suffix}`}>
      {prefix}
      {format(shown, decimals)}
      {suffix}
    </AppText>
  );
}

export interface CountTextProps extends Omit<AppTextProps, 'children'> {
  /** İçindeki ilk sayı sayarak yükselir: "%20 indirim", "186 katılımcı", "4,5", "7.500 TL" */
  children: string;
}

const NUMBER = /\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/;

/** Metindeki ilk sayıyı CountUp ile gösterir; sayı yoksa düz metin yazar */
export function CountText({ children, ...text }: CountTextProps) {
  const m = NUMBER.exec(children);
  if (!m) return <AppText {...text}>{children}</AppText>;
  const raw = m[0];
  const decimals = raw.includes(',') ? (raw.split(',')[1]?.length ?? 0) : 0;
  return (
    <CountUp
      {...text}
      value={Number(raw.replaceAll('.', '').replace(',', '.'))}
      decimals={decimals}
      prefix={children.slice(0, m.index)}
      suffix={children.slice(m.index + raw.length)}
    />
  );
}
