import { useState } from 'react'
import DesignSystem from './kampus/DesignSystem'

import HomeScreen from './kampus/Home'
import { Phone } from './kampus/m3'
import { Profile, EditProfile, Settings, GuestProfile } from './kampus/Profile'
import {
  EventsTab, EventDetail, EventDetailNoComments, Communities, CommunityProfile, EventForm, MyEvents, Attendees,
} from './kampus/Events'
import { MapTab, ToursList, TourDetail } from './kampus/Map'
import { Dining, DishReviews, Deals, DealDetail } from './kampus/Dining'
import { DormList, DormDetail, Reviews } from './kampus/Dorms'
import { AdsTab, AdDetail, AdForm, MyAds } from './kampus/Ads'
import { Notifications, Search, Announcements, AnnouncementDetail } from './kampus/Inbox'
import { Splash, Onboarding, Login, Register, Verify, ResetPassword } from './kampus/Auth'

const pages = ['Tasarım sistemi', 'Giriş akışı', 'Anasayfa', 'Harita', 'Etkinlikler', 'Yemekhane ve kampanyalar', 'Yurtlar', 'İlanlar', 'Bildirim ve arama', 'Profil'] as const

const authRows: [string, [string, React.ReactNode][]][] = [
  ['Açılış ve tanıtım', [
    ['Açılış (splash)', <Splash />],
    ['Tanıtım 1 — Etkinlikler', <Onboarding index={0} />],
    ['Tanıtım 2 — Harita', <Onboarding index={1} />],
    ['Tanıtım 3 — İlanlar + izinler', <Onboarding index={2} />],
  ]],
  ['Giriş', [
    ['Giriş — boş', <Login />],
    ['Giriş — hatalı alan', <Login state="error" />],
    ['Giriş — yükleniyor', <Login state="loading" />],
  ]],
  ['Kayıt', [
    ['Kayıt — dolduruluyor', <Register />],
    ['Kayıt — hatalı alanlar', <Register state="error" />],
    ['Kayıt — yükleniyor', <Register state="loading" />],
  ]],
  ['E-posta doğrulama', [
    ['Kod girişi — canlı geri sayım', <Verify />],
    ['Kod hatalı', <Verify state="error" />],
    ['Doğrulanıyor', <Verify state="loading" />],
  ]],
  ['Şifre sıfırlama', [
    ['E-posta iste', <ResetPassword />],
    ['Kod gönderiliyor', <ResetPassword step="loading" />],
    ['Yeni şifre — eşleşmiyor', <ResetPassword step="new" />],
    ['Tamamlandı', <ResetPassword step="done" />],
  ]],
]

const T = 'events'
const eventRows: [string, [string, React.ReactNode, string?][]][] = [
  ['Etkinlikler sekmesi', [
    ['Keşfet (filtre chip\'leri çalışır)', <EventsTab />, T],
    ['Katıldıklarım', <EventsTab initialTab="joined" />, T],
    ['Yükleniyor', <EventsTab state="loading" />, T],
    ['Boş — filtre sonucu yok', <EventsTab state="empty" />, T],
    ['Boş — Katıldıklarım', <EventsTab state="empty" initialTab="joined" />, T],
    ['Hata', <EventsTab state="error" />, T],
  ]],
  ['Etkinlik detayı', [
    ['Detay (“Katıl”a dokun)', <EventDetail />],
    ['Yükleniyor', <EventDetail state="loading" />],
    ['Boş — yorum yok', <EventDetailNoComments />],
    ['Hata', <EventDetail state="error" />],
  ]],
  ['Topluluklar', [
    ['Topluluk listesi', <Communities />],
    ['Yükleniyor', <Communities state="loading" />],
    ['Boş — arama sonucu yok', <Communities state="empty" />],
    ['Hata', <Communities state="error" />],
  ]],
  ['Topluluk profili', [
    ['Profil (“Takip et” / sekmeler)', <CommunityProfile />],
    ['Yükleniyor', <CommunityProfile state="loading" />],
    ['Boş — yaklaşan etkinlik yok', <CommunityProfile state="empty" />],
    ['Hata', <CommunityProfile state="error" />],
  ]],
  ['Yönetici — etkinlik oluştur / düzenle', [
    ['Yönetici görünümü', <CommunityProfile admin />],
    ['Etkinliklerimiz — onay rozetleri', <MyEvents />],
    ['Oluştur — Taslak', <EventForm />],
    ['Hatalı alan', <EventForm error />],
    ['Onaya gönderiliyor', <EventForm status="draft" submitting error={false} />],
    ['Onay bekliyor', <EventForm status="pending" />],
    ['Reddedildi — gerekçe', <EventForm status="rejected" />],
    ['Onaylandı', <EventForm status="approved" />],
  ]],
  ['Katılımcı listesi', [
    ['Katılımcılar', <Attendees />],
    ['Yükleniyor', <Attendees state="loading" />],
    ['Boş', <Attendees state="empty" />],
    ['Hata', <Attendees state="error" />],
  ]],
]

