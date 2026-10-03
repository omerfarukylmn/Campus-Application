import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Bell, Search, GraduationCap, Library, CalendarRange, Mail, Utensils, Bus, Megaphone, FileText, CalendarClock, ChevronRight } from 'lucide-react'
import { LargeTitle, IconButton, SearchBar, Card, ListRow, Skeleton, ErrorState, Badge, EventCard, type EventItem } from './m3'

const events: EventItem[] = [
  { title: 'Bahar Şenliği Konseri', date: '22 Kas 2026, 19:00', place: 'Kongre ve Kültür Merkezi', img: 'photo-1501281668745-f7f57925c3b4', tag: 'Konser' },
  { title: 'Yapay Zekâ Söyleşisi', date: '25 Kas 2026, 14:00', place: 'Mühendislik Fak. Amfi 2', img: 'photo-1540575467063-178a50c2df87', tag: 'Söyleşi' },
  { title: 'Hazar Gölü Doğa Yürüyüşü', date: '29 Kas 2026, 08:30', place: 'Rektörlük önü buluşma', img: 'photo-1551632811-561732d1e306', tag: 'Gezi' },
]
const links = [
  { label: 'OBS', icon: GraduationCap },
  { label: 'Kütüphane', icon: Library },
  { label: 'Akademik Takvim', icon: CalendarRange },
  { label: 'E-posta', icon: Mail },
  { label: 'Yemekhane', icon: Utensils },
  { label: 'Ulaşım', icon: Bus },
]
const deals = [
  { brand: 'Kahve Durağı', badge: '%20 indirim', offer: 'Tüm sıcak içeceklerde öğrenci indirimi', where: 'Çarşı, Elazığ' },
  { brand: 'Fırat Kırtasiye', badge: '0,75 TL', offer: 'Siyah-beyaz fotokopi, sayfa başı', where: 'Kampüs girişi' },
  { brand: 'Harput Pide', badge: '45,00 TL', offer: 'İkinci pide öğrenciye indirimli', where: 'Harput Mah.' },
]

/* Bölümler ilk açılışta 40 ms arayla, 12 px aşağıdan kayarak belirir */
function Section({ title, action = 'Tümü', i, children }: { title: string; action?: string; i: number; children: React.ReactNode }) {
  return (
    <section className="mt-8 m-enter" style={{ '--i': i } as CSSProperties}>
      <div className="pl-4 pr-1 mb-2 flex items-center justify-between">
        <h2 className="m-heading text-m-text">{title}</h2>
        {action && <button className="m-press h-12 px-3 rounded-full m-label text-m-primary">{action}</button>}
      </div>
      {children}
    </section>
  )
}

/* Zil: yeni bildirim gelince sayı artar → rozet büyüyüp oturur, zil bir kez sallanır */
function HeaderActions({ loading }: { loading?: boolean }) {
  const [count, setCount] = useState(3)
  return (
    <>
      <IconButton icon={Search} label="Ara" />
      <IconButton icon={Bell} label="Bildirimler" count={loading ? undefined : count} onClick={() => setCount((c) => (c >= 9 ? 1 : c + 1))} />
    </>
  )
}

/* Karşılama alanı: primaryContainer, 28 köşe */
function Welcome() {
  return (
    <div style={{ '--i': 0 } as CSSProperties} className="m-enter mx-4 rounded-[28px] bg-m-primary-container text-m-on-primary-container p-5">
      <p className="m-caption">Pazartesi, 23 Kasım</p>
      <h2 className="m-display mt-1">Merhaba, Ayşe</h2>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <button className="m-press m-press-98 m-press-flat min-w-0 rounded-[20px] bg-m-surface text-left p-3">
          <span className="flex items-center justify-between">
            <span className="w-9 h-9 rounded-full bg-m-surface-muted text-m-primary grid place-items-center"><Utensils size={18} /></span>
            <span className="m-small text-m-text-muted">11:30–14:00</span>
          </span>
          <span className="block m-small text-m-text-muted mt-3 truncate">Öğle · 45 TL</span>
          <span className="block m-label text-m-text truncate">Kuru fasulye</span>
        </button>
        <button className="m-press m-press-98 m-press-flat min-w-0 rounded-[20px] bg-m-surface text-left p-3">
          <span className="flex items-center justify-between">
            <span className="w-9 h-9 rounded-full bg-m-surface-muted text-m-primary grid place-items-center"><CalendarClock size={18} /></span>
            <span className="m-small text-m-text-muted">Bugün 19:00</span>
          </span>
          <span className="block m-small text-m-text-muted mt-3 truncate">Kongre Merkezi</span>
          <span className="block m-label text-m-text truncate">Bahar Şenliği</span>
        </button>
      </div>
    </div>
  )
}

