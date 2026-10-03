import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Inbox, Plus, Play, Send, CalendarPlus, Share2, BellRing, RotateCcw, Accessibility, QrCode, Hash, List, Map as MapIcon, Bell, Megaphone, FileText, Bus, Eye, Lock, Mail, Utensils, GraduationCap, BookOpen } from 'lucide-react'
import {
  Button, IconButton, Fab, TextField, SearchBar, Select, Chip, FilterChips, Tabs, Segmented, Switch, Checkbox, Badge, StatusBadge, Card, Avatar,
  ListRow, Rating, Skeleton, EmptyState, ErrorState, Snackbar, Sheet, PhotoUploader, EventCard, ReviewSummary, ReviewItem, BaseMap, MapMarker,
  PriceMarker, MiniMap, TabBar, ActionButton, LikeButton, TopBar, LargeTitle, placeKinds, cx, type PlaceKind, type ApprovalStatus,
} from './m3'

/* Rol adı, açık, koyu — index.css ile birebir */
const palette: [string, string, string, string][] = [
  ['background', 'background', '#F8F9FB', '#111415'], ['surface', 'surface', '#FFFFFF', '#1D2021'], ['surfaceMuted', 'surface-muted', '#ECEEEF', '#272A2C'],
  ['surfaceHigh', 'surface-high', '#E7E8EA', '#323536'], ['border', 'border', '#E1E3E4', '#323536'], ['outline', 'outline', '#BFC8CC', '#40484B'],
  ['text', 'text', '#191C1D', '#E1E3E4'], ['textMuted', 'text-muted', '#40484B', '#BFC8CC'],
  ['primary', 'primary', '#00677C', '#86D1E9'], ['onPrimary', 'on-primary', '#FFFFFF', '#003642'],
  ['primaryContainer', 'primary-container', '#B2EBFF', '#004E5E'], ['onPrimaryContainer', 'on-primary-container', '#004E5E', '#B2EBFF'],
  ['secondaryContainer', 'secondary-container', '#CEE7F0', '#344A51'], ['onSecondaryContainer', 'on-secondary-container', '#344A51', '#CEE7F0'],
  ['tertiary', 'tertiary', '#585C7E', '#C1C4EB'], ['tertiaryContainer', 'tertiary-container', '#DFE0FF', '#404565'], ['onTertiaryContainer', 'on-tertiary-container', '#404565', '#DFE0FF'],
  ['inverseSurface', 'inverse-surface', '#2E3132', '#E1E3E4'], ['inverseText', 'inverse-text', '#EFF1F2', '#2E3132'],
  ['success', 'success', '#006D3A', '#69DD92'], ['successContainer', 'success-container', '#85FAAC', '#00522A'], ['onSuccessContainer', 'on-success-container', '#00522A', '#85FAAC'],
  ['warning', 'warning', '#825500', '#FFB953'], ['warningContainer', 'warning-container', '#FFDDB4', '#633F00'], ['onWarningContainer', 'on-warning-container', '#633F00', '#FFDDB4'],
  ['danger', 'danger', '#BA1A1A', '#FFB4AB'], ['dangerContainer', 'danger-container', '#FFDAD6', '#93000A'], ['onDangerContainer', 'on-danger-container', '#93000A', '#FFDAD6'],
]
const types: [string, string, string, string][] = [
  ['display', 'm-display', '32/38 · Bold · −0,5', 'Merhaba, Ayşe'],
  ['title', 'm-title', '24/30 · Bold · −0,2', 'Etkinlikler'],
  ['heading', 'm-heading', '18/24 · Semibold', 'Yaklaşan etkinlikler'],
  ['body', 'm-body', '15/22 · Regular', 'Final sınav programı Öğrenci İşleri sayfasında yayımlandı.'],
  ['label', 'm-label', '15/20 · Semibold', 'Tekrar dene'],
  ['caption', 'm-caption', '13/18 · Regular', '22 Kas 2026, 14:00 · Kongre Merkezi'],
  ['small', 'm-small', '12/16 · Semibold', 'Onay bekliyor'],
  ['tab', 'm-tab', '11/14 · Semibold', 'Etkinlikler'],
]
const radii: [string, number, string][] = [['Küçük görsel', 8, 'w-14 h-14'], ['Metin kutusu, liste satırı', 12, 'w-24 h-14'], ['Kart, görsel', 20, 'w-24 h-20'], ['Alt sayfa, büyük vurgu', 28, 'w-28 h-20'], ['Buton, chip, rozet, avatar', 999, 'w-28 h-12']]