const diningRows: [string, [string, React.ReactNode][]][] = [
  ['Yemekhane', [
    ['Günlük (gün seçiciye dokun)', <Dining />],
    ['Haftalık', <Dining initialView="week" />],
    ['Yükleniyor', <Dining state="loading" />],
    ['Boş — yemekhane kapalı', <Dining state="empty" />],
    ['Hata', <Dining state="error" />],
  ]],
  ['Yemek puanı ve yorumlar', [
    ['Yorumlar (yıldızlara dokun)', <DishReviews />],
    ['Yükleniyor', <DishReviews state="loading" />],
    ['Boş — henüz yorum yok', <DishReviews state="empty" />],
    ['Hata', <DishReviews state="error" />],
  ]],
  ['Kampanyalar', [
    ['Liste (kategori chip\'leri çalışır)', <Deals />],
    ['Yükleniyor', <Deals state="loading" />],
    ['Boş', <Deals state="empty" />],
    ['Hata', <Deals state="error" />],
  ]],
  ['Kampanya detayı', [
    ['QR kod', <DealDetail />],
    ['İndirim kodu', <DealDetail initialMode="code" />],
    ['Yükleniyor', <DealDetail state="loading" />],
    ['Boş — kampanya sona erdi', <DealDetail state="empty" />],
    ['Hata', <DealDetail state="error" />],
  ]],
]

const dormRows: [string, [string, React.ReactNode][]][] = [
  ['Yurtlar listesi', [
    ['Liste (tür ve fiyat filtresi çalışır)', <DormList />],
    ['Harita görünümü (işaretlere dokun)', <DormList initialView="map" />],
    ['Yükleniyor', <DormList state="loading" />],
    ['Boş — filtre sonucu yok', <DormList state="empty" />],
    ['Hata', <DormList state="error" />],
  ]],
  ['Yurt detayı', [
    ['Detay (galeriyi kaydır)', <DormDetail />],
    ['Yükleniyor', <DormDetail state="loading" />],
    ['Hata', <DormDetail state="error" />],
  ]],
  ['Ortak yorum bölümü', [
    ['Yorumlar (Yorum yaz / Şikayet et)', <Reviews />],
    ['Yükleniyor', <Reviews state="loading" />],
    ['Boş — henüz yorum yok', <Reviews state="empty" />],
    ['Hata', <Reviews state="error" />],
    ['Yorum yaz — alt sayfa', <Reviews sheet="write" />],
  ]],
  ['Şikayet et — alt sayfa', [
    ['Neden seçildi', <Reviews sheet="report" />],
    ['Neden seçilmedi — hata', <Reviews sheet="report-error" />],
    ['Gönderiliyor', <Reviews sheet="report-sending" />],
    ['Gönderildi', <Reviews sheet="report-sent" />],
    ['Yorum gönderiliyor', <Reviews sheet="write-sending" />],
  ]],
]

