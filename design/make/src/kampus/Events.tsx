import { useState, type ReactNode } from 'react'
import {
  ChevronLeft, CalendarClock, MapPin, Users, Share2, CalendarPlus, Check, CalendarX2, Search, ChevronRight, Plus,
  MoreHorizontal, Pencil, Info, Download, UsersRound, MessageSquare, SearchX,
} from 'lucide-react'
import {
  Avatar, Badge, Button, Card, Chip, CommentRow, EmptyState, ErrorState, IconButton, MiniMap, PhotoUploader,
  SearchBar, Skeleton, TextField, TopBar, Tabs, FilterChips, EventCard, StatusBadge, ActionButton, Snackbar, FadeSwap,
  type DataState, type ApprovalStatus, type EventItem,
} from './m3'

const img = (id: string, w = 720, h = 400) => `https://images.unsplash.com/${id}?w=${w}&h=${h}&fit=crop&auto=format`

/* ---------- Data ---------- */
const events: EventItem[] = [
  { id: 1, title: 'Bahar Şenliği Konseri', club: 'Müzik Topluluğu', date: '22 Kas 2026, 19:00', place: 'Kongre ve Kültür Merkezi', going: 412, cat: 'Konser', img: 'photo-1501281668745-f7f57925c3b4' },
  { id: 2, title: 'Yapay Zekâ ve Kariyer Söyleşisi', club: 'IEEE Fırat', date: '25 Kas 2026, 14:00', place: 'Mühendislik Fak. Amfi 2', going: 186, cat: 'Söyleşi', img: 'photo-1540575467063-178a50c2df87' },
  { id: 3, title: 'Hazar Gölü Doğa Yürüyüşü', club: 'Dağcılık Kulübü', date: '29 Kas 2026, 08:30', place: 'Rektörlük önü buluşma', going: 54, cat: 'Gezi', img: 'photo-1551632811-561732d1e306' },
  { id: 4, title: 'Kampüs Satranç Turnuvası', club: 'Satranç Kulübü', date: '3 Ara 2026, 10:00', place: 'Merkez Kütüphane Salon B', going: 38, cat: 'Spor', img: 'photo-1529699211952-734e80c4d42b' },
]
const clubs = [
  { name: 'IEEE Fırat', cat: 'Teknoloji', members: 640, initials: 'IE', tone: 'bg-m-primary-container text-m-primary' },
  { name: 'Müzik Topluluğu', cat: 'Sanat', members: 512, initials: 'MT', tone: 'bg-m-warning-container text-m-warning' },
  { name: 'Dağcılık Kulübü', cat: 'Doğa ve spor', members: 298, initials: 'DK', tone: 'bg-m-success-container text-m-success' },
  { name: 'Tiyatro Topluluğu', cat: 'Sanat', members: 174, initials: 'TT', tone: 'bg-m-danger-container text-m-danger' },
  { name: 'Satranç Kulübü', cat: 'Zekâ oyunları', members: 121, initials: 'SK', tone: 'bg-m-surface-muted text-m-text' },
]

function CardSkeletons({ n = 2 }: { n?: number }) {
  return (
    <div className="px-4 flex flex-col gap-3" aria-busy="true">
      {Array.from({ length: n }).map((_, i) => (
        <Card key={i} className="overflow-hidden">
          <Skeleton className="h-[150px] rounded-none" />
          <div className="p-4 flex flex-col gap-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-5 w-4/5" /><Skeleton className="h-4 w-3/5" /><Skeleton className="h-4 w-2/3" /></div>
        </Card>
      ))}
    </div>
  )
}

function RowSkeletons({ n = 5 }: { n?: number }) {
  return (
    <Card className="mx-4" >
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className={`h-[72px] px-4 flex items-center gap-3 ${i < n - 1 ? 'border-b border-m-border' : ''}`}>
          <Skeleton className="w-11 h-11 rounded-full" />
          <div className="flex-1 flex flex-col gap-2"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-3 w-1/3" /></div>
        </div>
      ))}
    </Card>
  )
}

