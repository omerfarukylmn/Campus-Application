import { useRef, useState, type ReactNode } from 'react'
import {
  Plus, MapPin, Clock, Phone as PhoneIcon, Mail, MessageCircle, Flag, ChevronLeft, Share2, Heart, Camera, X,
  PackageSearch, Users, Package, MoreVertical, CheckCircle2, ShieldCheck, Lock, Eye,
} from 'lucide-react'
import { Avatar, Badge, Button, Card, EmptyState, Fab, ErrorState, IconButton, MiniMap, Skeleton, TextField, TopBar, Tabs, Screen, Sheet, ReportSheet, type DataState } from './m3'

const img = (id: string, w = 600, h = 600) => `https://images.unsplash.com/${id}?w=${w}&h=${h}&fit=crop&auto=format`

type Kind = 'item' | 'roommate' | 'lost'
type Ad = { id: number; kind: Kind; title: string; price?: string; place: string; date: string; img: string; tag?: string }
const ads: Ad[] = [
  { id: 1, kind: 'item', title: 'Çalışma masası ve sandalye', price: '1.250,00 TL', place: 'Üniversite Mah.', date: '21 Kas 2026', img: 'photo-1518455027359-f3f8164ba6bd' },
  { id: 2, kind: 'item', title: 'Kalkülüs 1 ders kitabı (Thomas)', price: '350,00 TL', place: 'Mühendislik Fakültesi', date: '20 Kas 2026', img: 'photo-1544947950-fa07a98d237f' },
  { id: 3, kind: 'item', title: 'Mini buzdolabı, az kullanılmış', price: '2.800,00 TL', place: 'Çaydaçıra', date: '18 Kas 2026', img: 'photo-1571175443880-49e1d25b2bc5' },
  { id: 4, kind: 'item', title: 'Bisiklet 26 jant', price: '4.500,00 TL', place: 'Sürsürü', date: '17 Kas 2026', img: 'photo-1485965120184-e220f721d03e' },
  { id: 5, kind: 'roommate', title: '2+1 eve kız ev arkadaşı', price: '4.000,00 TL / ay', place: 'Ataşehir, Elazığ', date: '21 Kas 2026', img: 'photo-1502672260266-1c1ef2d93688', tag: 'Kız' },
  { id: 6, kind: 'roommate', title: 'Kampüse yürüme mesafesinde oda', price: '3.250,00 TL / ay', place: 'Üniversite Mah.', date: '19 Kas 2026', img: 'photo-1522708323590-d24dbb6b0267', tag: 'Erkek' },
  { id: 7, kind: 'lost', title: 'Siyah sırt çantası bulundu', place: 'Merkezi Kütüphane', date: '22 Kas 2026', img: 'photo-1553062407-98eeb64c6a62', tag: 'Bulundu' },
  { id: 8, kind: 'lost', title: 'Öğrenci kimlik kartı kayıp', place: 'Yemekhane çevresi', date: '20 Kas 2026', img: 'photo-1586281380349-632531db7ed4', tag: 'Kayıp' },
]
const tabs: [Kind, string][] = [['item', 'Eşya'], ['roommate', 'Ev arkadaşı'], ['lost', 'Kayıp eşya']]

function AdCard({ a }: { a: Ad }) {
  return (
    <Card className="overflow-hidden">
      <div className="relative aspect-square bg-m-surface-high">
        <img src={img(a.img, 360, 360)} alt={a.title} className="w-full h-full object-cover" />
        {a.tag && (
          <span className="absolute left-2 top-2"><Badge tone={a.tag === 'Kayıp' ? 'danger' : a.tag === 'Bulundu' ? 'success' : 'neutral'}>{a.tag}</Badge></span>
        )}
      </div>
      <div className="p-3">
        <div className="m-label text-m-text line-clamp-2 min-h-[40px]">{a.title}</div>
        {a.price && <div className="m-label text-m-primary mt-1">{a.price}</div>}
        <div className="m-caption text-m-text-muted mt-1 flex items-center gap-1 truncate"><MapPin size={12} className="shrink-0" />{a.place}</div>
        <div className="m-caption text-m-text-muted flex items-center gap-1"><Clock size={12} />{a.date}</div>
      </div>
    </Card>
  )
}