const A = 'ads'
const adRows: [string, [string, React.ReactNode, string?][]][] = [
  ['İlanlar sekmesi', [
    ['Eşya (sekmelere dokun)', <AdsTab />, A],
    ['Ev arkadaşı', <AdsTab initialTab="roommate" />, A],
    ['Kayıp eşya', <AdsTab initialTab="lost" />, A],
    ['Yükleniyor', <AdsTab state="loading" />, A],
    ['Boş', <AdsTab state="empty" />, A],
    ['Hata', <AdsTab state="error" />, A],
    ['Misafir — İlan ver alt sayfası', <AdsTab guest />, A],
  ]],
  ['İlan detayı', [
    ['WhatsApp tercihi (fotoğrafı kaydır)', <AdDetail />],
    ['Telefon tercihi', <AdDetail contact="phone" />],
    ['E-posta tercihi', <AdDetail contact="mail" />],
    ['Şikayet et — alt sayfa', <AdDetail report />],
    ['Yükleniyor', <AdDetail state="loading" />],
    ['Boş — ilan kaldırıldı', <AdDetail state="empty" />],
    ['Hata', <AdDetail state="error" />],
  ]],
  ['İlan ver', [
    ['Form (tür ve iletişim seçilebilir)', <AdForm />],
    ['5/5 fotoğraf — sınır', <AdForm full />],
    ['Hatalı alanlar', <AdForm error />],
    ['Yayınlanıyor', <AdForm submitting />],
  ]],
  ['İlanlarım', [
    ['Aktif ilanlar', <MyAds />],
    ['Kapanmış ilanlar', <MyAds initialTab="closed" />],
    ['Satıldı — onay', <MyAds confirm />],
    ['Yükleniyor', <MyAds state="loading" />],
    ['Boş', <MyAds state="empty" />],
    ['Hata', <MyAds state="error" />],
  ]],
]

const inboxRows: [string, [string, React.ReactNode][]][] = [
  ['Bildirimler', [
    ['Gruplu liste (satıra / “Tümünü okundu”ya dokun)', <Notifications />],
    ['Yükleniyor', <Notifications state="loading" />],
    ['Boş', <Notifications state="empty" />],
    ['Hata', <Notifications state="error" />],
  ]],
  ['Arama', [
    ['Son aramalar (yazmayı dene)', <Search />],
    ['Sonuçlar — türe göre gruplu', <Search initialQuery="yazılım" />],
    ['Sonuç yok', <Search initialQuery="kuantum" />],
    ['Yükleniyor', <Search initialQuery="yazılım" state="loading" />],
    ['Hata', <Search initialQuery="yazılım" state="error" />],
  ]],
  ['Duyurular', [
    ['Liste (kategori chip\'leri çalışır)', <Announcements />],
    ['Yükleniyor', <Announcements state="loading" />],
    ['Boş', <Announcements state="empty" />],
    ['Hata', <Announcements state="error" />],
  ]],
  ['Duyuru detayı', [
    ['Detay', <AnnouncementDetail />],
    ['Yükleniyor', <AnnouncementDetail state="loading" />],
    ['Boş — kaldırıldı', <AnnouncementDetail state="empty" />],
    ['Hata', <AnnouncementDetail state="error" />],
  ]],
]