function Block({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="py-12 grid grid-cols-[220px_1fr] gap-10">
      <div>
        <h2 className="m-heading text-m-text">{title}</h2>
        {note && <p className="m-caption text-m-text-muted mt-1">{note}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  )
}
const Cell = ({ label, children, w = 'w-[361px]' }: { label: string; children: ReactNode; w?: string }) => (
  <div className={cx(w, 'flex flex-col gap-3')}>
    <span className="m-caption text-m-text-muted">{label}</span>
    {children}
  </div>
)
const Row = ({ children }: { children: ReactNode }) => <div className="flex flex-wrap gap-x-8 gap-y-10 items-start">{children}</div>

const demoReviews = [
  { name: 'Mert Aydın', time: '2 gün önce', rating: 5, text: 'Odalar temiz, internet hızlı. Kampüse yürüyerek 8 dakika.' },
]

function Selectors() {
  const [tab, setTab] = useState('item')
  const [seg, setSeg] = useState('all')
  const [code, setCode] = useState('qr')
  const [view, setView] = useState('list')
  return (
    <Row>
      <Cell label="Sekme — ekran içi bölüm geçişi"><Tabs items={[['item', 'Eşya'], ['roommate', 'Ev arkadaşı'], ['lost', 'Kayıp eşya']]} value={tab} onChange={setTab} /></Cell>
      <Cell label="Segmented — 2–3 seçenekli görünüm geçişi"><Segmented items={[['all', 'Tümü'], ['kyk', 'Devlet (KYK)'], ['ozel', 'Özel']]} value={seg} onChange={setSeg} /></Cell>
      <Cell label="Segmented — ikonlu" w="w-[220px]"><Segmented items={[['qr', 'QR', QrCode], ['code', 'Kod', Hash]]} value={code} onChange={setCode} /></Cell>
      <Cell label="Segmented — liste / harita" w="w-[220px]"><Segmented items={[['list', 'Liste', List], ['map', 'Harita', MapIcon]]} value={view} onChange={setView} /></Cell>
      <Cell label="Chip — seçili / seçili değil / ikonlu" w="w-[361px]"><div className="flex flex-wrap gap-x-2"><Chip selected>Kampüs</Chip><Chip>Kafe</Chip><Chip icon={Utensils}>Yemek</Chip></div></Cell>
      <Cell label="Filtre chip satırı (kaydırılır)"><div className="overflow-hidden rounded-[12px]"><FilterChips items={['Tümü', 'Kampüs', 'Kafe', 'Kırtasiye', 'Spor']} /></div></Cell>
    </Row>
  )
}

function Controls() {
  const [a, setA] = useState(true)
  const [b, setB] = useState(false)
  const [c, setC] = useState(true)
  const [d, setD] = useState(false)
  return (
    <Row>
      <Cell label="Anahtar — açık / kapalı" w="w-[300px]">
        <Card className="px-4">
          <div className="flex items-center justify-between border-b border-m-border"><span className="m-label text-m-text">Etkinlik hatırlatmaları</span><Switch on={a} onChange={() => setA(!a)} label="Etkinlik hatırlatmaları" /></div>
          <div className="flex items-center justify-between"><span className="m-label text-m-text">Kampanyalar</span><Switch on={b} onChange={() => setB(!b)} label="Kampanyalar" /></div>
        </Card>
      </Cell>
      <Cell label="Onay kutusu — seçili / hata / tehlike" w="w-[300px]">
        <div>
          <Checkbox checked={c} onChange={() => setC(!c)}>KVKK aydınlatma metnini okudum.</Checkbox>
          <Checkbox error>Devam etmek için onay gerekli.</Checkbox>
          <Checkbox tone="danger" checked={!d} onChange={() => setD(!d)}>Hesabımı silmek istiyorum.</Checkbox>
        </div>
      </Cell>
    </Row>
  )
}


/* ---------- Hareket ---------- */
const durations: [string, string, number][] = [['Hızlı', 'renk, opaklık', 150], ['Normal', 'öğe girişi, chip, sekme', 250], ['Yavaş', 'alt sayfa, ekran geçişi', 400]]
const curves: [string, string, string, [number, number, number, number]][] = [
  ['Giriş', 'Ekrana gelen öğe', 'var(--m-ease-in)', [0.05, 0.7, 0.1, 1]],
  ['Çıkış', 'Ekrandan giden öğe', 'var(--m-ease-out)', [0.3, 0, 0.8, 0.15]],
  ['Genel', 'Yer değiştiren öğe', 'var(--m-ease)', [0.2, 0, 0, 1]],
]
function Curve({ c: [a, b, c2, d] }: { c: [number, number, number, number] }) {
  return (
    <svg viewBox="-4 -4 108 108" className="w-14 h-14 shrink-0" aria-hidden>
      <rect x="-4" y="-4" width="108" height="108" rx="12" className="fill-m-surface-muted" />
      <path d={`M0 100 C${a * 100} ${100 - b * 100} ${c2 * 100} ${100 - d * 100} 100 0`} className="stroke-m-primary" strokeWidth="5" fill="none" strokeLinecap="round" />
    </svg>
  )
}
function PlayBtn({ onClick, label = 'Oynat' }: { onClick: () => void; label?: string }) {
  return <Button variant="tonal" icon={Play} onClick={onClick}>{label}</Button>
}

/* İzler: nokta 0'dan sona kayar; her oynatmada yön değişir */
function Timing() {
  const [go, setGo] = useState(false)
  const track = (k: string, dur: string, ease: string) => (
    <div key={k} className="relative h-8 rounded-full bg-m-surface-muted">
      <span className="absolute left-1 top-1 w-6 h-6 rounded-full bg-m-primary" style={{ transform: go ? 'translateX(232px)' : 'none', transition: `transform ${dur} ${ease}` }} />
    </div>
  )
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between"><span className="m-label text-m-text">Süreler ve eğriler</span><PlayBtn onClick={() => setGo(!go)} label="Hepsini oynat" /></div>
      <div className="grid grid-cols-3 gap-6">
        {durations.map(([n, use, ms]) => (
          <Card key={n} className="p-4 flex flex-col gap-3">
            <div className="flex items-baseline justify-between"><span className="m-heading text-m-text">{n}</span><span className="m-label text-m-primary tabular-nums">{ms} ms</span></div>
            <span className="m-caption text-m-text-muted -mt-2">{use}</span>
            {track(n, `${ms}ms`, 'var(--m-ease)')}
          </Card>
        ))}
        {curves.map(([n, use, v, c]) => (
          <Card key={n} className="p-4 flex flex-col gap-3">
            <div className="flex items-center gap-3"><Curve c={c} /><div className="min-w-0"><div className="m-heading text-m-text">{n}</div><div className="m-caption text-m-text-muted">{use}</div><div className="m-small text-m-text-muted tabular-nums mt-0.5">({c.join(', ')})</div></div></div>
            {track(n, '400ms', v)}
          </Card>
        ))}
      </div>
      <Card className="p-4 grid grid-cols-[1fr_272px] gap-6 items-center">
        <div>
          <div className="m-heading text-m-text">Yay — dokunma geri bildirimi</div>
          <p className="m-caption text-m-text-muted mt-1">Sertlik 300, sönüm 20, kütle 1. Hedefi hafifçe aşar ve yaklaşık 400 ms'de oturur. Reanimated: <span className="m-small text-m-text">withSpring(v, {'{'} stiffness: 300, damping: 20 {'}'})</span></p>
        </div>
        {track('spring', '400ms', 'var(--m-spring)')}
      </Card>
    </div>
  )
}