/* ---------- Etkinlikler sekmesi ---------- */
export function EventsTab({ state = 'ready', initialTab = 'all' }: { state?: DataState; initialTab?: 'all' | 'joined' }) {
  const [tab, setTab] = useState(initialTab)
  const [cat, setCat] = useState(0)
  const cats = ['Tümü', 'Konser', 'Söyleşi', 'Spor', 'Gezi', 'Atölye', 'Tiyatro']
  const list = tab === 'joined' ? events.slice(0, 2) : events.filter((e) => !cat || e.cat === cats[cat])
  return (
    <div className="pb-6">
      <div className="h-14 pl-4 pr-1 flex items-center justify-between">
        <h1 className="m-title text-m-text">Etkinlikler</h1>
        <div className="flex"><IconButton icon={Search} label="Ara" /><IconButton icon={UsersRound} label="Topluluklar" /></div>
      </div>
      <div className="mt-1"><Tabs items={[['all', 'Keşfet'], ['joined', 'Katıldıklarım']]} value={tab} onChange={setTab} /></div>
      {tab === 'all' && (
        <div className="mt-4 flex flex-col gap-2">
          <FilterChips items={cats} value={cat} onChange={setCat} />
          <FilterChips items={['Bugün', 'Bu hafta', 'Bu ay', 'Hafta sonu']} initial={1} />
        </div>
      )}
      <div className="mt-4">
        {state === 'loading' && <CardSkeletons />}
        {state === 'error' && <Card className="mx-4"><ErrorState compact /></Card>}
        {state === 'empty' &&
          (tab === 'joined' ? (
            <EmptyState icon={CalendarX2} title="Henüz bir etkinliğe katılmadın" text="Keşfet sekmesinden ilgini çeken etkinliklere katıl, burada listelensin." action="Etkinlikleri keşfet" />
          ) : (
            <EmptyState icon={SearchX} title="Bu filtrelere uygun etkinlik yok" text="Farklı bir kategori veya tarih aralığı seçmeyi dene." action="Filtreleri temizle" />
          ))}
        {state === 'ready' && (
          /* Filtre/sekme değişince liste solar, yenisi sırayla gelir */
          <FadeSwap value={`${tab}-${cat}`}>
            {() => list.length ? (
              <div className="px-4 flex flex-col gap-3 m-stagger">
                {tab === 'joined' && <div className="m-caption font-semibold text-m-text-muted uppercase tracking-wider">Yaklaşan · 2</div>}
                {list.map((e) => <EventCard key={e.id} e={e} joined={tab === 'joined'} />)}
              </div>
            ) : (
              <EmptyState icon={SearchX} title="Bu filtrelere uygun etkinlik yok" text="Farklı bir kategori veya tarih aralığı seçmeyi dene." action="Filtreleri temizle" />
            )}
          </FadeSwap>
        )}
      </div>
    </div>
  )
}

