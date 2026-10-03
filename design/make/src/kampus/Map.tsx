import { useState, type CSSProperties } from 'react'
import { Navigation, Clock, Locate, Layers, Route, Footprints, Flag, Play, ChevronLeft, Share2, Bookmark, Phone as PhoneIcon, MapPinOff } from 'lucide-react'
import {
  Badge, Button, Card, CommentRow, ErrorState, IconButton, Rating, SearchBar, Img, Skeleton, TopBar, FilterChips, Sheet,
  BaseMap, MapMarker, placeKinds, type PlaceKind,
} from './m3'

const img = (id: string, w = 600, h = 360) => `https://images.unsplash.com/${id}?w=${w}&h=${h}&fit=crop&auto=format`

type Kind = PlaceKind
const kinds = placeKinds
const places: { id: number; name: string; kind: Kind; x: number; y: number }[] = [
  { id: 1, name: 'Mühendislik Fakültesi', kind: 'fac', x: 28, y: 30 },
  { id: 2, name: 'Fen Fakültesi', kind: 'fac', x: 62, y: 22 },
  { id: 3, name: 'Tıp Fakültesi', kind: 'fac', x: 76, y: 52 },
  { id: 4, name: 'Merkez Yemekhane', kind: 'food', x: 46, y: 46 },
  { id: 5, name: 'Kampüs Kafe', kind: 'food', x: 20, y: 58 },
  { id: 6, name: 'Ring Durağı — Rektörlük', kind: 'transit', x: 52, y: 66 },
  { id: 7, name: 'Ziraat Bankası ATM', kind: 'atm', x: 38, y: 62 },
  { id: 8, name: 'Mediko-Sosyal Merkezi', kind: 'health', x: 70, y: 76 },
  { id: 9, name: 'Hazar KYK Yurdu', kind: 'dorm', x: 16, y: 82 },
  { id: 10, name: 'Fırat Kız Öğrenci Yurdu', kind: 'dorm', x: 84, y: 30 },
]

/* ---------- Harita sekmesi ---------- */
export type MapState = 'ready' | 'loading' | 'error' | 'denied'
const layerKeys = Object.keys(kinds) as Kind[]

export function MapTab({ initialPlace, initialLayer = 'all', state = 'ready' }: { initialPlace?: number; initialLayer?: Kind | 'all'; state?: MapState }) {
  const [layer, setLayer] = useState<Kind | 'all'>(initialLayer)
  const [sel, setSel] = useState<number | undefined>(initialPlace)
  const shown = state === 'ready' ? places.filter((p) => layer === 'all' || p.kind === layer) : []
  const fab = 'w-12 h-12 rounded-[12px] bg-m-surface grid place-items-center text-m-text m-float'
  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className={state === 'loading' || state === 'error' ? 'absolute inset-0 opacity-40 grayscale' : 'absolute inset-0'}><BaseMap /></div>
      {state === 'loading' && <div className="absolute inset-0 m-skel opacity-60" aria-busy="true" />}
      {shown.map((p, i) => (
        <span key={`${layer}-${p.id}`} className="absolute" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
          <MapMarker kind={p.kind} label={p.name} active={sel === p.id} onClick={() => setSel(p.id)} i={i} />
        </span>
      ))}
      {state === 'ready' && <span className="absolute left-[44%] top-[56%] w-4 h-4 rounded-full bg-m-primary ring-2 ring-m-surface outline outline-[10px] outline-m-primary-container" aria-label="Konumun" />}

      <div className="absolute inset-x-0 top-0 pt-2">
        <div className="px-4 [&>div]:bg-m-surface [&>div]:m-float"><SearchBar placeholder="Mekan, fakülte, durak ara" /></div>
        <div className="mt-2">
          {state === 'loading' ? (
            <div className="flex gap-2 px-4 overflow-hidden">{[72, 112, 84, 96].map((w) => <Skeleton key={w} className="h-11 rounded-full shrink-0" style={{ width: w }} />)}</div>
          ) : (
            <FilterChips
              items={['Tümü', ...layerKeys.map((k) => kinds[k].label)]}
              icons={[undefined, ...layerKeys.map((k) => kinds[k].icon)]}
              value={layer === 'all' ? 0 : layerKeys.indexOf(layer) + 1}
              onChange={(i) => { setLayer(i ? layerKeys[i - 1] : 'all'); setSel(undefined) }}
            />
          )}
        </div>
      </div>

      {state === 'ready' && !sel && (
        <div className="absolute right-4 bottom-4 flex flex-col gap-2">
          <button aria-label="Katmanlar" className={fab}><Layers size={20} /></button>
          <button aria-label="Konumum" className={fab}><Locate size={20} /></button>
        </div>
      )}

      {state === 'error' && (
        <div className="absolute inset-x-4 top-1/2 -translate-y-1/2"><Card className="m-float"><ErrorState compact /></Card></div>
      )}
      {state === 'denied' && (
        <div className="absolute inset-x-4 bottom-4">
          <Card className="p-4 m-float">
            <div className="flex gap-3">
              <span className="w-11 h-11 rounded-full bg-m-warning-container text-m-on-warning-container grid place-items-center shrink-0"><MapPinOff size={22} /></span>
              <div className="min-w-0">
                <div className="m-heading text-m-text">Konum izni verilmedi</div>
                <p className="m-body text-m-text-muted mt-1">Yakınındaki mekanları ve yol tarifini gösterebilmemiz için konumuna erişmemiz gerekiyor.</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button variant="outline">Şimdi değil</Button>
              <Button icon={Locate}>İzin ver</Button>
            </div>
          </Card>
        </div>
      )}

      {state === 'ready' && sel && <PlaceSheet key={sel} id={sel} onClose={() => setSel(undefined)} />}
    </div>
  )
}