function Rules() {
  const items: [string, string][] = [
    ['Canlandırılabilen', 'Ölçek, kaydırma, döndürme, opaklık ve renk. Genişlik, yükseklik, gölge ve konum canlanmaz.'],
    ['Sürekli hareket', 'Yalnızca yükleniyor göstergesi ve iskelet parıltısı. Başka hiçbir şey dönmez, yanıp sönmez.'],
    ['Hareketi azalt', 'Telefonda açıksa her hareket 250 ms opaklık geçişine döner; ölçek ve kaydırma anında uygulanır.'],
    ['Uygulama', 'Lottie, video, GIF, bulanık cam yok. Her hareket Reanimated ile withTiming / withSpring olarak kurulur.'],
  ]
  return (
    <div className="grid grid-cols-4 gap-4">
      {items.map(([t, d]) => <div key={t} className="rounded-[20px] bg-m-surface-muted p-4"><div className="m-label text-m-text">{t}</div><p className="m-caption text-m-text-muted mt-1">{d}</p></div>)}
    </div>
  )
}

function MotionControls() {
  const [loading, setLoading] = useState(false)
  const [chip, setChip] = useState(1)
  const [seg, setSeg] = useState('list')
  const [tab, setTab] = useState('up')
  const [sw, setSw] = useState(true)
  const [mail, setMail] = useState('ayse@gmail.com')
  const [check, setCheck] = useState<'normal' | 'error'>('normal')
  const [checks, setChecks] = useState(0)
  useEffect(() => { if (!loading) return; const t = setTimeout(() => setLoading(false), 1600); return () => clearTimeout(t) }, [loading])
  const validate = () => { setCheck(mail.endsWith('@firat.edu.tr') ? 'normal' : 'error'); setChecks(checks + 1) }
  return (
    <div className="grid grid-cols-2 gap-6">
      <Card className="p-5 flex flex-col gap-4">
        <span className="m-caption text-m-text-muted">Butonlar — basılı tut: 0,96 + %12 katman, bırak: yay</span>
        <div className="flex flex-wrap gap-2"><Button>Birincil</Button><Button variant="tonal">Tonal</Button><Button variant="outline">Kenarlıklı</Button><Button variant="text">Metin</Button></div>
        <div className="flex flex-wrap gap-2"><Button icon={CalendarPlus}>Takvime ekle</Button><Button variant="tonal" icon={Share2}>Paylaş</Button></div>
        <span className="m-caption text-m-text-muted mt-2">Yükleniyor — genişlik değişmez</span>
        <div className="flex gap-2"><Button icon={Send} loading={loading} onClick={() => setLoading(true)}>Gönder</Button><Button variant="outline" loading={loading} onClick={() => setLoading(true)}>Kaydet</Button></div>
        <span className="m-caption text-m-text-muted mt-2">Başarı — gösterge tike döner, 1,2 sn success</span>
        <div className="flex gap-2"><ActionButton successLabel="Katılıyorsun">Katıl</ActionButton><ActionButton variant="tonal" icon={CalendarPlus} successLabel="Eklendi">Takvime ekle</ActionButton></div>
        <span className="m-caption text-m-text-muted mt-2">Simge butonları — 44 px, surfaceMuted · kalp 1,3 → yay</span>
        <div className="flex gap-3 items-center"><IconButton icon={Bell} label="Bildirimler" /><IconButton icon={Share2} label="Paylaş" /><LikeButton /><LikeButton initial label="Beğen" /><Fab icon={Plus} label="İlan ver" /></div>
      </Card>
      <Card className="p-5 flex flex-col gap-4 min-w-0">
        <span className="m-caption text-m-text-muted">Chip — zemin 250 ms, tik soldan kayar</span>
        <div className="flex flex-wrap gap-x-2">{['Tümü', 'Konser', 'Spor', 'Söyleşi'].map((c, i) => <Chip key={c} selected={chip === i} onClick={() => setChip(i)}>{c}</Chip>)}</div>
        <span className="m-caption text-m-text-muted mt-2">Segment — seçili zemin yayla kayar</span>
        <Segmented items={[['list', 'Liste', List], ['map', 'Harita', MapIcon], ['qr', 'QR', QrCode]]} value={seg} onChange={setSeg} />
        <span className="m-caption text-m-text-muted mt-2">Sekme — çizgi kayar, genişliğini ayarlar</span>
        <div className="-mx-5"><Tabs items={[['up', 'Yaklaşan'], ['past', 'Geçmiş etkinlikler'], ['mine', 'Benim']]} value={tab} onChange={setTab} /></div>
        <span className="m-caption text-m-text-muted mt-2">Anahtar — topuz yayla kayar, zemin 150 ms</span>
        <div className="flex items-center justify-between"><span className="m-label text-m-text">Etkinlik hatırlatmaları</span><Switch on={sw} onChange={() => setSw(!sw)} label="Etkinlik hatırlatmaları" /></div>
      </Card>
      <Card className="p-5 flex flex-col gap-4 min-w-0">
        <span className="m-caption text-m-text-muted">Metin kutusu — odakta çerçeve 150 ms; hatada sallanır, açıklama aşağı kayar</span>
        <TextField label="Üniversite e-postası" value={mail} onValueChange={(v) => { setMail(v); setCheck('normal') }} state={check} shakeKey={checks} helper={check === 'error' ? 'Lütfen @firat.edu.tr uzantılı adresini kullan.' : 'Kutuya dokun, sonra Doğrula.'} />
        <div className="flex gap-2"><Button variant="tonal" onClick={validate}>Doğrula</Button><Button variant="text" onClick={() => { setMail('ayse.yilmaz@firat.edu.tr'); setCheck('normal') }}>Doğru adresi yaz</Button></div>
      </Card>
    </div>
  )
}

