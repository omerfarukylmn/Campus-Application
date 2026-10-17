import { ManageAnnouncementsScreen } from '@/features/announcements/manage-list';

/**
 * Bölüm duyurularım — Sahibi: Üye 1 (personel)
 * Personelin kendi bölümüne yazdığı duyurular (taslaklar dahil).
 */
export default function MyAnnouncementsScreen() {
  return <ManageAnnouncementsScreen mode="staff" />;
}
