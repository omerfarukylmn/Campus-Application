import { ManageAnnouncementsScreen } from '@/features/announcements/manage-list';

/**
 * Duyuru yönetimi — Sahibi: Üye 1 (yalnız yönetici)
 * Bütün duyurular (taslak, zamanlanmış, yayında; personelin bölüm duyuruları dahil); sabitlenebilir.
 */
export default function AdminAnnouncementsScreen() {
  return <ManageAnnouncementsScreen mode="admin" />;
}