function MotionScreens() {
  const [run, setRun] = useState(0)
  const [count, setCount] = useState(3)
  const [loading, setLoading] = useState(false)
  useEffect(() => { if (!loading) return; const t = setTimeout(() => setLoading(false), 1500); return () => clearTimeout(t) }, [loading])
  return (
    <div className="grid grid-cols-2 gap-6">
      <Card className="p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between"><span className="m-caption text-m-text-muted">Giriş — 40 ms arayla, 12 px aşağıdan</span><IconButton icon={RotateCcw} label="Tekrar oynat" onClick={() => setRun(run + 1)} /></div>
        <div key={run} className="flex flex-col gap-2">
          {['Karşılama', 'Arama', 'Yaklaşan etkinlikler', 'Önemli linkler'].map((t, i) => (
            <div key={t} className="m-enter h-12 rounded-[12px] bg-m-surface-muted px-4 flex items-center m-label text-m-text" style={{ '--i': i } as CSSProperties}>{t}</div>
          ))}
        </div>
      </Card>
      <Card className="p-5 flex flex-col gap-4">
        <span className="m-caption text-m-text-muted">Bildirim — sayı değişince rozet büyür, zil bir kez sallanır</span>
        <div className="flex items-center gap-4 py-2"><IconButton icon={Bell} label="Bildirimler" count={count} /><Button variant="tonal" icon={BellRing} onClick={() => setCount(count >= 9 ? 1 : count + 1)}>Yeni bildirim</Button></div>
        <span className="m-caption text-m-text-muted mt-2">İskelet → içerik — parıltı soldan sağa, 200 ms çapraz geçiş</span>
        <div className="relative h-[64px]">
          {loading ? (
            <div key="s" className="absolute inset-0 flex gap-3 items-center m-fade-in"><Skeleton className="w-12 h-12 rounded-full" /><div className="flex-1 flex flex-col gap-2"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-3 w-1/2" /></div></div>
          ) : (
            <div key="c" className="absolute inset-0 flex gap-3 items-center m-fade-in"><Avatar name="Ayşe Yılmaz" size={48} /><div className="min-w-0"><div className="m-label text-m-text">Ayşe Yılmaz</div><div className="m-caption text-m-text-muted">Bilgisayar Müh. · 3. sınıf</div></div></div>
          )}
        </div>
        <div><PlayBtn onClick={() => setLoading(true)} label="Yeniden yükle" /></div>
      </Card>
      <Card key={run}>
        <ErrorState compact />
      </Card>
    </div>
  )
}

