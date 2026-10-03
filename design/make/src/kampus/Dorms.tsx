import { useState, type CSSProperties } from 'react'
import {
  List, Map as MapIcon, SlidersHorizontal, Star, RefreshCw, Phone as PhoneIcon, Globe, Mail, BedDouble, Wifi,
  Utensils, Bus, ShieldCheck, ChevronLeft, SearchX, Heart,
} from 'lucide-react'
import {
  Badge, Button, Card, EmptyState, ErrorState, MiniMap, Rating, Skeleton, TopBar, IconButton, Screen, Segmented, FilterChips,
  BaseMap, PriceMarker, ReviewSection, FadeSwap, ReportSheet, WriteReviewSheet, type DataState, type Review,
} from './m3'

const img = (id: string, w = 720, h = 420) => `https://images.unsplash.com/${id}?w=${w}&h=${h}&fit=crop&auto=format`

/* ---------- Data ---------- */
type Dorm = { id: number; name: string; type: 'KYK' | 'Özel'; gender: string; min: number; max: number; rating: number; reviews: number; updated: string; dist: string; img: string; x: number; y: number }
const dorms: Dorm[] = [
  { id: 1, name: 'Hazar KYK Yurdu', type: 'KYK', gender: 'Erkek', min: 950, max: 1450, rating: 3.8, reviews: 214, updated: '18 Kas 2026', dist: 'Kampüse 1,1 km', img: 'photo-1555854877-bab0e564b8d5', x: 22, y: 64 },
  { id: 2, name: 'Fırat Kız Öğrenci Yurdu', type: 'KYK', gender: 'Kız', min: 950, max: 1450, rating: 4.1, reviews: 186, updated: '20 Kas 2026', dist: 'Kampüs içi', img: 'photo-1522708323590-d24dbb6b0267', x: 70, y: 30 },
  { id: 3, name: 'Akademi Erkek Yurdu', type: 'Özel', gender: 'Erkek', min: 7500, max: 11000, rating: 4.4, reviews: 92, updated: '22 Kas 2026', dist: 'Kampüse 600 m', img: 'photo-1505693416388-ac5ce068fe85', x: 48, y: 46 },
  { id: 4, name: 'Harput Kız Yurdu', type: 'Özel', gender: 'Kız', min: 8500, max: 13500, rating: 4.6, reviews: 58, updated: '15 Kas 2026', dist: 'Kampüse 2,3 km', img: 'photo-1560448204-e02f11c3d0e2', x: 78, y: 72 },
]
const tl = (n: number) => n.toLocaleString('tr-TR') + ',00 TL'
const short = (n: number) => (n >= 1000 ? (n / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' B' : String(n))
const reviewData: Review[] = [
  { name: 'Mert Aydın', time: '2 gün önce', rating: 5, text: 'Odalar temiz, internet hızlı. Kampüse yürüyerek 8 dakika.' },
  { name: 'Burak Çelik', time: '1 hafta önce', rating: 4, text: 'Yemekler iyi ama sıcak su akşamları bazen kesiliyor.' },
  { name: 'Kerem Doğan', time: '3 hafta önce', rating: 3, text: 'Fiyat biraz yüksek, yine de güvenlik ve ulaşım açısından memnunum.' },
]
const reviewStats = { avg: 4.4, count: 92, dist: [58, 24, 10, 5, 3] }

/* ---------- Yurtlar listesi ---------- */
function DormCard({ d }: { d: Dorm }) {
  return (
    <Card className="overflow-hidden">
      <div className="relative h-[140px] bg-m-surface-muted">
        <img src={img(d.img)} alt={d.name} className="w-full h-full object-cover" />
        <span className="absolute left-3 top-3 flex gap-1.5">
          <span className={`h-6 px-2 rounded-[8px] m-small inline-flex items-center ${d.type === 'KYK' ? 'bg-m-primary text-m-on-primary' : 'bg-m-inverse-surface text-m-inverse-text'}`}>{d.type === 'KYK' ? 'Devlet (KYK)' : 'Özel'}</span>
          <Badge>{d.gender}</Badge>
        </span>
        <span className="absolute right-2 top-2"><IconButton icon={Heart} label="Kaydet" tone="surface" /></span>
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="m-heading text-m-text truncate">{d.name}</div>
            <div className="m-caption text-m-text-muted">{d.dist}</div>
          </div>
          <span className="flex items-center gap-1 m-label text-m-text shrink-0"><Star size={16} className="fill-m-warning text-m-warning" />{d.rating.toFixed(1).replace('.', ',')}<span className="m-caption text-m-text-muted">({d.reviews})</span></span>
        </div>
        <div className="mt-3 pt-3 border-t border-m-border flex items-end justify-between">
          <div>
            <div className="m-caption text-m-text-muted">Aylık</div>
            <div className="m-label text-m-text">{tl(d.min)} – {tl(d.max)}</div>
          </div>
          <div className="m-caption text-m-text-muted flex items-center gap-1"><RefreshCw size={12} />{d.updated}</div>
        </div>
      </div>
    </Card>
  )
}

export function DormList({ state = 'ready', initialView = 'list' }: { state?: DataState; initialView?: 'list' | 'map' }) {
  const [view, setView] = useState(initialView)
  const [type, setType] = useState<'all' | 'KYK' | 'Özel'>('all')
  const [price, setPrice] = useState(0)
  const ranges: [string, number, number][] = [['Tüm fiyatlar', 0, 1e9], ['2.000 TL altı', 0, 2000], ['2.000–10.000 TL', 2000, 10000], ['10.000 TL üstü', 10000, 1e9]]
  const [, lo, hi] = ranges[price]
  const list = dorms.filter((d) => (type === 'all' || d.type === type) && d.max >= lo && d.min <= hi)
  const [sel, setSel] = useState(3)
  const picked = list.find((d) => d.id === sel)
  return (
    <Screen>
      <div className="bg-m-surface relative z-10 shrink-0">
        <TopBar title="Yurtlar" right={SlidersHorizontal} />
        <div className="px-4 pt-3"><Segmented items={[['all', 'Tümü'], ['KYK', 'Devlet (KYK)'], ['Özel', 'Özel']]} value={type} onChange={setType} /></div>
        <div className="py-3 flex items-center gap-2 pr-4">
          <div className="flex-1 min-w-0 [mask-image:linear-gradient(to_right,black_88%,transparent)]"><FilterChips items={ranges.map((r) => r[0])} value={price} onChange={setPrice} /></div>
          <div className="w-[96px] shrink-0"><Segmented iconOnly items={[['list', 'Liste görünümü', List], ['map', 'Harita görünümü', MapIcon]]} value={view} onChange={setView} /></div>
        </div>
      </div>

      {state === 'loading' && (
        <div className="flex-1 overflow-hidden px-4 flex flex-col gap-3" aria-busy="true">
          {[0, 1].map((i) => <Card key={i} className="overflow-hidden shrink-0"><Skeleton className="h-[140px] rounded-none" /><div className="p-4 flex flex-col gap-2"><Skeleton className="h-5 w-3/5" /><Skeleton className="h-4 w-2/5" /><Skeleton className="h-5 w-4/5 mt-2" /></div></Card>)}
        </div>
      )}
      {state === 'error' && <div className="flex-1 pt-10"><ErrorState /></div>}
      {(state === 'empty' || (state === 'ready' && list.length === 0)) && (
        <div className="flex-1 pt-6"><EmptyState icon={SearchX} title="Bu filtrelere uygun yurt yok" text="Fiyat aralığını genişletmeyi veya yurt türünü değiştirmeyi dene." action="Filtreleri temizle" onAction={() => { setType('all'); setPrice(0) }} /></div>
      )}
      {/* Liste ↔ harita çapraz solarak geçer */}
      {state === 'ready' && list.length > 0 && <FadeSwap value={view} className="flex-1 min-h-0 flex flex-col">{(v) => v === 'list' ? (
        <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-6 flex flex-col gap-3 m-stagger">
          <div className="m-caption text-m-text-muted">{list.length} yurt · Fiyatlar yurtlar tarafından güncellenir</div>
          {list.map((d) => <div key={d.id} className="shrink-0"><DormCard d={d} /></div>)}
        </div>
      ) : (
        <div className="relative flex-1 overflow-hidden">
          <BaseMap />
          {list.map((d, i) => (
            <span key={d.id} className="absolute" style={{ left: `${d.x}%`, top: `${d.y}%`, '--i': i } as CSSProperties}>
              <PriceMarker label={`${short(d.min)}+ TL`} active={sel === d.id} onClick={() => setSel(d.id)} />
            </span>
          ))}
          {picked && (
            <div key={picked.id} className="absolute inset-x-4 bottom-4 m-snack-in">
              <Card className="p-3 flex gap-3 m-float">
                <div className="w-[88px] h-[88px] rounded-[12px] overflow-hidden bg-m-surface-muted shrink-0"><img src={img(picked.img, 200, 200)} alt={picked.name} className="w-full h-full object-cover" /></div>
                <div className="min-w-0 flex-1">
                  <Badge tone={picked.type === 'KYK' ? 'primary' : 'neutral'}>{picked.type === 'KYK' ? 'Devlet (KYK)' : 'Özel'}</Badge>
                  <div className="m-label text-m-text mt-1 truncate">{picked.name}</div>
                  <div className="m-caption text-m-text-muted truncate">{tl(picked.min)} – {tl(picked.max)}</div>
                  <div className="m-caption text-m-text flex items-center gap-1"><Star size={12} className="fill-m-warning text-m-warning" />{picked.rating.toFixed(1).replace('.', ',')} · {picked.dist}</div>
                </div>
              </Card>
            </div>
          )}
        </div>
      )}</FadeSwap>}
    </Screen>
  )
}

/* ---------- Ortak yorum bölümü (yurt) ---------- */
export type ReviewSheetMode = 'write' | 'write-sending' | 'report' | 'report-error' | 'report-sending' | 'report-sent'
function ReviewSheets({ mode, onClose, onWrite }: { mode?: ReviewSheetMode; onClose: () => void; onWrite?: () => void }) {
  void onWrite
  if (!mode) return null
  if (mode.startsWith('write')) return <WriteReviewSheet onClose={onClose} sending={mode === 'write-sending'} />
  return <ReportSheet onClose={onClose} error={mode === 'report-error'} sending={mode === 'report-sending'} sent={mode === 'report-sent'} />
}

export function Reviews({ state = 'ready', sheet }: { state?: DataState; sheet?: ReviewSheetMode }) {
  const [open, setOpen] = useState<ReviewSheetMode | undefined>(sheet)
  return (
    <Screen overlay={<ReviewSheets mode={open} onClose={() => setOpen(undefined)} />}>
      <TopBar title="Yorumlar" />
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pt-4 pb-6">
        <div className="m-caption text-m-text-muted mb-3">Akademi Erkek Yurdu</div>
        <ReviewSection state={state} {...reviewStats} reviews={reviewData} onReport={() => setOpen('report')} onWrite={() => setOpen('write')} />
      </div>
      {(state === 'ready' || state === 'empty') && (
        <div className="shrink-0 bg-m-surface border-t border-m-border px-4 pt-3 pb-[34px]">
          <Button full onClick={() => setOpen('write')}>Yorum yaz</Button>
        </div>
      )}
    </Screen>
  )
}

/* ---------- Yurt detayı ---------- */
const gallery = ['photo-1505693416388-ac5ce068fe85', 'photo-1555854877-bab0e564b8d5', 'photo-1522771739844-6a9f6d5f14af', 'photo-1584622650111-993a426fbf0a']
export function DormDetail({ state = 'ready' }: { state?: DataState }) {
  const [photo, setPhoto] = useState(0)
  const [open, setOpen] = useState<ReviewSheetMode | undefined>()
  const d = dorms[2]
  if (state === 'loading')
    return (
      <div aria-busy="true">
        <Skeleton className="h-[280px] rounded-none" />
        <div className="p-4 flex flex-col gap-3"><Skeleton className="h-6 w-24" /><Skeleton className="h-7 w-3/4" /><Skeleton className="h-4 w-1/2" /><Skeleton className="h-[180px] rounded-[20px] mt-2" /><Skeleton className="h-[120px] rounded-[20px]" /></div>
      </div>
    )
  if (state === 'error') return (<><TopBar title="Yurt" /><div className="pt-16"><ErrorState /></div></>)
  return (
    <Screen overlay={<ReviewSheets mode={open} onClose={() => setOpen(undefined)} />}>
    <div className="flex-1 overflow-y-auto no-scrollbar pb-[34px]">
      <div className="relative h-[280px] bg-m-surface-muted">
        <div className="flex h-full overflow-x-auto snap-x snap-mandatory no-scrollbar" onScroll={(e) => setPhoto(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
          {gallery.map((g, i) => <img key={g} src={img(g, 800, 560)} alt={`${d.name} fotoğraf ${i + 1}`} className="w-full h-full object-cover shrink-0 snap-start" />)}
        </div>
        <div className="absolute inset-x-0 top-0 p-2 flex justify-between">
          <IconButton icon={ChevronLeft} label="Geri" tone="surface" />
          <IconButton icon={Heart} label="Kaydet" tone="surface" />
        </div>
        <span className="absolute right-3 bottom-3 h-7 px-2.5 rounded-full bg-m-inverse-surface text-m-inverse-text m-caption font-semibold inline-flex items-center overflow-hidden tabular-nums"><span key={photo} className="m-num">{photo + 1}</span>&nbsp;/ {gallery.length}</span>
      </div>
      <div className="px-4 pt-4">
        <div className="flex gap-2"><Badge tone="neutral">Özel</Badge><Badge tone="neutral">Erkek</Badge><Badge tone="success">Boş yer var</Badge></div>
        <h1 className="m-title text-m-text mt-3">{d.name}</h1>
        <div className="mt-1 flex items-center gap-2"><Rating value={d.rating} /><span className="m-caption text-m-text-muted">· {d.reviews} yorum · {d.dist}</span></div>
        <div className="mt-1 m-caption text-m-text-muted flex items-center gap-1"><RefreshCw size={12} />Fiyatlar {d.updated} tarihinde güncellendi</div>

        <div className="mt-5 grid grid-cols-4 gap-2">
          {[[Wifi, 'Wi-Fi'], [Utensils, '2 öğün'], [Bus, 'Servis'], [ShieldCheck, '7/24 güvenlik']].map(([I, l]) => {
            const Icon = I as typeof Wifi
            return <div key={l as string} className="h-[72px] rounded-[20px] bg-m-surface-muted flex flex-col items-center justify-center gap-1.5 text-m-text"><Icon size={20} className="text-m-primary" /><span className="m-caption text-center leading-[14px]">{l as string}</span></div>
          })}
        </div>

        <h2 className="m-heading text-m-text mt-6 mb-3">Oda tipleri ve fiyatlar</h2>
        <Card>
          {[['Tek kişilik', 'Banyolu, çalışma masalı', 11000, true], ['İki kişilik', 'Banyolu', 9000, true], ['Üç kişilik', 'Ortak banyo', 7500, false]].map(([t, s, p, ok], i) => (
            <div key={t as string} className={`min-h-[64px] px-4 flex items-center gap-3 ${i < 2 ? 'border-b border-m-border' : ''}`}>
              <BedDouble size={20} className="text-m-text-muted shrink-0" />
              <div className="flex-1 min-w-0"><div className="m-label text-m-text">{t as string}</div><div className="m-caption text-m-text-muted">{s as string}</div></div>
              <div className="text-right"><div className="m-label text-m-text">{tl(p as number)}</div><div className={`m-caption ${ok ? 'text-m-success' : 'text-m-danger'}`}>{ok ? 'Müsait' : 'Dolu'}</div></div>
            </div>
          ))}
        </Card>
        <p className="m-caption text-m-text-muted mt-2">Aylık fiyatlar · 10 ay sözleşme · Depozito 1 aylık</p>

        <h2 className="m-heading text-m-text mt-6 mb-3">İletişim</h2>
        <Card>
          {[[PhoneIcon, '(0424) 238 45 67'], [Mail, 'bilgi@akademiyurt.com'], [Globe, 'akademiyurt.com']].map(([I, t], i) => {
            const Icon = I as typeof Mail
            return <button key={t as string} className={`w-full min-h-[52px] px-4 flex items-center gap-3 m-body text-m-primary text-left ${i < 2 ? 'border-b border-m-border' : ''}`}><Icon size={18} />{t as string}</button>
          })}
        </Card>

        <h2 className="m-heading text-m-text mt-6 mb-3">Konum</h2>
        <MiniMap place="Üniversite Mah., Elazığ" distance="600 m" />

        <div className="mt-6 flex items-center justify-between">
          <h2 className="m-heading text-m-text">Puan ve yorumlar</h2>
          <Button variant="text">Tümü</Button>
        </div>
        <div className="mt-2"><ReviewSection {...reviewStats} reviews={reviewData} limit={2} sort={false} onReport={() => setOpen('report')} /></div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => setOpen('write')}>Yorum yaz</Button>
          <Button><PhoneIcon size={18} />Ara</Button>
        </div>
      </div>
    </div>
    </Screen>
  )
}
