import { AnnouncementEditorScreen } from '@/features/announcements/manage-editor';

/**
 * Duyuru yaz / düzenle — Sahibi: Üye 1 (yalnız yönetici). id = "new" ise yeni duyuru.
 * Herkese duyuru: birim yazılır, sabitlenebilir, bildirim herkese gider.
 */
export default function AnnouncementEditScreen() {
  return <AnnouncementEditorScreen mode="admin" />;
}