function MotionTabBars() {
  const frame = (dark: boolean) => (
    <div className={cx(dark ? 'm3-dark' : 'm3-light', 'w-[393px] rounded-[28px] overflow-hidden border border-m-border bg-m-background')}>
      <div className="h-[120px] px-4 pt-4"><div className="m-caption text-m-text-muted">{dark ? 'Koyu tema — ışıma %50' : 'Açık tema — ışıma %35'}</div><div className="m-label text-m-text mt-1">Sekmelere ve ortadaki haritaya dokun</div></div>
      <TabBar active="home" />
    </div>
  )
  return <div className="flex gap-8 flex-wrap">{frame(false)}{frame(true)}</div>
}

function Motion() {
  const [reduce, setReduce] = useState(false)
  return (
    <div className={cx('flex flex-col gap-10', reduce && 'm-reduce')}>
      <div className="flex items-center justify-between rounded-[20px] bg-m-primary-container text-m-on-primary-container pl-4 pr-2 h-16">
        <span className="flex items-center gap-3 m-label"><Accessibility size={24} />Hareketi azalt önizlemesi — açıkken bütün örnekler yalnızca opaklıkla geçer</span>
        <Switch on={reduce} onChange={() => setReduce(!reduce)} label="Hareketi azalt" />
      </div>
      <Timing />
      <Rules />
      <MotionControls />
      <MotionScreens />
      <MotionTabBars />
    </div>
  )
}

