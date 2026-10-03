import { useState } from 'react'
import { Flame, Star, Copy, QrCode, Ticket, Clock, CalendarX2, SearchX, Store, Navigation, Check, Info, ChevronRight, Leaf } from 'lucide-react'
import { Badge, Button, Card, EmptyState, ErrorState, MiniMap, Rating, Skeleton, TopBar, Segmented, FilterChips, ReviewSection, CountText, type DataState } from './m3'

function Skel({ blocks = 2 }: { blocks?: number }) {
  return (
    <div className="px-4 flex flex-col gap-3" aria-busy="true">
      {Array.from({ length: blocks }).map((_, i) => (
        <Card key={i} className="p-4 flex flex-col gap-3">
          <div className="flex justify-between"><Skeleton className="h-5 w-24" /><Skeleton className="h-5 w-20" /></div>
          {[0, 1, 2, 3].map((k) => <div key={k} className="flex justify-between"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-4 w-14" /></div>)}
        </Card>
      ))}
    </div>
  )
}

/* ---------- Yemekhane ---------- */
const days = [['Pzt', 23], ['Sal', 24], ['Çar', 25], ['Per', 26], ['Cum', 27], ['Cmt', 28], ['Paz', 29]] as const
const lunch = [
  { name: 'Mercimek çorbası', kcal: 180, r: 4.4 },
  { name: 'Etli kuru fasulye', kcal: 410, r: 4.6 },
  { name: 'Pirinç pilavı', kcal: 320, r: 4.1 },
  { name: 'Ayran', kcal: 70, r: 4.0 },
]
const dinner = [
  { name: 'Ezogelin çorbası', kcal: 170, r: 4.2 },
  { name: 'Fırın tavuk', kcal: 380, r: 4.5 },
  { name: 'Bulgur pilavı', kcal: 290, r: 3.9 },
  { name: 'Sütlaç', kcal: 240, r: 4.7, veg: true },
]
const week = [
  ['Pzt 23', 'Etli kuru fasulye', 'Fırın tavuk'],
  ['Sal 24', 'Tavuk sote', 'Karnıyarık'],
  ['Çar 25', 'İzmir köfte', 'Sebzeli makarna'],
  ['Per 26', 'Etli nohut', 'Tavuk şiş'],
  ['Cum 27', 'Orman kebabı', 'Mantı'],
]

function Meal({ title, time, items, price }: { title: string; time: string; items: typeof lunch; price: string }) {
  const total = items.reduce((a, b) => a + b.kcal, 0)
  return (
    <Card className="overflow-hidden">
      <div className="px-4 py-3 flex items-center justify-between border-b border-m-border">
        <div>
          <div className="m-heading text-m-text">{title}</div>
          <div className="m-caption text-m-text-muted flex items-center gap-1"><Clock size={13} />{time}</div>
        </div>
        <div className="text-right">
          <div className="m-label text-m-text">{price}</div>
          <div className="m-caption text-m-text-muted">{total} kcal</div>
        </div>
      </div>
      {items.map((d, i) => (
        <button key={d.name} className={`w-full min-h-[56px] px-4 flex items-center gap-3 text-left ${i < items.length - 1 ? 'border-b border-m-border' : ''}`}>
          <div className="flex-1 min-w-0">
            <div className="m-body text-m-text flex items-center gap-1.5">{d.name}{'veg' in d && <Leaf size={14} className="text-m-success" />}</div>
            <div className="m-caption text-m-text-muted flex items-center gap-1"><Flame size={12} />{d.kcal} kcal</div>
          </div>
          <span className="flex items-center gap-1 m-caption text-m-text"><Star size={14} className="fill-m-warning text-m-warning" />{d.r.toFixed(1).replace('.', ',')}</span>
          <ChevronRight size={18} className="text-m-text-muted" />
        </button>
      ))}
    </Card>
  )
}

export function Dining({ state = 'ready', initialView = 'day' }: { state?: DataState; initialView?: 'day' | 'week' }) {
  const [view, setView] = useState(initialView)
  const [day, setDay] = useState(0)
  return (
    <div className="pb-6">
      <TopBar title="Yemekhane" />
      <div className="mt-4 px-4"><Segmented items={[['day', 'Günlük'], ['week', 'Haftalık']]} value={view} onChange={setView} /></div>
      {view === 'day' && (
        <div className="mt-3 mx-4 relative grid grid-cols-7 gap-1">
          {/* Seçili gün göstergesi yayla kayar */}
          <span aria-hidden className={`absolute left-0 top-0 h-[68px] w-[calc((100%-24px)/7)] rounded-[12px] m-spring m-tr ${day > 4 ? 'bg-m-outline' : 'bg-m-primary'}`} style={{ transform: `translateX(calc(${day} * (100% + 4px)))` }} />
          {days.map(([d, n], i) => {
            const closed = i > 4
            const on = i === day
            return (
              <button key={d} onClick={() => setDay(i)} aria-label={closed ? `${d} ${n}, kapalı` : `${d} ${n}`} className={`relative h-[68px] rounded-[12px] flex flex-col items-center justify-center m-tr ${on ? (closed ? 'text-m-text' : 'text-m-on-primary') : closed ? 'bg-m-surface-muted text-m-text-muted' : 'text-m-text'}`}>
                <span className="m-caption">{d}</span>
                <span className="m-label">{n}</span>
                {closed && <span className="m-small">Kapalı</span>}
              </button>
            )
          })}
        </div>
      )}
      <div className="mt-4">
        {state === 'loading' && <Skel blocks={view === 'day' ? 2 : 1} />}
        {state === 'error' && <Card className="mx-4"><ErrorState compact /></Card>}
        {(state === 'empty' || (state === 'ready' && view === 'day' && day > 4)) && (
          <EmptyState icon={CalendarX2} title="Bugün yemekhane kapalı" text="Hafta sonu ve resmî tatillerde yemek çıkmıyor. Pazartesi menüsüne göz at." action="Pazartesiye git" />
        )}
        {state === 'ready' && view === 'day' && day <= 4 && (
          <div key={day} className="px-4 flex flex-col gap-3 m-stagger">
            <div className="rounded-[12px] bg-m-primary-container px-4 py-3 m-caption text-m-text flex items-center gap-2"><Info size={16} className="text-m-primary shrink-0" />Öğrenci fiyatı 45,00 TL · Personel 90,00 TL</div>
            <Meal title="Öğle yemeği" time="11:30–14:00" items={lunch} price="45,00 TL" />
            <Meal title="Akşam yemeği" time="16:30–19:00" items={dinner} price="45,00 TL" />
          </div>
        )}
        {state === 'ready' && view === 'week' && (
          <Card className="mx-4">
            {week.map(([d, l, a], i) => (
              <div key={d} className={`px-4 py-3 flex gap-3 ${i < week.length - 1 ? 'border-b border-m-border' : ''}`}>
                <span className={`w-14 shrink-0 m-label ${i === 0 ? 'text-m-primary' : 'text-m-text'}`}>{d}</span>
                <div className="flex-1 min-w-0">
                  <div className="m-body text-m-text truncate"><span className="m-caption text-m-text-muted mr-1">Öğle</span>{l}</div>
                  <div className="m-body text-m-text truncate"><span className="m-caption text-m-text-muted mr-1">Akşam</span>{a}</div>
                </div>
                <ChevronRight size={18} className="text-m-text-muted self-center" />
              </div>
            ))}
          </Card>
        )}
      </div>
    </div>
  )
}

/* ---------- Yemek puanı ve yorumlar ---------- */
const dishReviews = [
  { name: 'Elif Şahin', time: '1 sa önce', rating: 5, text: 'Tavuk yumuşacıktı, porsiyon da yeterliydi.' },
  { name: 'Can Yıldız', time: '2 sa önce', rating: 4, text: 'Lezzetli ama biraz tuzluydu.' },
  { name: 'Burak Çelik', time: '3 sa önce', rating: 4, text: "Pilavla birlikte gayet doyurucu, 45,00 TL'ye değer." },
]

export function DishReviews({ state = 'ready' }: { state?: DataState }) {
  const [mine, setMine] = useState(0)
  return (
    <div className="pb-6">
      <TopBar title="Fırın tavuk" />
      <div className="px-4 pt-4">
        <div className="flex items-center gap-2"><Badge tone="neutral">Akşam · 23 Kas</Badge><span className="m-caption text-m-text-muted flex items-center gap-1"><Flame size={13} />380 kcal</span></div>
        <Card className="mt-4 p-4">
          <div className="m-label text-m-text">Bugünkü yemeği puanla</div>
          <div className="mt-2 flex gap-1">
            {[1, 2, 3, 4, 5].map((s) => (
              <button key={s} aria-label={`${s} yıldız`} onClick={() => setMine(s)} className="w-11 h-11 grid place-items-center">
                <Star size={28} className={s <= mine ? 'fill-m-warning text-m-warning' : 'text-m-outline'} />
              </button>
            ))}
          </div>
          {mine > 0 && <div className="mt-2"><Button full>Yorum ekle ve gönder</Button></div>}
        </Card>
        <h2 className="m-heading text-m-text mt-6 mb-3">Puan ve yorumlar</h2>
        <ReviewSection state={state} avg={4.5} count={64} dist={[68, 20, 8, 3, 1]} reviews={dishReviews} sort={false} />
      </div>
    </div>
  )
}

/* ---------- Kampanyalar ---------- */
const deals = [
  { id: 1, brand: 'Kahve Durağı', cat: 'Yeme-içme', off: '%20', title: 'Tüm sıcak içeceklerde', until: '31 Ara 2026', img: 'photo-1509042239860-f550ce710b93', dist: '1,2 km' },
  { id: 2, brand: 'Fırat Kırtasiye', cat: 'Kırtasiye', off: '%15', title: 'Defter ve kalemlerde', until: '15 Ara 2026', img: 'photo-1456735190827-d1262f71b8a3', dist: 'Kampüs girişi' },
  { id: 3, brand: 'FitLife Spor Salonu', cat: 'Spor', off: '%30', title: 'Aylık üyelikte öğrenciye özel', until: '10 Oca 2027', img: 'photo-1534438327276-14e5300c3a48', dist: '2,4 km' },
  { id: 4, brand: 'Park Elazığ Sinema', cat: 'Eğlence', off: '2 bilet', title: 'Salı günleri 1 alana 1 bedava', until: '30 Kas 2026', img: 'photo-1489599849927-2ee91cede3ba', dist: '3,1 km', soon: true },
]

export function Deals({ state = 'ready' }: { state?: DataState }) {
  const cats = ['Tümü', 'Yeme-içme', 'Kırtasiye', 'Spor', 'Eğlence']
  const [cat, setCat] = useState(0)
  const list = deals.filter((d) => cat === 0 || d.cat === cats[cat])
  return (
    <div className="pb-6">
      <TopBar title="Kampanyalar" />
      <div className="mt-4"><FilterChips items={cats} value={cat} onChange={setCat} /></div>
      <div className="mt-4">
        {state === 'loading' && (
          <div className="px-4 flex flex-col gap-3" aria-busy="true">
            {[0, 1, 2, 3].map((i) => <Card key={i} className="p-3 flex gap-3"><Skeleton className="w-[88px] h-[88px] rounded-[12px]" /><div className="flex-1 flex flex-col gap-2 pt-1"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-5 w-4/5" /><Skeleton className="h-3 w-2/5" /></div></Card>)}
          </div>
        )}
        {state === 'error' && <Card className="mx-4"><ErrorState compact /></Card>}
        {(state === 'empty' || (state === 'ready' && list.length === 0)) && (
          <EmptyState icon={SearchX} title="Bu kategoride kampanya yok" text="Yeni kampanyalar eklendiğinde haber vermemizi ister misin?" action="Bildirimleri aç" />
        )}
        {state === 'ready' && list.length > 0 && (
          <div className="px-4 flex flex-col gap-3 m-stagger">
            {list.map((d) => (
              <Card key={d.id} className="p-3 flex gap-3">
                <div className="relative w-[88px] h-[88px] shrink-0 rounded-[12px] overflow-hidden bg-m-surface-muted">
                  <img src={`https://images.unsplash.com/${d.img}?w=200&h=200&fit=crop&auto=format`} alt={d.brand} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="m-caption font-semibold text-m-text-muted truncate">{d.brand}</span>
                    <span className="h-6 px-2 rounded-[8px] bg-m-primary text-m-on-primary m-small inline-flex items-center shrink-0"><CountText>{d.off}</CountText></span>
                  </div>
                  <div className="m-label text-m-text mt-1 line-clamp-2">{d.title}</div>
                  <div className={`m-caption mt-1 flex items-center gap-1 ${d.soon ? 'text-m-warning font-semibold' : 'text-m-text-muted'}`}>
                    <Clock size={12} />{d.soon ? 'Son 3 gün · ' : ''}{d.until}'e kadar
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/* ---------- Kampanya detayı ---------- */
function QR() {
  // deterministic pseudo-random module grid
  const n = 25
  const cells: [number, number][] = []
  let seed = 7
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      seed = (seed * 9301 + 49297) % 233280
      const finder = (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9)
      if (!finder && seed / 233280 > 0.52) cells.push([x, y])
    }
  const Finder = ({ x, y }: { x: number; y: number }) => (
    <g>
      <rect x={x} y={y} width="7" height="7" className="fill-m-text" />
      <rect x={x + 1} y={y + 1} width="5" height="5" className="fill-m-surface" />
      <rect x={x + 2} y={y + 2} width="3" height="3" className="fill-m-text" />
    </g>
  )
  return (
    <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} className="w-[180px] h-[180px] rounded-[12px] bg-m-surface" role="img" aria-label="Kampanya QR kodu">
      {cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" className="fill-m-text" />)}
      <Finder x={0} y={0} /><Finder x={n - 7} y={0} /><Finder x={0} y={n - 7} />
    </svg>
  )
}

export function DealDetail({ state = 'ready', initialMode = 'qr' }: { state?: DataState; initialMode?: 'qr' | 'code' }) {
  const [mode, setMode] = useState(initialMode)
  const [copied, setCopied] = useState(false)
  const d = deals[0]
  if (state === 'loading')
    return (
      <div aria-busy="true">
        <TopBar title="Kampanya" />
        <div className="p-4 flex flex-col gap-3"><Skeleton className="h-[160px] rounded-[20px]" /><Skeleton className="h-6 w-2/3" /><Skeleton className="h-4 w-1/2" /><Skeleton className="h-[240px] rounded-[20px] mt-2" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-4/5" /></div>
      </div>
    )
  if (state === 'error') return (<><TopBar title="Kampanya" /><div className="pt-16"><ErrorState /></div></>)
  if (state === 'empty')
    return (<><TopBar title="Kampanya" /><div className="pt-16"><EmptyState icon={Ticket} title="Kampanya sona erdi" text="Kahve Durağı'nın bu kampanyası 31 Ara 2026'da bitti. Benzer kampanyalara göz at." action="Kampanyalara dön" /></div></>)
  return (
    <div className="pb-[34px]">
      <TopBar title="Kampanya" />
      <div className="relative h-[160px] bg-m-surface-muted">
        <img src={`https://images.unsplash.com/${d.img}?w=800&h=320&fit=crop&auto=format`} alt={d.brand} className="w-full h-full object-cover" />
        <span className="absolute left-4 bottom-4 h-8 px-3 rounded-[12px] bg-m-primary text-m-on-primary m-label inline-flex items-center"><CountText>{`${d.off} indirim`}</CountText></span>
      </div>
      <div className="px-4 pt-4">
        <div className="flex items-center gap-2 m-caption text-m-text-muted"><Store size={14} />{d.brand} · {d.cat}</div>
        <h1 className="m-title text-m-text mt-1">{d.title} {d.off} indirim</h1>
        <div className="mt-1 m-caption text-m-text-muted flex items-center gap-1"><Clock size={13} />{d.until} tarihine kadar geçerli</div>

        <Card className="mt-5 p-4 flex flex-col items-center">
          <div className="w-full"><Segmented items={[['qr', 'QR kod', QrCode], ['code', 'İndirim kodu', Ticket]]} value={mode} onChange={setMode} /></div>
          {mode === 'qr' ? (
            <div className="m3-light mt-4 p-3 rounded-[20px] border border-m-border bg-m-surface"><QR /></div>
          ) : (
            <div className="mt-4 w-full h-[100px] rounded-[20px] border-2 border-dashed border-m-primary bg-m-primary-container grid place-items-center">
              <span className="text-[28px] leading-[32px] font-bold tracking-[0.2em] text-m-text">FIRAT20</span>
            </div>
          )}
          <p className="m-caption text-m-text-muted mt-3 text-center">{mode === 'qr' ? 'Kasada bu kodu okut. Ekran parlaklığı otomatik artırıldı.' : 'Kasada kodu söyle veya online siparişte kullan.'}</p>
          {mode === 'code' && (
            <div className="mt-3 w-full">
              <Button full variant="secondary" onClick={() => setCopied(true)}>{copied ? <><Check key="ok" size={18} strokeWidth={2.6} className="text-m-success m-grow" />Kopyalandı</> : <><Copy key="cp" size={18} />Kodu kopyala</>}</Button>
            </div>
          )}
        </Card>

        <h2 className="m-heading text-m-text mt-6">Koşullar</h2>
        <ul className="mt-2 flex flex-col gap-2">
          {['Geçerli öğrenci kimliği göstermek zorunludur.', 'Diğer kampanyalarla birleştirilemez.', 'Kişi başı günde 1 kez kullanılabilir.', 'Paket servis siparişlerinde geçerli değildir.'].map((c) => (
            <li key={c} className="m-body text-m-text-muted flex gap-2"><Check size={18} className="text-m-success shrink-0 mt-0.5" />{c}</li>
          ))}
        </ul>

        <h2 className="m-heading text-m-text mt-6 mb-3">İşletmenin yeri</h2>
        <MiniMap place="Kahve Durağı — Çarşı, Elazığ" distance={d.dist} action={false} />
        <div className="mt-3 flex items-center gap-2"><Rating value={4.6} /><span className="m-caption text-m-text-muted">· 09:00–23:00 açık</span></div>
        <div className="mt-5"><Button full><Navigation size={18} />Yol tarifi al</Button></div>
      </div>
    </div>
  )
}
