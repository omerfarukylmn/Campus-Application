import { Check } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Button, type ButtonVariant } from './button';

export interface ActionButtonProps {
  label: string;
  /** İşlem bitince gösterilecek yazı, ör. "Katılıyorsun" */
  successLabel: string;
  /** Asıl işlem (API çağrısı). Hata fırlatırsa buton eski haline döner. */
  onAction: () => Promise<unknown>;
  /** Başarıdan sonra tonal "tamamlandı" halinde kalsın mı (ör. Katıl → Katılıyorsun ✓) */
  persist?: boolean;
  /** persist açıkken tamamlandı haline tekrar dokunulunca (ör. katılımı geri al) */
  onUndo?: () => void;
  variant?: ButtonVariant;
  icon?: LucideIcon;
  fullWidth?: boolean;
}

const SUCCESS_MS = 1200;

/** Dokun → yükleniyor → tik + success (1,2 sn) → eski hal veya kalıcı "tamamlandı" hali */
export function ActionButton({
  label,
  successLabel,
  onAction,
  persist = false,
  onUndo,
  variant,
  icon,
  fullWidth,
}: ActionButtonProps) {
  const [phase, setPhase] = useState<'idle' | 'loading' | 'success' | 'done'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const alive = useRef(true);

  useEffect(
    () => () => {
      alive.current = false;
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const run = async () => {
    if (phase === 'done') {
      setPhase('idle');
      onUndo?.();
      return;
    }
    if (phase !== 'idle') return;
    setPhase('loading');
    try {
      await onAction();
      if (!alive.current) return;
      setPhase('success');
      timer.current = setTimeout(() => {
        if (alive.current) setPhase(persist ? 'done' : 'idle');
      }, SUCCESS_MS);
    } catch {
      if (alive.current) setPhase('idle');
    }
  };

  if (phase === 'done') {
    return (
      <Button
        label={successLabel}
        icon={Check}
        variant="tonal"
        onPress={run}
        fullWidth={fullWidth}
      />
    );
  }
  return (
    <Button
      label={label}
      icon={icon}
      variant={variant}
      loading={phase === 'loading'}
      success={phase === 'success'}
      successLabel={successLabel}
      onPress={run}
      fullWidth={fullWidth}
    />
  );
}