export default function DesignSystem() {
  return (
    <div className="m3-light bg-m-background font-sans rounded-[28px] ring-1 ring-black/5 px-12 pb-12 w-[1240px]">
      <header className="pt-12 pb-4 flex items-end justify-between">
        <div>
          <span className="m-heading text-m-text">Kampüs<span className="text-m-primary">.</span></span>
          <h1 className="text-[44px] leading-[48px] font-bold tracking-[-1px] text-m-text mt-4">Tasarım sistemi</h1>
          <p className="m-body text-m-text-muted mt-2 max-w-[560px]">Material 3 renk rolleri ve iOS'un sade düzeni. Ekran kenarı 16, kart içi 16, bölümler arası 24–32. Kartlar gölgesiz; yalnızca yüzen öğelerde yumuşak gölge.</p>
        </div>
        <Badge tone="primary">v2.0 · Ekim 2026</Badge>
      </header>

      <Block title="Renkler" note="Açık ve koyu tema yan yana. Metin her zaman kendi zemininin “on…” rengiyle yazılır.">
        <div className="grid grid-cols-4 gap-3">
          {palette.map(([name, v, l, d]) => (
            <div key={name} className="rounded-[20px] bg-m-surface border border-m-border overflow-hidden">
              <div className="flex h-16">
                <span className="m3-light flex-1" style={{ background: `var(--m-${v})` }} />
                <span className="m3-dark flex-1" style={{ background: `var(--m-${v})` }} />
              </div>
              <div className="px-3 py-2.5">
                <div className="m-small text-m-text">{name}</div>
                <div className="m-caption text-m-text-muted flex justify-between tabular-nums"><span>{l}</span><span>{d}</span></div>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3">
          {(['m3-light', 'm3-dark'] as const).map((t) => (
            <div key={t} className={cx(t, 'rounded-[20px] bg-m-background border border-m-border p-4 flex flex-wrap gap-2')}>
              <Badge tone="primary">primaryContainer</Badge><Badge tone="tertiary">Kampanya</Badge><Badge tone="success">Onaylandı</Badge><Badge tone="warning">Onay bekliyor</Badge><Badge tone="danger">Reddedildi</Badge><Badge tone="neutral">surfaceMuted</Badge>
            </div>
          ))}
        </div>
      </Block>

      <Block title="Yazı" note="Inter. Bu sekiz stilin dışında boyut kullanılmaz.">
        <div className="flex flex-col">
          {types.map(([n, cls, spec, sample]) => (
            <div key={n} className="py-3 grid grid-cols-[120px_160px_1fr] items-baseline gap-4">
              <span className="m-label text-m-text">{n}</span>
              <span className="m-caption text-m-text-muted tabular-nums">{spec}</span>
              <span className={cx(cls, 'text-m-text truncate')}>{sample}</span>
            </div>
          ))}
        </div>
      </Block>

      <Block title="Şekil ve derinlik" note="Kartlar: surface + 1 px border. Gölge (y 8, bulanıklık 24, %8 siyah) yalnızca yüzen öğelerde; koyu temada ton farkı.">
        <div className="flex gap-6 items-end flex-wrap">
          {radii.map(([l, r, size]) => (
            <div key={l} className="flex flex-col gap-2 items-start">
              <span className={cx(size, 'bg-m-primary-container border border-m-border')} style={{ borderRadius: r }} />
              <span className="m-small text-m-text">{r === 999 ? 'Tam' : r}</span>
              <span className="m-caption text-m-text-muted w-28">{l}</span>
            </div>
          ))}
        </div>
        <div className="mt-8 grid grid-cols-3 gap-4">
          <div className="rounded-[20px] bg-m-surface border border-m-border p-4 h-24"><div className="m-label text-m-text">Kart</div><div className="m-caption text-m-text-muted">Gölgesiz, 1 px border</div></div>
          <div className="rounded-[20px] bg-m-surface m-float p-4 h-24"><div className="m-label text-m-text">Yüzen öğe</div><div className="m-caption text-m-text-muted">Alt sayfa, FAB, bildirim</div></div>
          <div className="m3-dark rounded-[20px] bg-m-surface-high p-4 h-24"><div className="m-label text-m-text">Koyu tema</div><div className="m-caption text-m-text-muted">Gölge yerine ton farkı</div></div>
        </div>
      </Block>

      <Block title="Hareket" note="150 / 250 / 400 ms; giriş, çıkış ve genel eğri; dokunmada yay (300 / 20). Her örnek oynatılabilir.">
        <Motion />
      </Block>

      <Block title="Butonlar" note="48 px, hap şeklinde. Basınca %96 + yay, %12 durum katmanı; pasifken %38 opaklık.">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-3 items-center"><Button>Birincil</Button><Button variant="tonal">İkincil tonal</Button><Button variant="outline">Kenarlıklı</Button><Button variant="text">Metin</Button><Button variant="danger">Hesabı sil</Button></div>
          <div className="flex flex-wrap gap-3 items-center"><Button icon={Plus}>İlan ver</Button><Button loading>Gönder</Button><Button disabled>Pasif</Button><Button variant="tonal" disabled>Pasif</Button></div>
          <div className="flex flex-wrap gap-3 items-center"><IconButton icon={Bell} label="Bildirimler" count={3} /><IconButton icon={Megaphone} label="Duyurular" /><LikeButton /><Fab icon={Plus} label="İlan ver" /><Fab icon={Plus} label="Ekle" /></div>
          <div className="w-[361px]"><Button full>Tam genişlik</Button></div>
        </div>
      </Block>

      <Block title="Metin alanları" note="48 px, surfaceMuted dolgulu, kenarlıksız. Odakta 2 px primary, hatada 2 px danger ve açıklama.">
        <Row>
          <Cell label="Normal" w="w-[300px]"><TextField label="Üniversite e-postası" placeholder="ad.soyad@firat.edu.tr" /></Cell>
          <Cell label="Odakta" w="w-[300px]"><TextField label="Ad soyad" value="Ayşe Yılmaz" state="focus" /></Cell>
          <Cell label="Hata" w="w-[300px]"><TextField label="Üniversite e-postası" value="ayse@gmail.com" state="error" helper="Lütfen @firat.edu.tr uzantılı adresini kullan." /></Cell>
          <Cell label="Pasif" w="w-[300px]"><TextField label="Öğrenci no" value="230201045" state="disabled" leading={Lock} /></Cell>
          <Cell label="Arama çubuğu" w="w-[300px]"><SearchBar placeholder="Etkinlik, mekan, ilan ara" /></Cell>
          <Cell label="Seçim kutusu — dolu / hata" w="w-[300px]"><div className="flex gap-3"><Select label="Bölüm" value="Bilgisayar Müh." /><div className="w-[110px]"><Select label="Sınıf" error="Sınıf seç" /></div></div></Cell>
        </Row>
      </Block>

      <Block title="Seçiciler" note="Bölüm geçişi her zaman alt çizgili sekme; görünüm geçişi her zaman segmented. Seçili chip secondaryContainer + tik.">
        <Selectors />
      </Block>

      <Block title="Form kontrolleri"><Controls /></Block>

      <Block title="Rozetler ve avatar" note="Durum rozetleri container renkleri; kampanya tertiaryContainer.">
        <div className="flex flex-wrap gap-8 items-center">
          <div className="flex gap-2">{(['draft', 'pending', 'approved', 'rejected'] as ApprovalStatus[]).map((s) => <StatusBadge key={s} s={s} />)}</div>
          <Badge tone="tertiary">%20 indirim</Badge>
          <div className="flex items-center gap-3"><Avatar name="Ayşe Yılmaz" size={56} /><Avatar name="Mert Aydın" /><Avatar name="Zeynep Kaya" size={28} /></div>
          <Rating value={4.2} />
        </div>
      </Block>

      <Block title="Kartlar ve listeler" note="Satırlar tek kartta, aralarında yalnızca ince border. Fotoğraflı kartlarda alttan kararan degrade.">
        <Row>
          <Cell label="Liste grubu">
            <Card className="overflow-hidden">
              <ListRow icon={Megaphone} title="Final sınav programı yayımlandı" subtitle="Öğrenci İşleri · 2 saat önce" />
              <ListRow icon={FileText} tone="warning" title="Kayıt yenileme son gün 27 Kasım" subtitle="Rektörlük · Dün" />
              <ListRow icon={Bus} tone="success" title="Ring sefer saatleri değişti" subtitle="Ulaşım · 20 Kas 2026" last />
            </Card>
          </Cell>
          <Cell label="Etkinlik kartı — degradeli"><EventCard e={{ title: 'Yapay Zekâ ve Kariyer Söyleşisi', date: '25 Kas 2026, 14:00', place: 'Mühendislik Fak. Amfi 2', img: 'photo-1540575467063-178a50c2df87', tag: 'Kariyer' }} /></Cell>
          <Cell label="Büyük vurgu kartı — 28 köşe">
            <div className="rounded-[28px] bg-m-primary-container text-m-on-primary-container p-5">
              <div className="m-caption">Pazartesi, 23 Kasım</div>
              <div className="m-display mt-1">Merhaba, Ayşe</div>
            </div>
          </Cell>
          <Cell label="Kampanya kartı">
            <Card className="p-4">
              <div className="flex items-center justify-between"><span className="m-label text-m-text">Kahve Durağı</span><Badge tone="tertiary">%20 indirim</Badge></div>
              <p className="m-body text-m-text-muted mt-2">Tüm sıcak içeceklerde öğrenci indirimi</p>
            </Card>
          </Cell>
          <Cell label="Yorum özeti ve yorum">
            <Card className="px-4 pt-4"><ReviewSummary avg={4.4} count={92} dist={[58, 24, 10, 5, 3]} />{demoReviews.map((r) => <ReviewItem key={r.name} r={r} />)}</Card>
          </Cell>
          <Cell label="Fotoğraf yükleyici"><PhotoUploader /></Cell>
        </Row>
      </Block>

      <Block title="Harita" note="Mekan işaretleri container renkleri; seçili işaret primary.">
        <Row>
          <Cell label="Harita zemini, işaretler, fiyat işareti">
            <div className="relative h-[240px] rounded-[20px] overflow-hidden border border-m-border">
              <BaseMap />
              {(Object.keys(placeKinds) as PlaceKind[]).map((k, i) => (
                <span key={k} className="absolute" style={{ left: `${16 + (i % 3) * 30}%`, top: `${28 + Math.floor(i / 3) * 36}%` }}><MapMarker kind={k} active={i === 0} /></span>
              ))}
              <span className="absolute" style={{ left: '78%', top: '88%' }}><PriceMarker label="7,5 B+ TL" active /></span>
            </div>
          </Cell>
          <Cell label="Mini harita"><MiniMap /></Cell>
        </Row>
      </Block>

      <Block title="Durumlar" note="72 px primaryContainer ikon dairesi, kısa başlık, tek cümle, tonal buton. İskelet surfaceHigh, yumuşak parıltı.">
        <Row>
          <Cell label="Boş"><Card><EmptyState icon={Inbox} title="Henüz ilanın yok" text="Kullanmadığın eşyaları birkaç adımda ilana çıkar." action="İlan ver" /></Card></Cell>
          <Cell label="Hata"><Card><ErrorState /></Card></Cell>
          <Cell label="Yükleniyor">
            <Card className="p-4 flex flex-col gap-4">
              <Skeleton className="h-[160px] rounded-[20px]" />
              {[0, 1].map((i) => <div key={i} className="flex gap-3 items-center"><Skeleton className="w-10 h-10 rounded-full" /><div className="flex-1 flex flex-col gap-2"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-3 w-1/2" /></div></div>)}
            </Card>
          </Cell>
          <Cell label="Kısa bildirim"><Snackbar text="Etkinlik takvimine eklendi." action="Geri al" /></Cell>
        </Row>
      </Block>

      <Block title="Gezinme ve pencereler" note="Sekme ekranında büyük başlık, kaydırınca üst bara geçer. Alt menüde ortada 64 px primary Harita butonu; etkin sekme primary. Alt sayfa üst köşeleri 28.">
        <Row>
          <Cell label="Büyük başlık + alt menü">
            <div className="rounded-[28px] overflow-hidden border border-m-border bg-m-background">
              <LargeTitle title="Etkinlikler" right={<IconButton icon={Bell} label="Bildirimler" count={2} />} />
              <div className="px-4 pb-4"><SearchBar placeholder="Etkinlik ara" /></div>
              <TabBar active="events" />
            </div>
          </Cell>
          <Cell label="Üst bar (alt sayfa ekranı)">
            <div className="rounded-[20px] overflow-hidden border border-m-border"><TopBar title="Etkinlik detayı" right={<IconButton icon={Eye} label="Görüntüle" />} /></div>
          </Cell>
          <Cell label="Alt sayfa">
            <div className="relative h-[440px] rounded-[28px] overflow-hidden bg-m-surface-muted">
              <Sheet title="Sırala" footer={<div className="grid grid-cols-2 gap-2"><Button variant="outline" full>Vazgeç</Button><Button full>Uygula</Button></div>}>
                {['En yakın tarih', 'En popüler', 'Bana yakın'].map((o, i) => (
                  <div key={o} className={cx('h-12 flex items-center justify-between m-body text-m-text', i < 2 && 'border-b border-m-border')}>{o}{i === 0 && <Badge tone="primary">Seçili</Badge>}</div>
                ))}
              </Sheet>
            </div>
          </Cell>
        </Row>
      </Block>

      <Block title="Koyu tema" note="Aynı bileşenler, koyu rollerle.">
        <div className="m3-dark rounded-[28px] bg-m-background p-6 grid grid-cols-3 gap-6">
          <div className="flex flex-col gap-3"><Button>Birincil</Button><Button variant="tonal">İkincil tonal</Button><Button variant="outline">Kenarlıklı</Button><TextField value="Ayşe Yılmaz" state="focus" /><TextField value="ayse@gmail.com" state="error" helper="Lütfen @firat.edu.tr adresini kullan." /></div>
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-x-2"><Chip selected>Kampüs</Chip><Chip>Kafe</Chip></div>
            <Card className="overflow-hidden"><ListRow icon={GraduationCap} title="OBS" subtitle="Not ve devamsızlık" /><ListRow icon={BookOpen} tone="tertiary" title="Kütüphane" subtitle="08:00–23:00" /><ListRow icon={Mail} tone="success" title="E-posta" subtitle="3 okunmamış" last /></Card>
            <div className="flex gap-2 flex-wrap"><StatusBadge s="approved" /><StatusBadge s="pending" /><Badge tone="tertiary">%20 indirim</Badge></div>
          </div>
          <div className="flex flex-col gap-3"><Card><ErrorState /></Card><Snackbar text="Kaydedildi." action="Geri al" /></div>
          <div className="col-span-3 rounded-[20px] overflow-hidden border border-m-border bg-m-background pt-10"><TabBar active="home" /></div>
        </div>
      </Block>
    </div>
  )
}
