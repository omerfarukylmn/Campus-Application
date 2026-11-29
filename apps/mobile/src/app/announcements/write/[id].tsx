import { AnnouncementEditorScreen } from '@/features/announcements/manage-editor';

/**
 * Bölüm duyurusu yaz / düzenle — Sahibi: Üye 1 (personel). id = "new" ise yeni duyuru.
 * Duyuru yalnızca personelin bölümünün "Bölümüm" sekmesinde görünür; bildirim o bölüme gider.
 */
export default function StaffAnnouncementEditScreen() {
  return <AnnouncementEditorScreen mode="staff" />;
}
