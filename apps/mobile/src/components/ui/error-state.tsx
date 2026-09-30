import { useTranslation } from 'react-i18next';
import { EmptyState } from './empty-state';

export interface ErrorStateProps {
  /** API'den gelen Türkçe mesaj; yoksa genel mesaj gösterilir */
  message?: string;
  onRetry?: () => void;
}

/** Veri yüklenemediğinde gösterilir. useQuery'nin error ve refetch değerleriyle kullanın. */
export function ErrorState({ message, onRetry }: ErrorStateProps) {
  const { t } = useTranslation();
  return (
    <EmptyState
      title={t('common.errorTitle')}
      description={message ?? t('common.errorGeneric')}
      actionLabel={onRetry ? t('common.retry') : undefined}
      onAction={onRetry}
    />
  );
}
