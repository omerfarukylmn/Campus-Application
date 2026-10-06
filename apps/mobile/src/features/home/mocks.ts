/**
 * Anasayfa örnek verisi — Sahibi: Üye 1
 * Diğer modüllerin API'si hazır olunca her blok o modülün hook'uyla değişir ve bu dosyadan silinir:
 * menü → features/menu (Üye 5) · kampanyalar → features/campaigns (Üye 5).
 * Duyurular, etkinlikler ve bildirim sayısı artık gerçek veriden gelir.
 */
export const todayMenu = {
  meal: 'lunch' as const,
  hours: '11:30–14:00',
  priceKurus: 4500,
  dish: 'Kuru fasulye',
};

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