function Ready() {
  return (
    <>
      <Welcome />
      <div style={{ '--i': 1 } as CSSProperties} className="m-enter px-4 mt-4"><SearchBar placeholder="Etkinlik, mekan, ilan ara" /></div>
      <Section i={2} title="Yaklaşan etkinlikler">
        <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 snap-x snap-mandatory scroll-px-4">
          {events.map((e) => <div key={e.title} className="snap-start shrink-0"><EventCard e={e} width={272} /></div>)}
        </div>
      </Section>
      <Section i={3} title="Önemli linkler" action="">
        <div className="px-4 grid grid-cols-3 gap-y-2">
          {links.map(({ label, icon: Icon }) => (
            <button key={label} className="min-h-[96px] m-press rounded-[20px] flex flex-col items-center justify-start gap-2 pt-2 px-1">
              <span className="w-14 h-14 rounded-full bg-m-surface-muted text-m-primary grid place-items-center"><Icon size={24} /></span>
              <span className="m-small text-m-text text-center">{label}</span>
            </button>
          ))}
        </div>
      </Section>
      <Section i={4} title="Kampanyalar">
        <div className="flex gap-3 overflow-x-auto no-scrollbar px-4">
          {deals.map((d) => (
            <Card key={d.brand} className="w-[264px] shrink-0 p-4 flex flex-col">
              <div className="flex items-center justify-between gap-2">
                <span className="m-label text-m-text truncate">{d.brand}</span>
                <Badge tone="tertiary">{d.badge}</Badge>
              </div>
              <p className="m-body text-m-text-muted mt-2 line-clamp-2 min-h-[44px]">{d.offer}</p>
              <span className="m-caption text-m-text-muted mt-3 flex items-center gap-1">{d.where}<ChevronRight size={16} className="ml-auto text-m-primary" /></span>
            </Card>
          ))}
        </div>
      </Section>
      <Section i={5} title="Duyurular">
        <Card className="mx-4 mb-8 overflow-hidden">
          <ListRow icon={Megaphone} title="Final sınav programı yayımlandı" subtitle="Öğrenci İşleri · 2 saat önce" />
          <ListRow icon={FileText} tone="warning" title="Kayıt yenileme son gün 27 Kasım" subtitle="Rektörlük · Dün" />
          <ListRow icon={Bus} tone="success" title="Kampüs ringi sefer saatleri değişti" subtitle="Ulaşım · 20 Kas 2026" last />
        </Card>
      </Section>
    </>
  )
}

function Loading() {
  return (
    <div aria-busy="true" aria-label="Yükleniyor">
      <div className="mx-4 rounded-[28px] bg-m-surface border border-m-border p-5">
        <Skeleton className="h-[18px] w-32" />
        <Skeleton className="h-[38px] w-56 mt-2" />
        <div className="mt-5 grid grid-cols-2 gap-2"><Skeleton className="h-[104px] rounded-[20px]" /><Skeleton className="h-[104px] rounded-[20px]" /></div>
      </div>
      <div className="px-4 mt-4"><Skeleton className="h-12" /></div>
      <div className="px-4 mt-8 h-12 flex items-center"><Skeleton className="h-6 w-48" /></div>
      <div className="flex gap-3 px-4 mt-2 overflow-hidden">
        {[0, 1].map((i) => <Skeleton key={i} className="w-[272px] h-[220px] shrink-0 rounded-[20px]" />)}
      </div>
      <div className="px-4 mt-8 h-12 flex items-center"><Skeleton className="h-6 w-36" /></div>
      <div className="px-4 mt-2 grid grid-cols-3 gap-y-4">
        {Array.from({ length: 6 }).map((_, i) => <div key={i} className="flex flex-col items-center gap-2"><Skeleton className="w-14 h-14 rounded-full" /><Skeleton className="h-3 w-16" /></div>)}
      </div>
    </div>
  )
}

type HomeState = 'ready' | 'loading' | 'error'
/* İçerik gelince iskelet 200 ms'de solar, içerik belirir */
export default function HomeScreen({ state = 'ready', onRetry }: { state?: HomeState; onRetry?: () => void }) {
  const prev = useRef(state)
  const [leaving, setLeaving] = useState<HomeState | null>(null)
  useEffect(() => {
    if (prev.current === state) return
    const was = prev.current
    prev.current = state
    if (was !== 'loading') return
    setLeaving(was)
    const t = setTimeout(() => setLeaving(null), 200)
    return () => clearTimeout(t)
  }, [state])
  return (
    <div className="pb-2">
      <LargeTitle title="Kampüs" right={<HeaderActions loading={state === 'loading'} />} />
      <div className="relative">
        {leaving === 'loading' && <div className="absolute inset-x-0 top-0 z-10 m-fade-out pointer-events-none"><Loading /></div>}
        <div key={state} className={leaving ? 'm-fade-in' : undefined}>
          {state === 'ready' && <Ready />}
          {state === 'loading' && <Loading />}
          {state === 'error' && (
            <>
              <Card className="mx-4"><ErrorState onRetry={onRetry} text="Anasayfa yüklenemedi. Bağlantını kontrol edip tekrar dene." /></Card>
              <div className="px-4 mt-4 flex items-center gap-2 m-caption text-m-text-muted"><Badge tone="neutral">Son güncelleme</Badge>23 Kas 2026, 08:12</div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