/* ---------- Etkinlik detayı ---------- */
export function EventDetail({ state = 'ready' }: { state?: DataState }) {
  const [toast, setToast] = useState(0)
  const e = events[1]
  if (state === 'loading')
    return (
      <div aria-busy="true">
        <Skeleton className="h-[260px] rounded-none" />
        <div className="p-4 flex flex-col gap-3"><Skeleton className="h-4 w-28" /><Skeleton className="h-7 w-4/5" /><Skeleton className="h-16 w-full rounded-[20px]" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-5/6" /><Skeleton className="h-4 w-2/3" /><Skeleton className="h-[170px] w-full rounded-[20px] mt-2" /></div>
      </div>
    )
  if (state === 'error')
    return (<><TopBar title="Etkinlik" /><div className="pt-16"><ErrorState /></div></>)
  return (
    <div className="relative min-h-full">
      <div className="relative h-[260px] bg-m-surface-muted">
        <img src={img(e.img, 800, 520)} alt={e.title} className="w-full h-full object-cover" />
        <div className="absolute inset-x-0 top-0 p-2 flex justify-between">
          <IconButton icon={ChevronLeft} label="Geri" tone="surface" />
          <IconButton icon={Share2} label="Paylaş" tone="surface" />
        </div>
      </div>
      <div className="px-4 pt-4 pb-6">
        <div className="flex items-center gap-2"><Badge>{e.cat}</Badge><span className="m-caption text-m-text-muted">Ücretsiz · Kontenjan 250</span></div>
        <h1 className="m-title text-m-text mt-3">{e.title}</h1>
        <div className="mt-3 flex items-center gap-3">
          <span className="w-10 h-10 rounded-full bg-m-primary-container text-m-on-primary-container grid place-items-center m-label">IE</span>
          <div className="flex-1"><div className="m-label text-m-text">{e.club}</div><div className="m-caption text-m-text-muted">640 üye</div></div>
          <Button variant="secondary">Takip et</Button>
        </div>
        <Card className="mt-5 divide-y divide-m-border">
          {[[CalendarClock, e.date, 'Yaklaşık 2 saat'], [Users, `${e.going} katılımcı`, '64 boş yer kaldı']].map(([I, a, b]) => {
            const Icon = I as typeof MapPin
            return (
              <div key={a as string} className="min-h-[60px] px-4 flex items-center gap-3">
                <Icon size={20} className="text-m-primary" />
                <div><div className="m-label text-m-text">{a as string}</div><div className="m-caption text-m-text-muted">{b as string}</div></div>
              </div>
            )
          })}
        </Card>
        <h2 className="m-heading text-m-text mt-6">Açıklama</h2>
        <p className="m-body text-m-text-muted mt-2">
          Yapay zekâ alanında çalışan mezunlarımız sektördeki ilk yıllarını, staj süreçlerini ve öğrencilerin şimdiden neler yapabileceğini anlatıyor. Söyleşi sonunda soru-cevap ve çay ikramı var.
        </p>
        <h2 className="m-heading text-m-text mt-6 mb-3">Konum</h2>
        <MiniMap place={e.place} distance="350 m" />
        <div className="mt-6 flex items-center justify-between">
          <h2 className="m-heading text-m-text">Yorumlar <span className="text-m-text-muted font-normal">· 14</span></h2>
          <Button variant="text">Tümü</Button>
        </div>
        <div className="divide-y divide-m-border">
          <CommentRow name="Zeynep Kara" time="3 sa önce" rating={5} text="Geçen yılki söyleşi çok verimliydi, bu yıl da kesin geliyorum." />
          <CommentRow name="Mert Aydın" time="Dün" rating={4} text="Amfi 2 çabuk doluyor, erken gelmenizi öneririm." />
        </div>
      </div>
      <div className="sticky bottom-0 bg-m-surface border-t border-m-border px-4 pt-3 pb-[34px] flex gap-2">
        {toast > 0 && <div className="absolute inset-x-4 bottom-full mb-3"><Snackbar key={toast} text="Etkinliğe katıldın. Hatırlatma 1 gün önce gelecek." action="Tamam" /></div>}
        <Button variant="secondary"><CalendarPlus size={18} />Takvime ekle</Button>
        <div className="flex-1">
          <ActionButton full persist successLabel="Katılıyorsun" onDone={() => setToast((n) => n + 1)}>Katıl</ActionButton>
        </div>
      </div>
    </div>
  )
}

export function EventDetailNoComments() {
  return (
    <>
      <TopBar title="Yorumlar" />
      <div className="pt-12"><EmptyState icon={MessageSquare} title="Henüz yorum yok" text="Etkinliğe katıldıysan deneyimini paylaşan ilk kişi ol." action="Yorum yaz" /></div>
    </>
  )
}

