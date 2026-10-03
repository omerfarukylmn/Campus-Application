import { useState, type ReactNode } from 'react'
import {
  Bell, BellOff, CalendarDays, Utensils, Tag, MessageSquare, Megaphone, CheckCheck, Search as SearchIcon, X, Clock,
  MapPin, Package, BedDouble, ChevronLeft, ChevronRight, SearchX, Paperclip, Share2, Bookmark, FileText, ArrowUpLeft,
} from 'lucide-react'
import { Badge, Button, Card, Chip, EmptyState, ErrorState, IconButton, Skeleton, TopBar, Screen, FilterChips, FadeSwap, type DataState } from './m3'

const img = (id: string, w = 200, h = 200) => `https://images.unsplash.com/${id}?w=${w}&h=${h}&fit=crop&auto=format`

function GroupTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return <div className="px-4 pt-5 pb-2 flex items-center justify-between"><span className="m-caption font-semibold text-m-text-muted uppercase tracking-[0.06em]">{children}</span>{right}</div>
}
function RowSkel({ n = 4, thumb = 'rounded-full' }: { n?: number; thumb?: string }) {
  return (
    <div className="px-4 pt-4 flex flex-col gap-5" aria-busy="true">
      {Array.from({ length: n }).map((_, i) => <div key={i} className="flex gap-3"><Skeleton className={`w-10 h-10 shrink-0 ${thumb}`} /><div className="flex-1 flex flex-col gap-2"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-1/4" /></div></div>)}
    </div>
  )
}

/* ---------- Bildirimler ---------- */
type Note = { id: number; icon: typeof Bell; tone: string; title: string; text: string; time: string; today: boolean; unread: boolean }
const notes: Note[] = [
  { id: 1, icon: CalendarDays, tone: 'bg-m-primary-container text-m-primary', title: 'Etkinlik yarın başlıyor', text: 'Yapay Zekâ Zirvesi · 22 Kas 2026, 14:00 · Mühendislik Fak. Konferans Salonu', time: '10 dk', today: true, unread: true },
  { id: 2, icon: MessageSquare, tone: 'bg-m-success-container text-m-success', title: 'İlanına mesaj var', text: 'Ahmet K. "Çalışma masası ve sandalye" ilanınla ilgilendi.', time: '1 sa', today: true, unread: true },
  { id: 3, icon: Utensils, tone: 'bg-m-warning-container text-m-warning', title: 'Bugünün menüsü yayında', text: 'Mercimek çorbası, tavuk sote, pirinç pilavı, ayran · 45,00 TL', time: '3 sa', today: true, unread: false },
  { id: 4, icon: Megaphone, tone: 'bg-m-danger-container text-m-danger', title: 'Yeni duyuru', text: 'Güz dönemi final sınav programı açıklandı.', time: 'Dün', today: false, unread: true },
  { id: 5, icon: Tag, tone: 'bg-m-primary-container text-m-primary', title: 'Kampanya bitmek üzere', text: "Kahve Durağı'nda öğrencilere %20 indirim 3 gün sonra sona eriyor.", time: '20 Kas', today: false, unread: false },
  { id: 6, icon: MessageSquare, tone: 'bg-m-success-container text-m-success', title: 'Yorumuna yanıt geldi', text: 'Akademi Erkek Yurdu yorumun 12 kişi tarafından faydalı bulundu.', time: '18 Kas', today: false, unread: false },
]

export function Notifications({ state = 'ready' }: { state?: DataState }) {
  const [items, setItems] = useState(notes)
  const unread = items.filter((n) => n.unread).length
  /* Okunmamış noktalar sırayla (40 ms arayla) söner; nokta yerinde kalır, yalnız opaklığı düşer */
  const [dots] = useState(() => notes.filter((n) => n.unread).map((n) => n.id))
  const delay = (n: Note) => ({ transitionDelay: `${Math.max(0, dots.indexOf(n.id)) * 40}ms` })
  const row = (n: Note) => (
    <button key={n.id} style={delay(n)} onClick={() => setItems(items.map((x) => (x.id === n.id ? { ...x, unread: false } : x)))} className={`w-full px-4 py-3 flex gap-3 text-left m-tr ${n.unread ? 'bg-m-primary-container' : ''}`}>
      <span className={`w-10 h-10 rounded-full grid place-items-center shrink-0 ${n.tone}`}><n.icon size={18} /></span>
      <span className="flex-1 min-w-0">
        <span className="flex items-start gap-2">
          <span className={`flex-1 m-body ${n.unread ? 'font-semibold text-m-text' : 'text-m-text'}`}>{n.title}</span>
          <span className="m-caption text-m-text-muted shrink-0">{n.time}</span>
        </span>
        <span className="block m-caption text-m-text-muted mt-0.5 line-clamp-2">{n.text}</span>
      </span>
      <span className="w-2 pt-2 shrink-0">{dots.includes(n.id) && <span style={delay(n)} className={`block w-2 h-2 rounded-full bg-m-primary transition-[opacity,scale] duration-[250ms] ease-[var(--m-ease-out)] ${n.unread ? '' : 'opacity-0 scale-50'}`} aria-label={n.unread ? 'Okunmadı' : undefined} />}</span>
    </button>
  )
  return (
    <Screen>
      <TopBar title="Bildirimler" />
      <div className="flex-1 overflow-y-auto no-scrollbar pb-8">
        {state === 'loading' && <RowSkel n={6} />}
        {state === 'error' && <div className="pt-16"><ErrorState /></div>}
        {state === 'empty' && <div className="pt-16"><EmptyState icon={BellOff} title="Bildirimin yok" text="Etkinlik hatırlatmaları, ilan mesajları ve duyurular burada görünür." action="Bildirim ayarları" /></div>}
        {state === 'ready' && (
          <>
            <div className="px-4 pt-3 flex items-center justify-between">
              <span className="m-caption text-m-text-muted">{unread ? `${unread} okunmamış bildirim` : 'Hepsi okundu'}</span>
              <button disabled={!unread} onClick={() => setItems(items.map((n) => ({ ...n, unread: false })))} className="h-11 -mr-2 px-2 m-label text-m-primary disabled:text-m-text-muted flex items-center gap-1.5">
                <CheckCheck size={18} />Tümünü okundu işaretle
              </button>
            </div>
            <GroupTitle>Bugün</GroupTitle>
            <div className="m-stagger divide-y divide-m-border border-y border-m-border">{items.filter((n) => n.today).map(row)}</div>
            <GroupTitle>Daha önce</GroupTitle>
            <div className="m-stagger divide-y divide-m-border border-y border-m-border">{items.filter((n) => !n.today).map(row)}</div>
          </>
        )}
      </div>
    </Screen>
  )
}

/* ---------- Arama ---------- */
type Hit = { title: string; sub: string; img?: string }
const groups: [string, typeof Bell, Hit[]][] = [
  ['Etkinlikler', CalendarDays, [
    { title: 'Yapay Zekâ Zirvesi', sub: '22 Kas 2026, 14:00 · Mühendislik Fak.', img: 'photo-1540575467063-178a50c2df87' },
    { title: 'Yazılım Kariyer Günleri', sub: '28 Kas 2026, 10:00 · Kültür Merkezi', img: 'photo-1515187029135-18ee286d815b' },
  ]],
  ['Mekanlar', MapPin, [
    { title: 'Mühendislik Fakültesi', sub: 'Fakülte · 450 m' },
    { title: 'Yazılım Mühendisliği Lab.', sub: 'Teknoloji Fak. B Blok · 700 m' },
  ]],
  ['İlanlar', Package, [{ title: 'Yazılım kitapları seti (5 adet)', sub: '600,00 TL · Üniversite Mah.', img: 'photo-1544947950-fa07a98d237f' }]],
  ['Yurtlar', BedDouble, [{ title: 'Akademi Erkek Yurdu', sub: 'Özel · 7.500,00 – 11.000,00 TL', img: 'photo-1505693416388-ac5ce068fe85' }]],
]
const filters = ['Tümü', 'Etkinlikler', 'Mekanlar', 'İlanlar', 'Yurtlar']

function Mark({ text, q }: { text: string; q: string }) {
  const i = text.toLocaleLowerCase('tr').indexOf(q.toLocaleLowerCase('tr'))
  if (!q || i < 0) return <>{text}</>
  return <>{text.slice(0, i)}<span className="text-m-primary">{text.slice(i, i + q.length)}</span>{text.slice(i + q.length)}</>
}

export function Search({ initialQuery = '', state = 'ready' }: { initialQuery?: string; state?: DataState }) {
  const [q, setQ] = useState(initialQuery)
  const [f, setF] = useState('Tümü')
  const [recent, setRecent] = useState(['Yemekhane menüsü', 'KYK yurdu', 'Bahar şenliği', 'Kütüphane'])
  const ql = q.trim().toLocaleLowerCase('tr')
  const find = (ql: string, f: string) => groups
    .filter(([g]) => f === 'Tümü' || f === g)
    .map(([g, I, hits]) => [g, I, hits.filter((h) => (h.title + ' ' + h.sub).toLocaleLowerCase('tr').includes(ql))] as const)
    .filter(([, , h]) => h.length)
  const shown = find(ql, f)
  const noHits = state === 'empty' || (state === 'ready' && ql && !shown.length)
  return (
    <Screen>
      <div className="px-2 pt-2 pb-3 flex items-center gap-1 border-b border-m-border">
        <IconButton icon={ChevronLeft} label="Geri" />
        <label className="flex-1 h-11 px-3 rounded-[12px] bg-m-surface-muted flex items-center gap-2 focus-within:ring-2 focus-within:ring-m-primary">
          <SearchIcon size={18} className="text-m-text-muted shrink-0" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Etkinlik, mekan, ilan, yurt ara" className="flex-1 min-w-0 bg-transparent outline-none m-body text-m-text placeholder:text-m-text-muted" />
          {q && <button aria-label="Temizle" onClick={() => setQ('')} className="w-8 h-8 -mr-1 grid place-items-center text-m-text-muted"><X size={16} /></button>}
        </label>
      </div>
      <div className="flex-1 overflow-y-auto no-scrollbar pb-8">
        {!ql && state === 'ready' ? (
          <>
            <GroupTitle right={recent.length > 0 && <button onClick={() => setRecent([])} className="h-11 -my-3 m-caption font-semibold text-m-primary">Temizle</button>}>Son aramalar</GroupTitle>
            {recent.length ? recent.map((r) => (
              <div key={r} className="flex items-center">
                <button onClick={() => setQ(r)} className="flex-1 min-h-[48px] pl-4 flex items-center gap-3 m-body text-m-text text-left"><Clock size={18} className="text-m-text-muted" />{r}</button>
                <button aria-label={`${r} sil`} onClick={() => setRecent(recent.filter((x) => x !== r))} className="w-11 h-11 mr-2 grid place-items-center text-m-text-muted"><X size={16} /></button>
              </div>
            )) : <p className="px-4 m-body text-m-text-muted">Son araman yok.</p>}
            <GroupTitle>Popüler</GroupTitle>
            <div className="px-4 flex flex-wrap gap-2">
              {['Final programı', 'Yazılım', 'Ev arkadaşı', 'Kampanya'].map((t) => <span key={t} onClick={() => setQ(t)} className="contents"><Chip>{t}</Chip></span>)}
            </div>
          </>
        ) : (
          <>
            <div className="pt-3"><FilterChips items={filters} value={filters.indexOf(f)} onChange={(i) => setF(filters[i])} /></div>
            {state === 'loading' && <RowSkel n={5} thumb="rounded-[12px]" />}
            {state === 'error' && <div className="pt-12"><ErrorState /></div>}
            {noHits && <div className="pt-10"><EmptyState icon={SearchX} title={`"${q || 'kuantum'}" için sonuç yok`} text="Yazımı kontrol et ya da daha genel bir kelimeyle tekrar dene." action="Aramayı temizle" /></div>}
            {/* Yazdıkça sonuçlar solup yumuşakça yenilenir */}
            {state === 'ready' && <FadeSwap value={`${f}\u0000${q.trim()}`}>{(v) => { const [vf, vq] = v.split('\u0000'); return find(vq.toLocaleLowerCase('tr'), vf).map(([g, I, hits]) => (
              <section key={g}>
                <GroupTitle right={f === 'Tümü' && <button onClick={() => setF(g)} className="h-11 -my-3 m-caption font-semibold text-m-primary flex items-center">Tümü<ChevronRight size={14} /></button>}>{g}</GroupTitle>
                {hits.map((h) => (
                  <button key={h.title} className="w-full min-h-[60px] px-4 py-2 flex items-center gap-3 text-left">
                    {h.img ? <img src={img(h.img)} alt="" className="w-11 h-11 rounded-[12px] object-cover bg-m-surface-muted shrink-0" /> : <span className="w-11 h-11 rounded-[12px] bg-m-surface-muted grid place-items-center text-m-text-muted shrink-0"><I size={20} /></span>}
                    <span className="flex-1 min-w-0"><span className="block m-body text-m-text truncate"><Mark text={h.title} q={vq} /></span><span className="block m-caption text-m-text-muted truncate">{h.sub}</span></span>
                    <ArrowUpLeft size={16} className="text-m-text-muted rotate-90" />
                  </button>
                ))}
              </section>
            )) }}</FadeSwap>}
          </>
        )}
      </div>
    </Screen>
  )
}

/* ---------- Duyurular ---------- */
type Ann = { id: number; unit: string; cat: string; tone: 'danger' | 'primary' | 'warning' | 'success'; title: string; text: string; date: string; pinned?: boolean }
const anns: Ann[] = [
  { id: 1, unit: 'Öğrenci İşleri', cat: 'Akademik', tone: 'danger', title: 'Güz dönemi final sınav programı açıklandı', text: 'Final sınavları 5–16 Oca 2027 tarihleri arasında yapılacak. Bölüm bazlı programlar ektedir.', date: '21 Kas 2026', pinned: true },
  { id: 2, unit: 'SKS Daire Başkanlığı', cat: 'Yemekhane', tone: 'warning', title: 'Merkezi yemekhane cumartesi kapalı', text: 'Bakım çalışmaları nedeniyle 23 Kas 2026 cumartesi günü yemek hizmeti verilmeyecektir.', date: '20 Kas 2026' },
  { id: 3, unit: 'Kütüphane', cat: 'Kampüs', tone: 'primary', title: 'Kütüphane final haftasında 7/24 açık', text: 'Merkezi Kütüphane 2 Oca 2027 itibarıyla kesintisiz hizmet verecektir.', date: '18 Kas 2026' },
  { id: 4, unit: 'Kariyer Merkezi', cat: 'Kariyer', tone: 'success', title: 'Yaz stajı başvuruları başladı', text: 'Erasmus+ staj hareketliliği başvuruları 15 Ara 2026 tarihine kadar açık.', date: '15 Kas 2026' },
]
const cats = ['Tümü', 'Akademik', 'Kampüs', 'Yemekhane', 'Kariyer']

export function Announcements({ state = 'ready' }: { state?: DataState }) {
  const [c, setC] = useState('Tümü')
  const list = anns.filter((a) => c === 'Tümü' || a.cat === c)
  return (
    <Screen>
      <TopBar title="Duyurular" right={SearchIcon} />
      <div className="py-3 border-b border-m-border"><FilterChips items={cats} value={cats.indexOf(c)} onChange={(i) => setC(cats[i])} /></div>
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-4 flex flex-col gap-3 m-stagger">
        {state === 'loading' && [0, 1, 2, 3].map((i) => <Card key={i} className="p-4 flex flex-col gap-2"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-5 w-full" /><Skeleton className="h-4 w-4/5" /></Card>)}
        {state === 'error' && <div className="pt-12"><ErrorState /></div>}
        {(state === 'empty' || (state === 'ready' && !list.length)) && <div className="pt-8"><EmptyState icon={Megaphone} title="Duyuru yok" text="Bu kategoride yayınlanmış bir duyuru bulunmuyor." action="Tüm duyurular" /></div>}
        {state === 'ready' && list.map((a) => (
          <Card key={a.id} className={`p-4 ${a.pinned ? 'border-m-primary' : ''}`}>
            <div className="flex items-center gap-2">
              <Badge tone={a.tone}>{a.cat}</Badge>
              {a.pinned && <span className="m-caption font-semibold text-m-primary">Sabitlendi</span>}
              <span className="ml-auto m-caption text-m-text-muted">{a.date}</span>
            </div>
            <div className="m-label text-m-text mt-2">{a.title}</div>
            <p className="m-caption text-m-text-muted mt-1 line-clamp-2">{a.text}</p>
            <div className="m-caption text-m-text-muted mt-2">{a.unit}</div>
          </Card>
        ))}
      </div>
    </Screen>
  )
}

export function AnnouncementDetail({ state = 'ready' }: { state?: DataState }) {
  const [saved, setSaved] = useState(false)
  const a = anns[0]
  return (
    <Screen>
      <div className="h-14 px-1 flex items-center bg-m-surface border-b border-m-border">
        <IconButton icon={ChevronLeft} label="Geri" />
        <span className="flex-1 text-center m-heading text-m-text">Duyuru</span>
        <span onClick={() => setSaved(!saved)} className={saved ? '[&_svg]:fill-m-primary [&_button]:text-m-primary' : ''}><IconButton icon={Bookmark} label="Kaydet" /></span>
      </div>
      <div className="flex-1 overflow-y-auto no-scrollbar">
        {state === 'loading' && <div className="p-4 flex flex-col gap-3" aria-busy="true"><Skeleton className="h-6 w-24" /><Skeleton className="h-7 w-full" /><Skeleton className="h-7 w-3/4" /><Skeleton className="h-4 w-1/2" />{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-4 w-full" />)}</div>}
        {state === 'error' && <div className="pt-16"><ErrorState /></div>}
        {state === 'empty' && <div className="pt-12"><EmptyState icon={FileText} title="Duyuru kaldırıldı" text="Bu duyuru yayından kaldırılmış veya süresi dolmuş." action="Duyurulara dön" /></div>}
        {state === 'ready' && (
          <article className="px-4 pt-5 pb-8">
            <div className="flex items-center gap-2"><Badge tone={a.tone}>{a.cat}</Badge><span className="m-caption font-semibold text-m-primary">Sabitlendi</span></div>
            <h1 className="m-title text-m-text mt-3">{a.title}</h1>
            <div className="mt-3 flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-m-primary-container text-m-on-primary-container grid place-items-center"><Megaphone size={18} /></span>
              <span><span className="block m-label text-m-text">{a.unit}</span><span className="block m-caption text-m-text-muted">21 Kas 2026, 09:30</span></span>
            </div>
            <div className="mt-5 flex flex-col gap-4 m-body text-m-text">
              <p>Sevgili öğrencilerimiz,</p>
              <p>2026–2027 Güz dönemi final sınavları <strong className="font-semibold">5 Oca 2027 – 16 Oca 2027</strong> tarihleri arasında yapılacaktır. Sınav salonları ve saatleri bölüm bazında ekteki programda yer almaktadır.</p>
              <p>Sınava girerken öğrenci kimlik kartınızı yanınızda bulundurmanız zorunludur. Mazeret sınavı başvuruları, sınav tarihinden itibaren 5 iş günü içinde Öğrenci Bilgi Sistemi üzerinden yapılmalıdır.</p>
            </div>
            <Card className="mt-5 p-4 bg-m-surface-muted border-transparent">
              <div className="m-label text-m-text">Önemli tarihler</div>
              {[['Final sınavları', '5–16 Oca 2027'], ['Not girişi son gün', '20 Oca 2027'], ['Bütünleme sınavları', '26–30 Oca 2027']].map(([k, v]) => (
                <div key={k} className="mt-2 flex justify-between m-body"><span className="text-m-text-muted">{k}</span><span className="text-m-text font-semibold">{v}</span></div>
              ))}
            </Card>
            <h2 className="m-label text-m-text mt-6 mb-2">Ekler</h2>
            <Card>
              {[['Final_Programi_Guz_2026.pdf', '412 KB'], ['Sinav_Kurallari.pdf', '96 KB']].map(([n, s], i) => (
                <button key={n} className={`w-full min-h-[56px] px-4 flex items-center gap-3 text-left ${i === 0 ? 'border-b border-m-border' : ''}`}>
                  <span className="w-9 h-9 rounded-[8px] bg-m-danger-container text-m-on-danger-container grid place-items-center"><Paperclip size={16} /></span>
                  <span className="flex-1 min-w-0"><span className="block m-body text-m-text truncate">{n}</span><span className="block m-caption text-m-text-muted">PDF · {s}</span></span>
                </button>
              ))}
            </Card>
            <div className="mt-6"><Button full variant="secondary"><Share2 size={18} />Paylaş</Button></div>
          </article>
        )}
      </div>
    </Screen>
  )
}