/* ---------- Mekan detayı (alt sayfa) ---------- */
function PlaceSheet({ id, onClose }: { id: number; onClose: () => void }) {
  const p = places.find((x) => x.id === id)!
  const K = kinds[p.kind]
  return (
    <Sheet scrim={false} onClose={onClose}>
      <div className="flex items-start gap-3">
        <span className={`w-11 h-11 rounded-full grid place-items-center shrink-0 ${K.cls}`}><K.icon size={20} /></span>
        <div className="flex-1 min-w-0">
          <h2 className="m-heading text-m-text">{p.name}</h2>
          <div className="m-caption text-m-text-muted">{K.label} · Yürüyerek 4 dk · 300 m</div>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2"><Rating value={4.2} /><span className="m-caption text-m-text-muted">(128)</span></div>
      <div className="mt-2 flex items-start gap-2 m-caption">
        <Clock size={16} className="text-m-text-muted shrink-0 mt-px" />
        <span><span className="text-m-success font-semibold">Açık</span><span className="text-m-text-muted"> · 11:30–14:00, 16:30–19:00 · Hafta içi</span></span>
      </div>
      <div className="mt-4 grid grid-cols-[1fr_auto_auto] gap-2">
        <Button full icon={Navigation}>Yol tarifi al</Button>
        <IconButton icon={Bookmark} label="Kaydet" tone="muted" />
        <IconButton icon={Share2} label="Paylaş" tone="muted" />
      </div>
      <div className="mt-4 flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4">
        {['photo-1567521464027-f127ff144326', 'photo-1555396273-367ea4eb4db5', 'photo-1498837167922-ddd27525d352'].map((ph) => (
          <div key={ph} className="w-[200px] h-[120px] shrink-0 rounded-[20px] overflow-hidden bg-m-surface-muted">
            <Img id={ph} w={400} h={240} />
          </div>
        ))}
      </div>
      <div className="mt-5 flex items-center justify-between">
        <h3 className="m-heading text-m-text">Yorumlar</h3>
        <Button variant="text">Yorum yaz</Button>
      </div>
      <div className="divide-y divide-m-border">
        <CommentRow name="Can Yıldız" time="Bugün" rating={4} text="Öğle saatinde 10 dk sıra var ama yemekler sıcak ve doyurucu." />
        <CommentRow name="Elif Şahin" time="2 gün önce" rating={5} text="45,00 TL'ye dört kap yemek, kampüste en mantıklısı." />
      </div>
      <div className="mt-2 min-h-11 flex items-center gap-2 m-caption text-m-text-muted"><PhoneIcon size={16} />(0424) 237 00 00 · Dahili 4410</div>
    </Sheet>
  )
}

/* ---------- Turlar ---------- */
const tours = [
  { id: 1, title: 'İlk gün turu', desc: 'Yeni gelenler için olmazsa olmazlar', time: '35 dk', stops: 6, km: '2,1 km', img: 'photo-1562774053-701939374585', tag: 'Önerilen' },
  { id: 2, title: 'Tarihi Fırat', desc: '1975\'ten bugüne kampüsün hikâyesi', time: '50 dk', stops: 8, km: '3,4 km', img: 'photo-1541339907198-e08756dedf3f' },
  { id: 3, title: 'Yemek ve kafe rotası', desc: 'Uygun fiyatlı lezzet durakları', time: '25 dk', stops: 5, km: '1,6 km', img: 'photo-1554118811-1e0d58224f24' },
]