/* ---------- Topluluklar ---------- */
export function Communities({ state = 'ready' }: { state?: DataState }) {
  return (
    <div className="pb-6">
      <TopBar title="Topluluklar" />
      <div className="px-4 mt-4"><SearchBar placeholder="Topluluk ara" /></div>
      <div className="mt-3"><FilterChips items={['Tümü', 'Takip ettiklerim', 'Teknoloji', 'Sanat', 'Spor']} /></div>
      <div className="mt-4">
        {state === 'loading' && <RowSkeletons />}
        {state === 'error' && <Card className="mx-4"><ErrorState compact /></Card>}
        {state === 'empty' && <EmptyState icon={SearchX} title="“robotik” için sonuç yok" text="Aradığın topluluk henüz Kampüs'te değil. Topluluk yöneticisiysen başvurabilirsin." action="Topluluk başvurusu" />}
        {state === 'ready' && (
          <Card className="mx-4 m-stagger">
            {clubs.map((c, i) => (
              <div key={c.name} className={`min-h-[72px] px-4 flex items-center gap-3 ${i < clubs.length - 1 ? 'border-b border-m-border' : ''}`}>
                <span className={`w-11 h-11 rounded-full grid place-items-center m-label shrink-0 ${c.tone}`}>{c.initials}</span>
                <div className="flex-1 min-w-0">
                  <div className="m-label text-m-text truncate">{c.name}</div>
                  <div className="m-caption text-m-text-muted">{c.cat} · {c.members} üye</div>
                </div>
                {i === 0 ? <Badge tone="success">Takiptesin</Badge> : <ChevronRight size={20} className="text-m-text-muted" />}
              </div>
            ))}
          </Card>
        )}
      </div>
    </div>
  )
}

