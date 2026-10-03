/**
 * Anasayfa örnek verisi — Sahibi: Üye 1
 * Diğer modüllerin API'si hazır olunca her blok o modülün hook'uyla değişir ve bu dosyadan silinir:
 * menü → features/menu (Üye 5) · etkinlikler → features/events (Üye 3)
 * kampanyalar → features/campaigns (Üye 5) · duyurular → features/announcements (Üye 1)
 */
const img = (id: string, w: number, h: number) =>
  `https://images.unsplash.com/${id}?w=${w}&h=${h}&fit=crop&auto=format`;

export const todayMenu = {
  meal: 'lunch' as const,
  hours: '11:30–14:00',
  priceKurus: 4500,
  dish: 'Kuru fasulye',
};

export const nextEvent = { when: 'Bugün 19:00', place: 'Kongre Merkezi', title: 'Bahar Şenliği' };

export const upcomingEvents = [
  {
    id: 'e1',
    title: 'Bahar Şenliği Konseri',
    date: '22 Kas 2026, 19:00',
    place: 'Kongre ve Kültür Merkezi',
    tag: 'Konser',
    image: img('photo-1501281668745-f7f57925c3b4', 560, 440),
  },
  {
    id: 'e2',
    title: 'Yapay Zekâ Söyleşisi',
    date: '25 Kas 2026, 14:00',
    place: 'Mühendislik Fak. Amfi 2',
    tag: 'Söyleşi',
    image: img('photo-1540575467063-178a50c2df87', 560, 440),
  },
  {
    id: 'e3',
    title: 'Hazar Gölü Doğa Yürüyüşü',
    date: '29 Kas 2026, 08:30',
    place: 'Rektörlük önü buluşma',
    tag: 'Gezi',
    image: img('photo-1551632811-561732d1e306', 560, 440),
  },
];

export const deals = [
  {
    id: 'd1',
    brand: 'Kahve Durağı',
    badge: '%20 indirim',
    offer: 'Tüm sıcak içeceklerde öğrenci indirimi',
    where: 'Çarşı, Elazığ',
  },
  {
    id: 'd2',
    brand: 'Fırat Kırtasiye',
    badge: '0,75 TL',
    offer: 'Siyah-beyaz fotokopi, sayfa başı',
    where: 'Kampüs girişi',
  },
  {
    id: 'd3',
    brand: 'Harput Pide',
    badge: '45,00 TL',
    offer: 'İkinci pide öğrenciye indirimli',
    where: 'Harput Mah.',
  },
];

export const announcements = [
  {
    id: 'a1',
    kind: 'academic' as const,
    title: 'Final sınav programı yayımlandı',
    meta: 'Öğrenci İşleri · 2 saat önce',
  },
  {
    id: 'a2',
    kind: 'deadline' as const,
    title: 'Kayıt yenileme son gün 27 Kasım',
    meta: 'Rektörlük · Dün',
  },
  {
    id: 'a3',
    kind: 'transport' as const,
    title: 'Kampüs ringi sefer saatleri değişti',
    meta: 'Ulaşım · 20 Kas 2026',
  },
];

export const unreadNotifications = 3;