export default function App() {
  const [page, setPage] = useState<(typeof pages)[number]>('Anasayfa')
  const [errState, setErrState] = useState<'error' | 'loading' | 'ready'>('error')

  const retry = () => {
    setErrState('loading')
    setTimeout(() => setErrState('ready'), 1400)
  }

  return (
    <div className="min-h-screen bg-[#E9EAEE] font-sans">
      <div className="sticky top-0 z-10 bg-[#E9EAEE]/90 backdrop-blur px-10 py-4 flex items-center gap-6">
        <span className="text-[13px] font-semibold text-neutral-500 uppercase tracking-[0.12em]">Kampüs · Sayfalar</span>
        <div className="flex gap-1 p-1 rounded-full bg-white ring-1 ring-black/5">
          {pages.map((p) => (
            <button
              key={p}
              onClick={() => setPage(p)}
              className={`h-9 px-4 rounded-full text-[14px] font-semibold transition ${page === p ? 'bg-[#12151A] text-white' : 'text-neutral-600'}`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <main className="px-10 pb-16 pt-4 overflow-x-auto">
        {page === 'Tasarım sistemi' ? (
          <DesignSystem />
        ) : page === 'Profil' ? (
          <div className="flex gap-10 w-max">
            <Phone label="Profil" activeTab="profile"><Profile /></Phone>
            <Phone label="Profil — koyu tema" activeTab="profile" dark><Profile /></Phone>
            <Phone label="Profili düzenle (ilgi alanlarına dokun)" tabs={false}><EditProfile /></Phone>
            <Phone label="Ayarlar (anahtarlar ve tema çalışır)" tabs={false}><Settings /></Phone>
            <Phone label="Hesabı sil — onay penceresi" tabs={false}><Settings confirmDelete /></Phone>
            <Phone label="Misafir kullanıcı" activeTab="profile"><GuestProfile /></Phone>
          </div>
        ) : page === 'Harita' ? (
          <div className="flex gap-10 w-max">
            <Phone label="Harita (katman chip'leri ve işaretler çalışır)" activeTab="map"><MapTab /></Phone>
            <Phone label="Harita — Fakülteler katmanı / koyu tema" activeTab="map" dark><MapTab initialLayer="fac" /></Phone>
            <Phone label="Mekan detayı — alt sayfa" activeTab="map"><MapTab initialPlace={4} /></Phone>
            <Phone label="Harita — yükleniyor" activeTab="map"><MapTab state="loading" /></Phone>
            <Phone label="Harita — hata" activeTab="map"><MapTab state="error" /></Phone>
            <Phone label="Harita — konum izni verilmedi" activeTab="map"><MapTab state="denied" /></Phone>
            <Phone label="Turlar listesi" tabs={false}><ToursList /></Phone>
            <Phone label="Tur detayı (duraklara dokun)" tabs={false}><TourDetail /></Phone>
          </div>
        ) : page === 'Bildirim ve arama' ? (
          <div className="flex flex-col gap-14 w-max">
            {inboxRows.map(([title, screens]) => (
              <section key={title}>
                <h2 className="text-[18px] font-semibold text-[#12151A] mb-5">{title}</h2>
                <div className="flex gap-10">
                  {screens.map(([label, node]) => (
                    <Phone key={label} label={label} tabs={false}>{node}</Phone>
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : page === 'Yurtlar' ? (
          <div className="flex flex-col gap-14 w-max">
            {dormRows.map(([title, screens]) => (
              <section key={title}>
                <h2 className="text-[18px] font-semibold text-[#12151A] mb-5">{title}</h2>
                <div className="flex gap-10">
                  {screens.map(([label, node]) => (
                    <Phone key={label} label={label} tabs={false}>{node}</Phone>
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : page === 'Yemekhane ve kampanyalar' ? (
          <div className="flex flex-col gap-14 w-max">
            {diningRows.map(([title, screens]) => (
              <section key={title}>
                <h2 className="text-[18px] font-semibold text-[#12151A] mb-5">{title}</h2>
                <div className="flex gap-10">
                  {screens.map(([label, node]) => (
                    <Phone key={label} label={label} tabs={false}>{node}</Phone>
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : page === 'İlanlar' ? (
          <div className="flex flex-col gap-14 w-max">
            {adRows.map(([title, screens]) => (
              <section key={title}>
                <h2 className="text-[18px] font-semibold text-[#12151A] mb-5">{title}</h2>
                <div className="flex gap-10">
                  {screens.map(([label, node, tab]) => (
                    <Phone key={label} label={label} tabs={!!tab} activeTab={tab}>{node}</Phone>
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : page === 'Etkinlikler' ? (
          <div className="flex flex-col gap-14 w-max">
            {eventRows.map(([title, screens]) => (
              <section key={title}>
                <h2 className="text-[18px] font-semibold text-[#12151A] mb-5">{title}</h2>
                <div className="flex gap-10">
                  {screens.map(([label, node, tab]) => (
                    <Phone key={label} label={label} tabs={!!tab} activeTab={tab}>{node}</Phone>
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : page === 'Giriş akışı' ? (
          <div className="flex flex-col gap-14 w-max">
            {authRows.map(([title, screens]) => (
              <section key={title}>
                <h2 className="text-[18px] font-semibold text-[#12151A] mb-5">{title}</h2>
                <div className="flex gap-10">
                  {screens.map(([label, node]) => (
                    <Phone key={label} label={label} tabs={false} splash={label.startsWith('Açılış')}>{node}</Phone>
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="flex gap-10 w-max">
            <Phone label="Anasayfa — açık tema"><HomeScreen /></Phone>
            <Phone label="Yükleniyor (skeleton)"><HomeScreen state="loading" /></Phone>
            <Phone label="Hata — “Tekrar dene”e dokun">
              <HomeScreen state={errState} onRetry={retry} />
            </Phone>
            <Phone label="Anasayfa — koyu tema" dark><HomeScreen /></Phone>
          </div>
        )}
      </main>
    </div>
  )
}