export function CommunityProfile({ state = 'ready', admin }: { state?: DataState; admin?: boolean }) {
  const [follow, setFollow] = useState(false)
  const [tab, setTab] = useState<'up' | 'past'>('up')
  return (
    <div className="pb-6">
      <TopBar title="Topluluk" right={MoreHorizontal} />
      {state === 'loading' ? (
        <div className="p-4 flex flex-col items-center gap-3" aria-busy="true">
          <Skeleton className="w-20 h-20 rounded-full" /><Skeleton className="h-6 w-40" /><Skeleton className="h-4 w-56" /><Skeleton className="h-12 w-full rounded-[12px]" />
          <div className="w-full mt-2"><CardSkeletons n={1} /></div>
        </div>
      ) : state === 'error' ? (
        <div className="pt-16"><ErrorState /></div>
      ) : (
        <>
          <div className="px-4 pt-6 flex flex-col items-center text-center">
            <span className="w-20 h-20 rounded-full bg-m-primary-container text-m-on-primary-container grid place-items-center text-[28px] font-bold">IE</span>
            <h1 className="m-title text-m-text mt-3">IEEE Fırat</h1>
            <p className="m-caption text-m-text-muted">Teknoloji · 640 üye · 2009'dan beri</p>
            <p className="m-body text-m-text-muted mt-3">Elektrik, elektronik ve bilgisayar alanında atölyeler, teknik geziler ve kariyer söyleşileri düzenliyoruz.</p>
            <div className="w-full mt-4 flex gap-2">
              {admin ? (
                <Button full><Plus size={18} />Etkinlik oluştur</Button>
              ) : (
                <div className="flex-1">
                  {follow ? <Button full variant="secondary" onClick={() => setFollow(false)}><Check size={18} />Takip ediliyor</Button> : <Button full onClick={() => setFollow(true)}>Takip et</Button>}
                </div>
              )}
              <Button variant="secondary">{admin ? <Pencil size={18} /> : <Share2 size={18} />}</Button>
            </div>
          </div>
          <div className="mt-6"><Tabs items={[['up', 'Yaklaşan · ' + (state === 'empty' ? 0 : 2)], ['past', 'Geçmiş · 18']]} value={tab} onChange={setTab} /></div>
          <div className="mt-4">
            {state === 'empty' && tab === 'up' ? (
              <EmptyState icon={CalendarX2} title="Yaklaşan etkinlik yok" text="Takip et; topluluk yeni bir etkinlik duyurduğunda sana bildirelim." action="Bildirimleri aç" />
            ) : (
              <div className="px-4 flex flex-col gap-3 m-stagger">
                {(tab === 'up' ? [events[1]] : []).map((e) => <EventCard key={e.id} e={e} />)}
                {tab === 'past' && (
                  <Card>
                    {['Arduino ile IoT Atölyesi · 14 Eki 2026', 'Aselsan Teknik Gezisi · 2 Eki 2026', 'Kariyer Günleri · 18 May 2026'].map((t, i) => (
                      <div key={t} className={`min-h-[56px] px-4 flex items-center gap-3 m-body text-m-text ${i < 2 ? 'border-b border-m-border' : ''}`}>
                        <CalendarClock size={18} className="text-m-text-muted" />{t}
                      </div>
                    ))}
                  </Card>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

/* ---------- Etkinlik oluştur / düzenle ---------- */
type Status = ApprovalStatus

export function EventForm({ status = 'draft', submitting, error }: { status?: Status; submitting?: boolean; error?: boolean }) {
  const isNew = status === 'draft' && !error
  return (
    <div className="relative min-h-full">
      <TopBar title={isNew ? 'Etkinlik oluştur' : 'Etkinliği düzenle'} />
      <div className="px-4 pt-4 pb-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span className="m-caption text-m-text-muted">IEEE Fırat · Yönetici</span>
          <StatusBadge s={status} />
        </div>
        {status === 'rejected' && (
          <div className="rounded-[20px] border border-m-danger bg-m-danger-container p-4">
            <div className="m-label text-m-danger flex items-center gap-2"><Info size={18} />Ret gerekçesi</div>
            <p className="m-body text-m-text mt-1">Afişte üniversite logosu izinsiz kullanılmış ve salon rezervasyon belgesi eksik. Düzeltip yeniden gönderebilirsin.</p>
            <p className="m-caption text-m-text-muted mt-2">SKS Daire Başkanlığı · 20 Kas 2026, 11:24</p>
          </div>
        )}
        {status === 'pending' && (
          <div className="rounded-[20px] border border-m-warning bg-m-warning-container p-4 m-body text-m-text">Etkinliğin SKS onayında. Genellikle 2 iş günü içinde sonuçlanır; bu sürede düzenleme yapılamaz.</div>
        )}
        {status === 'approved' && (
          <div className="rounded-[20px] border border-m-success bg-m-success-container p-4 m-body text-m-text">Etkinliğin yayında. 186 kişi katılıyor.</div>
        )}
        <div>
          <span className="m-label text-m-text">Afiş</span>
          <div className="mt-2"><PhotoUploader /></div>
          <span className="m-caption text-m-text-muted mt-2 block">En az 1200 × 675 px, en fazla 5 MB</span>
        </div>
        <TextField label="Etkinlik adı" value={isNew ? '' : 'Yapay Zekâ ve Kariyer Söyleşisi'} placeholder="Örn. Arduino Atölyesi" state={error ? 'error' : 'normal'} helper={error ? 'Etkinlik adı en az 5 karakter olmalı.' : undefined} />
        <div className="flex gap-3">
          <div className="flex-1"><TextField label="Tarih" value="25 Kas 2026" /></div>
          <div className="w-[120px]"><TextField label="Saat" value="14:00" /></div>
        </div>
        <TextField label="Yer" value="Mühendislik Fak. Amfi 2" trailing={<span className="w-11 h-11 grid place-items-center"><MapPin size={20} /></span>} />
        <div className="flex gap-3">
          <div className="flex-1"><TextField label="Kategori" value="Söyleşi" /></div>
          <div className="w-[120px]"><TextField label="Kontenjan" value="250" /></div>
        </div>
        <label className="flex flex-col gap-2">
          <span className="m-label text-m-text">Açıklama</span>
          <span className={`min-h-[110px] p-4 rounded-[12px] border bg-m-surface m-body ${isNew ? 'text-m-text-muted border-m-border' : 'text-m-text border-m-border'}`}>
            {isNew ? 'Etkinliği kısaca anlat…' : 'Yapay zekâ alanında çalışan mezunlarımız sektördeki ilk yıllarını anlatıyor.'}
          </span>
        </label>
        {!isNew && (
          <Card>
            <div className="min-h-[60px] px-4 flex items-center gap-3">
              <Users size={20} className="text-m-primary" />
              <div className="flex-1"><div className="m-label text-m-text">Katılımcı listesi</div><div className="m-caption text-m-text-muted">186 / 250 kişi</div></div>
              <ChevronRight size={20} className="text-m-text-muted" />
            </div>
          </Card>
        )}
      </div>
      <div className="sticky bottom-0 bg-m-surface border-t border-m-border px-4 pt-3 pb-[34px] grid grid-cols-2 gap-2">
        <Button variant="secondary" state={status === 'pending' ? 'disabled' : 'normal'}>Taslak kaydet</Button>
        <Button state={submitting ? 'loading' : status === 'pending' || status === 'approved' ? 'disabled' : 'normal'}>
          {status === 'rejected' ? 'Yeniden gönder' : 'Onaya gönder'}
        </Button>
      </div>
    </div>
  )
}

export function MyEvents() {
  const rows: [string, string, Status][] = [
    ['Yapay Zekâ ve Kariyer Söyleşisi', '25 Kas 2026, 14:00', 'approved'],
    ['Robotik Yarışması Tanıtımı', '5 Ara 2026, 13:00', 'pending'],
    ['Siber Güvenlik CTF Gecesi', '12 Ara 2026, 20:00', 'rejected'],
    ['Bahar Teknik Gezisi', 'Tarih belirlenmedi', 'draft'],
  ]
  return (
    <>
      <TopBar title="Etkinliklerimiz" right={Plus} />
      <div className="px-4 pt-4 flex flex-col gap-3 m-stagger">
        {rows.map(([t, d, s]) => (
          <Card key={t} className="p-4 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <StatusBadge s={s} />
              <div className="m-label text-m-text mt-2 truncate">{t}</div>
              <div className="m-caption text-m-text-muted">{d}</div>
            </div>
            <ChevronRight size={20} className="text-m-text-muted" />
          </Card>
        ))}
      </div>
    </>
  )
}

/* ---------- Katılımcı listesi ---------- */
const people = [
  ['Zeynep Kara', 'Bilgisayar Müh. · 2. sınıf'], ['Mert Aydın', 'Elektrik-Elektronik Müh. · 4. sınıf'], ['Elif Şahin', 'Yazılım Müh. · 1. sınıf'],
  ['Burak Çelik', 'Makine Müh. · 3. sınıf'], ['Selin Öztürk', 'Bilgisayar Müh. · 3. sınıf'], ['Kerem Doğan', 'İşletme · 2. sınıf'],
]
export function Attendees({ state = 'ready' }: { state?: DataState }) {
  return (
    <div className="pb-6">
      <TopBar title="Katılımcılar" right={Download} />
      <div className="px-4 mt-4 flex items-center justify-between">
        <span className="m-label text-m-text">{state === 'ready' ? '186 / 250 kişi' : state === 'empty' ? '0 / 250 kişi' : '—'}</span>
        <span className="m-caption text-m-text-muted">Yapay Zekâ ve Kariyer Söyleşisi</span>
      </div>
      <div className="px-4 mt-3"><SearchBar placeholder="İsim veya bölüm ara" /></div>
      <div className="mt-4">
        {state === 'loading' && <RowSkeletons n={6} />}
        {state === 'error' && <Card className="mx-4"><ErrorState compact /></Card>}
        {state === 'empty' && <EmptyState icon={Users} title="Henüz katılımcı yok" text="Etkinliği paylaşarak daha fazla öğrenciye ulaşabilirsin." action="Etkinliği paylaş" />}
        {state === 'ready' && (
          <Card className="mx-4 m-stagger">
            {people.map(([n, d], i) => (
              <div key={n} className={`min-h-[64px] px-4 flex items-center gap-3 ${i < people.length - 1 ? 'border-b border-m-border' : ''}`}>
                <Avatar name={n} />
                <div className="flex-1 min-w-0"><div className="m-label text-m-text">{n}</div><div className="m-caption text-m-text-muted truncate">{d}</div></div>
                {i < 2 && <Badge tone="success">Geldi</Badge>}
              </div>
            ))}
          </Card>
        )}
      </div>
    </div>
  )
}