export function ToursList() {
  return (
    <div className="pb-6">
      <TopBar title="Kampüs turları" />
      <p className="px-4 mt-4 m-body text-m-text-muted">Kampüsü sesli rehber ve duraklarla keşfet.</p>
      <div className="px-4 mt-4 flex flex-col gap-3 m-stagger">
        {tours.map((t) => (
          <Card key={t.id} className="overflow-hidden">
            <div className="relative h-[140px] bg-m-surface-muted">
              <img src={img(t.img, 720, 280)} alt={t.title} className="w-full h-full object-cover" />
              {t.tag && <span className="absolute left-3 top-3"><Badge>{t.tag}</Badge></span>}
            </div>
            <div className="p-4">
              <div className="m-heading text-m-text">{t.title}</div>
              <div className="m-caption text-m-text-muted mt-1">{t.desc}</div>
              <div className="mt-3 flex gap-4 m-caption text-m-text">
                <span className="flex items-center gap-1.5"><Clock size={14} className="text-m-text-muted" />{t.time}</span>
                <span className="flex items-center gap-1.5"><Flag size={14} className="text-m-text-muted" />{t.stops} durak</span>
                <span className="flex items-center gap-1.5"><Footprints size={14} className="text-m-text-muted" />{t.km}</span>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}

const stops = [
  { n: 1, name: 'Rektörlük Binası', text: 'Kampüsün kalbi. Öğrenci İşleri zemin katta, sağ koridorda.', x: 28, y: 29, img: 'photo-1562774053-701939374585' },
  { n: 2, name: 'Merkez Kütüphane', text: '7/24 çalışma salonu sınav döneminde açık. Kimlikle giriş.', x: 46, y: 47, img: 'photo-1521587760476-6c12a4b040da' },
  { n: 3, name: 'Merkez Yemekhane', text: 'Öğle 11:30–14:00. Bakiyeni OBS üzerinden yükleyebilirsin.', x: 52, y: 66, img: 'photo-1567521464027-f127ff144326' },
  { n: 4, name: 'Kongre ve Kültür Merkezi', text: 'Konserler ve mezuniyet törenleri burada yapılıyor.', x: 74, y: 77, img: 'photo-1501281668745-f7f57925c3b4' },
]

export function TourDetail() {
  const [active, setActive] = useState(1)
  return (
    <div className="absolute inset-0 overflow-hidden flex flex-col">
      <div className="relative flex-1">
        <BaseMap />
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <polyline pathLength={1} points={stops.map((s) => `${s.x},${s.y}`).join(' ')} className="m-draw stroke-m-primary" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" vectorEffect="non-scaling-stroke" />
        </svg>
        {stops.map((s, i) => (
          <button
            key={s.n}
            onClick={() => setActive(s.n)}
            style={{ left: `${s.x}%`, top: `${s.y}%`, '--i': i * 3 + 2 } as CSSProperties}
            aria-label={`Durak ${s.n}: ${s.name}`}
            className="absolute w-11 h-11 -translate-x-1/2 -translate-y-1/2 grid place-items-center"
          >
            <span className={`m-pin grid place-items-center rounded-full m-label m-float ${active === s.n ? 'w-10 h-10 bg-m-primary text-m-on-primary ring-2 ring-m-surface' : 'w-8 h-8 bg-m-surface text-m-primary border-2 border-m-primary'}`}>{s.n}</span>
          </button>
        ))}
        <div className="absolute inset-x-0 top-0 p-2 flex justify-between">
          {[ChevronLeft, Share2].map((I, i) => (
            <IconButton key={i} icon={I} tone="surface" label={i ? 'Paylaş' : 'Geri'} />
          ))}
        </div>
      </div>
      <div className="bg-m-surface border-t border-m-border rounded-t-[28px] -mt-4 relative pb-[34px]">
        <div className="h-6 grid place-items-center"><span className="w-9 h-1 rounded-full bg-m-outline" /></div>
        <div className="px-4 flex items-end justify-between">
          <div>
            <h1 className="m-heading text-m-text">İlk gün turu</h1>
            <div className="m-caption text-m-text-muted mt-0.5 flex items-center gap-3">
              <span className="flex items-center gap-1"><Clock size={14} />35 dk</span>
              <span className="flex items-center gap-1"><Route size={14} />2,1 km</span>
              <span>Durak {active}/{stops.length}</span>
            </div>
          </div>
        </div>
        <div className="mt-3 flex gap-3 overflow-x-auto no-scrollbar px-4 snap-x snap-mandatory">
          {stops.map((s) => (
            <button
              key={s.n}
              onClick={() => setActive(s.n)}
              className={`w-[290px] shrink-0 snap-start text-left rounded-[20px] border bg-m-surface p-3 flex gap-3 ${active === s.n ? 'border-m-primary' : 'border-m-border'}`}
            >
              <div className="w-[76px] h-[76px] shrink-0 rounded-[12px] overflow-hidden bg-m-surface-muted">
                <img src={img(s.img, 160, 160)} alt={s.name} className="w-full h-full object-cover" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-m-primary text-m-on-primary grid place-items-center m-small shrink-0">{s.n}</span>
                  <span className="m-label text-m-text truncate">{s.name}</span>
                </div>
                <p className="m-caption text-m-text-muted mt-1 line-clamp-3">{s.text}</p>
              </div>
            </button>
          ))}
        </div>
        <div className="px-4 mt-4"><Button full icon={Play}>Turu başlat</Button></div>
      </div>
    </div>
  )
}