/* ---------- İlanlar sekmesi ---------- */
export function AdsTab({ state = 'ready', initialTab = 'item', guest }: { state?: DataState; initialTab?: Kind; guest?: boolean }) {
  const [tab, setTab] = useState<Kind>(initialTab)
  const [sheet, setSheet] = useState(guest)
  const [mini, setMini] = useState(false)
  const lastY = useRef(0)
  const list = ads.filter((a) => a.kind === tab)
  const empty = {
    item: ['Henüz eşya ilanı yok', 'Kullanmadığın eşyaları satarak başka bir öğrenciye yardımcı ol.'],
    roommate: ['Ev arkadaşı ilanı yok', 'Evinde boş oda varsa ilk ilanı sen ver.'],
    lost: ['Kayıp eşya ilanı yok', 'Bir şey bulduysan ya da kaybettiysen buradan duyurabilirsin.'],
  }[tab]
  return (
    <Screen overlay={sheet && <GuestSheet onClose={() => setSheet(false)} />}>
      <div className="px-4 pt-2 pb-3 flex items-center justify-between">
        <h1 className="m-title text-m-text">İlanlar</h1>
        <span className="flex"><IconButton icon={PackageSearch} label="Ara" /><IconButton icon={Package} label="İlanlarım" /></span>
      </div>
      <Tabs items={tabs} value={tab} onChange={setTab} />
      <div className="relative flex-1 overflow-y-auto no-scrollbar" onScroll={(e) => {
        /* Aşağı kaydırınca buton ikona küçülür, yukarı kaydırınca yazı geri gelir */
        const y = e.currentTarget.scrollTop, dy = y - lastY.current
        if (Math.abs(dy) > 4) { setMini(dy > 0 && y > 24); lastY.current = y }
      }}>
        {state === 'loading' && (
          <div className="p-4 grid grid-cols-2 gap-3" aria-busy="true">
            {[0, 1, 2, 3].map((i) => <Card key={i} className="overflow-hidden"><Skeleton className="aspect-square rounded-none" /><div className="p-3 flex flex-col gap-2"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-1/2" /><Skeleton className="h-3 w-3/4" /></div></Card>)}
          </div>
        )}
        {state === 'error' && <div className="pt-16"><ErrorState /></div>}
        {state === 'empty' && <div className="pt-10"><EmptyState icon={tab === 'roommate' ? Users : PackageSearch} title={empty[0]} text={empty[1]} action="İlan ver" /></div>}
        {state === 'ready' && (
          <div key={tab} className="p-4 pb-24 grid grid-cols-2 gap-3 m-stagger">{list.map((a) => <AdCard key={a.id} a={a} />)}</div>
        )}
      </div>
      {state !== 'error' && (
        <button aria-label="İlan ver" onClick={() => guest && setSheet(true)} className="group absolute right-4 bottom-4 h-14 m-label">
          <span className={`m-tr m-spring origin-right h-14 px-5 rounded-full bg-m-primary-container text-m-on-primary-container inline-flex items-center gap-2 m-float ${mini ? 'opacity-0 scale-x-[0.4]' : ''}`}><Plus size={24} />İlan ver</span>
          <span aria-hidden className={`m-tr m-spring absolute right-0 top-0 w-14 h-14 rounded-full bg-m-primary-container text-m-on-primary-container grid place-items-center m-float group-active:scale-95 ${mini ? '' : 'opacity-0 scale-75 pointer-events-none'}`}><Plus size={24} /></span>
        </button>
      )}
    </Screen>
  )
}

/* ---------- Misafir giriş alt sayfası ---------- */
export function GuestSheet({ onClose }: { onClose?: () => void }) {
  return (
    <Sheet title="" onClose={onClose}>
      <div className="flex flex-col items-center text-center -mt-6">
        <span className="w-[72px] h-[72px] rounded-full bg-m-primary-container text-m-on-primary-container grid place-items-center"><Lock size={32} /></span>
        <h2 className="m-heading text-m-text mt-4">İlan vermek için giriş yap</h2>
        <p className="m-body text-m-text-muted mt-1 max-w-[300px]">İlanlar yalnızca @firat.edu.tr e-postasıyla doğrulanmış öğrenciler tarafından verilebilir. Böylece herkes güvenle alışveriş yapar.</p>
      </div>
      <div className="mt-5 flex flex-col gap-2">
        <Button full>Giriş yap</Button>
        <Button full variant="secondary">Kayıt ol</Button>
        <Button full variant="text" onClick={onClose}>Şimdi değil</Button>
      </div>
    </Sheet>
  )
}

/* ---------- İlan detayı ---------- */
const photos = ['photo-1518455027359-f3f8164ba6bd', 'photo-1593062096033-9a26b09da705', 'photo-1505843490538-5133c6c7d0e1']
type Contact = 'phone' | 'mail' | 'whatsapp'
const contactMeta: Record<Contact, [typeof PhoneIcon, string, string]> = {
  phone: [PhoneIcon, 'Ara', '0532 418 27 64'],
  mail: [Mail, 'E-posta gönder', 'elif.sahin@firat.edu.tr'],
  whatsapp: [MessageCircle, "WhatsApp'tan yaz", '0532 418 27 64'],
}

export function AdDetail({ state = 'ready', contact = 'whatsapp', report }: { state?: DataState; contact?: Contact; report?: boolean }) {
  const [p, setP] = useState(0)
  const [rep, setRep] = useState(report)
  if (state === 'loading')
    return (
      <div aria-busy="true"><Skeleton className="h-[340px] rounded-none" /><div className="p-4 flex flex-col gap-3"><Skeleton className="h-7 w-2/5" /><Skeleton className="h-6 w-4/5" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-2/3" /><Skeleton className="h-[72px] rounded-[20px] mt-3" /></div></div>
    )
  if (state === 'error') return (<><TopBar title="İlan" /><div className="pt-16"><ErrorState /></div></>)
  if (state === 'empty')
    return (<><TopBar title="İlan" /><div className="pt-12"><EmptyState icon={PackageSearch} title="Bu ilan artık yayında değil" text="İlan sahibi ilanı kapatmış ya da ürün satılmış olabilir." action="Benzer ilanlara göz at" /></div></>)
  const [CIcon, cLabel, cValue] = contactMeta[contact]
  return (
    <Screen overlay={rep && <ReportSheet subject="ilanı" onClose={() => setRep(false)} />}>
      <div className="flex-1 overflow-y-auto no-scrollbar">
        <div className="relative h-[340px] bg-m-surface-high">
          <div className="flex h-full overflow-x-auto snap-x snap-mandatory no-scrollbar" onScroll={(e) => setP(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
            {photos.map((g, i) => <img key={g} src={img(g, 800, 680)} alt={`Fotoğraf ${i + 1}`} className="w-full h-full object-cover shrink-0 snap-start" />)}
          </div>
          <div className="absolute inset-x-0 top-0 p-3 flex justify-between">
            <IconButton icon={ChevronLeft} label="Geri" tone="surface" />
            <span className="flex gap-2"><IconButton icon={Share2} label="Paylaş" tone="surface" /><IconButton icon={Heart} label="Kaydet" tone="surface" /></span>
          </div>
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 h-4 px-2 rounded-full bg-m-inverse-surface flex items-center gap-1.5">
            {photos.map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-all ${i === p ? 'w-4 bg-m-inverse-text' : 'w-1.5 bg-m-outline'}`} />)}
          </div>
        </div>
        <div className="px-4 pt-4 pb-6">
          <div className="flex items-center gap-2"><Badge tone="neutral">Eşya</Badge><Badge tone="success">İkinci el · İyi durumda</Badge></div>
          <div className="m-title text-m-text mt-3">1.250,00 TL</div>
          <h1 className="m-heading text-m-text mt-0.5">Çalışma masası ve sandalye</h1>
          <div className="m-caption text-m-text-muted mt-1 flex items-center gap-3"><span className="flex items-center gap-1"><Clock size={12} />21 Kas 2026, 14:00</span><span className="flex items-center gap-1"><Eye size={12} />184 görüntülenme</span></div>

          <h2 className="m-label text-m-text mt-5">Açıklama</h2>
          <p className="m-body text-m-text-muted mt-1">Mezun olduğum için satıyorum. 120×60 cm masa, çekmeceli; sandalye ayarlanabilir. Ufak bir çizik dışında sorunsuz. Üniversite Mahallesi'nden elden teslim, pazarlık payı az.</p>

          <h2 className="m-label text-m-text mt-5 mb-2">Konum</h2>
          <MiniMap place="Üniversite Mah., Elazığ" distance="Kampüse 900 m" />

          <h2 className="m-label text-m-text mt-5 mb-2">İlan sahibi</h2>
          <Card className="p-3 flex items-center gap-3">
            <Avatar name="Elif Şahin" size={48} />
            <div className="flex-1 min-w-0">
              <div className="m-label text-m-text flex items-center gap-1">Elif Şahin <ShieldCheck size={16} className="text-m-primary" /></div>
              <div className="m-caption text-m-text-muted">Bilgisayar Müh. · 4. sınıf · 6 ilan</div>
            </div>
          </Card>
          <div className="m-caption text-m-text-muted mt-2 flex items-center gap-1"><CIcon size={12} />Tercih edilen iletişim: {cValue}</div>

          <button onClick={() => setRep(true)} className="mt-4 h-11 flex items-center gap-2 m-label text-m-danger"><Flag size={16} />Şikayet et</button>
        </div>
      </div>
      <div className="bg-m-surface border-t border-m-border px-4 pt-3 pb-[34px]">
        <Button full icon={CIcon}>{cLabel}</Button>
      </div>
    </Screen>
  )
}

/* ---------- İlan ver formu ---------- */
function Field({ label, children, hint, error }: { label: string; children: ReactNode; hint?: string; error?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="m-label text-m-text">{label}</span>
      {children}
      {(error || hint) && <span className={`m-caption ${error ? 'text-m-danger' : 'text-m-text-muted'}`}>{error || hint}</span>}
    </div>
  )
}

const shots = ['photo-1518455027359-f3f8164ba6bd', 'photo-1593062096033-9a26b09da705', 'photo-1505843490538-5133c6c7d0e1']
export function AdForm({ error, submitting, full }: { error?: boolean; submitting?: boolean; full?: boolean }) {
  const [kind, setKind] = useState<Kind>('item')
  const [n, setN] = useState(full ? 5 : error ? 0 : 3)
  const first = useRef(n)
  const [contact, setContact] = useState<Contact>('whatsapp')
  return (
    <Screen>
      <TopBar title="İlan ver" />
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-5 flex flex-col gap-5">
        <Field label="İlan türü">
          <div className="grid grid-cols-3 gap-2">
            {([['item', 'Eşya', Package], ['roommate', 'Ev arkadaşı', Users], ['lost', 'Kayıp eşya', PackageSearch]] as const).map(([k, l, I]) => (
              <button key={k} onClick={() => setKind(k)} className={`h-[76px] rounded-[20px] flex flex-col items-center justify-center gap-1.5 m-small ${kind === k ? 'bg-m-secondary-container text-m-on-secondary-container' : 'border border-m-outline text-m-text-muted'}`}>
                <I size={22} />{l}
              </button>
            ))}
          </div>
        </Field>

        <Field label={`Fotoğraflar (${n}/5)`} hint={n >= 5 ? 'En fazla 5 fotoğraf ekleyebilirsin.' : 'İlk fotoğraf kapak olarak görünür.'} error={error && n === 0 ? 'En az 1 fotoğraf ekle.' : undefined}>
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {n < 5 && (
              <button onClick={() => setN(n + 1)} className={`w-[88px] h-[88px] shrink-0 rounded-[20px] border-2 border-dashed flex flex-col items-center justify-center gap-1 ${error && n === 0 ? 'border-m-danger text-m-danger' : 'border-m-outline text-m-primary'}`}>
                <Camera size={24} /><span className="m-small">Ekle</span>
              </button>
            )}
            {Array.from({ length: n }).map((_, i) => (
              <div key={i} className={`${i >= first.current ? "m-grow" : ""} relative w-[88px] h-[88px] shrink-0 rounded-[20px] overflow-hidden bg-m-surface-muted`}>
                <img src={img(shots[i % 3], 200, 200)} alt="" className="w-full h-full object-cover" />
                {i === 0 && <span className="absolute left-1.5 bottom-1.5"><Badge tone="neutral">Kapak</Badge></span>}
                <button aria-label="Fotoğrafı kaldır" onClick={() => { first.current = Math.min(first.current, n - 1); setN(n - 1) }} className="absolute right-0 top-0 w-11 h-11 grid place-items-center">
                  <span className="w-6 h-6 rounded-full bg-m-inverse-surface text-m-inverse-text grid place-items-center"><X size={14} /></span>
                </button>
              </div>
            ))}
          </div>
        </Field>

        <TextField label="Başlık" value={error ? '' : 'Çalışma masası ve sandalye'} placeholder="Örn. Kalkülüs ders kitabı" state={error ? 'error' : 'normal'} helper={error ? 'Başlık en az 5 karakter olmalı.' : undefined} />
        <Field label="Açıklama" hint="312 / 1000">
          <span className="min-h-[110px] p-4 rounded-[12px] bg-m-surface-muted m-body text-m-text">Mezun olduğum için satıyorum. 120×60 cm masa, çekmeceli; sandalye ayarlanabilir…</span>
        </Field>
        {kind !== 'lost' && <TextField label={kind === 'roommate' ? 'Aylık kira payı' : 'Fiyat'} value="1.250,00" trailing={<span className="m-label text-m-text-muted">TL</span>} />}
        <TextField label="Konum" value={error ? '' : 'Üniversite Mah., Elazığ'} placeholder="Mahalle veya kampüs noktası" state={error ? 'error' : 'normal'} helper={error ? 'Konum seç.' : undefined} trailing={<MapPin size={18} className="text-m-text-muted" />} />

        <Field label="İletişim tercihi" hint="Numaran yalnızca giriş yapmış öğrencilere gösterilir.">
          <Card className="overflow-hidden">
            {(Object.keys(contactMeta) as Contact[]).map((c, i) => {
              const [I] = contactMeta[c]
              const l = { phone: 'Telefon', mail: 'Üniversite e-postası', whatsapp: 'WhatsApp' }[c]
              return (
                <button key={c} role="radio" aria-checked={contact === c} onClick={() => setContact(c)} className={`w-full min-h-[56px] px-4 flex items-center gap-3 text-left active:bg-m-surface-muted ${i < 2 ? 'border-b border-m-border' : ''}`}>
                  <I size={20} className="text-m-text-muted" />
                  <span className="flex-1"><span className="block m-body text-m-text">{l}</span><span className="block m-caption text-m-text-muted">{contactMeta[c][2]}</span></span>
                  <span className={`w-[22px] h-[22px] rounded-full border-2 grid place-items-center shrink-0 ${contact === c ? 'border-m-primary' : 'border-m-outline'}`}>{contact === c && <span className="w-[10px] h-[10px] rounded-full bg-m-primary" />}</span>
                </button>
              )
            })}
          </Card>
        </Field>
      </div>
      <div className="bg-m-surface border-t border-m-border px-4 pt-3 pb-[34px]">
        <Button full state={submitting ? 'loading' : 'normal'}>İlanı yayınla</Button>
      </div>
    </Screen>
  )
}

/* ---------- İlanlarım ---------- */
type Mine = Ad & { status: 'active' | 'sold' | 'expired'; views: number }
const mine: Mine[] = [
  { ...ads[0], status: 'active', views: 184 },
  { ...ads[1], status: 'active', views: 62 },
  { ...ads[3], status: 'sold', views: 240, date: '2 Kas 2026' },
  { ...ads[6], status: 'expired', views: 97, date: '12 Eki 2026' },
]

export function MyAds({ state = 'ready', initialTab = 'active', confirm }: { state?: DataState; initialTab?: 'active' | 'closed'; confirm?: boolean }) {
  const [tab, setTab] = useState(initialTab)
  const [items, setItems] = useState(mine)
  const [ask, setAsk] = useState<number | null>(confirm ? 1 : null)
  const list = items.filter((m) => (tab === 'active' ? m.status === 'active' : m.status !== 'active'))
  const counts = { active: items.filter((m) => m.status === 'active').length, closed: items.filter((m) => m.status !== 'active').length }
  const target = items.find((m) => m.id === ask)
  return (
    <Screen overlay={target && (
      <Sheet title="Satıldı olarak işaretle" onClose={() => setAsk(null)}>
        <p className="m-body text-m-text-muted">"{target.title}" ilanı kapatılacak ve listelerde görünmeyecek. Bu işlem geri alınamaz.</p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => setAsk(null)}>Vazgeç</Button>
          <Button onClick={() => { setItems(items.map((m) => (m.id === ask ? { ...m, status: 'sold' } : m))); setAsk(null) }}>Satıldı</Button>
        </div>
      </Sheet>
    )}>
      <TopBar title="İlanlarım" />
      <Tabs items={[['active', `Aktif · ${counts.active}`], ['closed', `Kapanmış · ${counts.closed}`]]} value={tab} onChange={setTab} />
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-4 flex flex-col gap-3 m-stagger">
        {state === 'loading' && [0, 1, 2].map((i) => <Card key={i} className="p-3 flex gap-3"><Skeleton className="w-[88px] h-[88px] rounded-[12px]" /><div className="flex-1 flex flex-col gap-2 py-1"><Skeleton className="h-4 w-4/5" /><Skeleton className="h-4 w-1/3" /><Skeleton className="h-3 w-1/2" /></div></Card>)}
        {state === 'error' && <div className="pt-12"><ErrorState /></div>}
        {(state === 'empty' || (state === 'ready' && list.length === 0)) && (
          <div className="pt-8"><EmptyState icon={Package} title={tab === 'active' ? 'Aktif ilanın yok' : 'Kapanmış ilan yok'} text={tab === 'active' ? 'Kullanmadığın eşyaları birkaç adımda ilana çıkar.' : 'Satılan veya süresi dolan ilanların burada görünür.'} action="İlan ver" /></div>
        )}
        {state === 'ready' && list.map((m) => (
          <Card key={m.id} className="p-3">
            <div className="flex gap-3">
              <div className={`w-[88px] h-[88px] rounded-[12px] overflow-hidden bg-m-surface-muted shrink-0 ${m.status !== 'active' ? 'opacity-55 grayscale' : ''}`}><img src={img(m.img, 200, 200)} alt={m.title} className="w-full h-full object-cover" /></div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start gap-1">
                  <div className="m-label text-m-text line-clamp-2 flex-1">{m.title}</div>
                  <span className="-mt-2"><IconButton icon={MoreVertical} label="Seçenekler" /></span>
                </div>
                {m.price && <div className="m-label text-m-text">{m.price}</div>}
                <div className="mt-1 flex items-center gap-2">
                  {m.status === 'active' ? <Badge tone="success">Yayında</Badge> : m.status === 'sold' ? <Badge tone="neutral">Satıldı</Badge> : <Badge tone="warning">Süresi doldu</Badge>}
                  <span className="m-caption text-m-text-muted flex items-center gap-1"><Eye size={12} />{m.views}</span>
                </div>
              </div>
            </div>
            <div className="mt-3 pt-3 border-t border-m-border flex items-center justify-between gap-2">
              <span className="m-caption text-m-text-muted truncate">{m.status === 'active' ? `Yayın: ${m.date}` : `Kapandı: ${m.date}`}</span>
              {m.status === 'active' ? (
                <span className="-my-2"><Button variant="text" icon={CheckCircle2} onClick={() => setAsk(m.id)}>Satıldı olarak işaretle</Button></span>
              ) : (
                <span className="-my-2"><Button variant="text">Yeniden yayınla</Button></span>
              )}
            </div>
          </Card>
        ))}
      </div>
    </Screen>
  )
}
