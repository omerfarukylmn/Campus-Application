/* Kampüs 2 tasarım dili — Material 3 renk rolleri + iOS sade düzen.
   Renkler yalnızca index.css içindeki --m-* rollerinden gelir (Tailwind: bg-m-*, text-m-*, border-m-*). */
import { createContext, isValidElement, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  House, Map as MapIcon, CalendarDays, Tag, UserRound, Check, ChevronDown, ChevronLeft, ChevronRight, Search, X, Star,
  ImagePlus, Loader2, Heart, RefreshCw, CloudOff, Flag, ThumbsUp, MessageSquare, GraduationCap, Utensils, Bus, Banknote, HeartPulse, BedDouble,
  type LucideIcon,
} from 'lucide-react'

export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ')

/* ---------- Telefon çerçevesi + büyük başlık kaydırma bağlamı ---------- */
const ScrollCtx = createContext(false)
const ScrollerCtx = createContext<HTMLElement | null>(null)
export const useScrolled = () => useContext(ScrollCtx)
/* Ekranın kaydırma alanı: paralaks ve yön algısı için (stil doğrudan yazılır, her karede yeniden çizim yok) */
export function useScrollY(cb: (y: number, dy: number) => void) {
  const el = useContext(ScrollerCtx)
  const ref = useRef(cb)
  ref.current = cb
  useEffect(() => {
    if (!el) return
    let last = el.scrollTop
    const on = () => { const y = el.scrollTop; ref.current(y, y - last); last = y }
    el.addEventListener('scroll', on, { passive: true })
    return () => el.removeEventListener('scroll', on)
  }, [el])
}
/* Hareketi azalt açık mı (sistem ayarı ya da .m-reduce önizlemesi) */
const reduced = (el?: Element | null) => (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) || !!el?.closest('.m-reduce')

/* Rakam sayarak yükselir (600 ms, genel eğri); Türkçe ondalık virgül */
export function Num({ value, decimals = 0, prefix = '', suffix = '' }: { value: number; decimals?: number; prefix?: string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const fmt = useCallback((v: number) => prefix + v.toLocaleString('tr-TR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix, [decimals, prefix, suffix])
  useEffect(() => {
    const el = ref.current
    if (!el || reduced(el)) return
    let raf = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 600)
      const e = 1 - Math.pow(1 - k, 3)
      el.textContent = fmt(value * e)
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, fmt])
  return <span ref={ref} className="tabular-nums">{fmt(value)}</span>
}
/* Metindeki ilk sayıyı sayarak gösterir: "%20 indirim", "186 katılımcı", "4,5" */
export function CountText({ children }: { children: string }) {
  const m = children.match(/\d+(?:,\d+)?/)
  if (!m || m.index === undefined) return <>{children}</>
  const raw = m[0]
  const decimals = raw.includes(',') ? raw.split(',')[1].length : 0
  return <Num value={parseFloat(raw.replace(',', '.'))} decimals={decimals} prefix={children.slice(0, m.index)} suffix={children.slice(m.index + raw.length)} />
}

/* Değer değişince eski içerik 150 ms'de solar, yenisi 200 ms'de belirir */
export function FadeSwap<T>({ value, children, className }: { value: T; children: (v: T) => ReactNode; className?: string }) {
  const [shown, setShown] = useState(value)
  const [out, setOut] = useState(false)
  useEffect(() => {
    if (Object.is(value, shown)) return
    setOut(true)
    const t = setTimeout(() => { setShown(value); setOut(false) }, 150)
    return () => clearTimeout(t)
  }, [value, shown])
  return <div key={String(shown)} className={cx(out ? 'm-fade-out-fast' : 'm-fade-in', className)}>{children(shown)}</div>
}

export function Logo() {
  return <span className="m-heading text-m-text">Kampüs<span className="text-m-primary">.</span></span>
}

export function StatusBar() {
  return (
    <div className="h-[54px] shrink-0 px-8 flex items-center justify-between text-m-text">
      <span className="text-[15px] leading-[20px] font-semibold">9:41</span>
      <span className="flex items-center gap-1.5">
        <span className="flex items-end gap-[2px]">
          {[4, 6, 8, 10].map((h) => <span key={h} className="w-[3px] rounded-full bg-m-text" style={{ height: h }} />)}
        </span>
        <span className="ml-1 w-[25px] h-[12px] rounded-[4px] border border-m-text-muted p-[1.5px]">
          <span className="block h-full w-[75%] rounded-[2px] bg-m-text" />
        </span>
      </span>
    </div>
  )
}

export function Phone({ dark, children, tabs = true, label, activeTab = 'home', splash }: { dark?: boolean; children: ReactNode; tabs?: boolean; label?: string; activeTab?: string; splash?: boolean }) {
  const [scrolled, setScrolled] = useState(false)
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null)
  return (
    <figure className="flex flex-col gap-3">
      {label && <figcaption className="m-caption text-neutral-500">{label}</figcaption>}
      <div className={cx(dark ? 'm3-dark' : 'm3-light', 'relative w-[393px] h-[852px] rounded-[48px] overflow-hidden font-sans flex flex-col ring-1', splash ? 'bg-m-primary [&>div:first-child]:text-m-on-primary [&>div:first-child_.bg-m-text]:bg-m-on-primary [&>div:first-child_.border-m-text-muted]:border-m-on-primary' : 'bg-m-background', ' ring-black/10 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.35)]')}>
        <StatusBar />
        <ScrollCtx.Provider value={scrolled}><ScrollerCtx.Provider value={scroller}>
          <div ref={setScroller} onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 36)} className="relative flex-1 overflow-y-auto no-scrollbar">{children}</div>
        </ScrollerCtx.Provider></ScrollCtx.Provider>
        {tabs && <TabBar active={activeTab} />}
      </div>
    </figure>
  )
}

/* Sekme ekranı başlığı: büyük başlık, kaydırınca üst bara küçülerek geçer */
export function LargeTitle({ title, right, children }: { title: string; right?: ReactNode; children?: ReactNode }) {
  const scrolled = useScrolled()
  return (
    <>
      <div className={cx('sticky top-0 z-10 h-14 pl-4 pr-4 flex items-center justify-between bg-m-background m-tr border-b', scrolled ? 'border-m-border' : 'border-transparent')}>
        <span className={cx('m-heading text-m-text transition-[opacity,translate] duration-[250ms] ease-[var(--m-ease)]', scrolled ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2')} aria-hidden={!scrolled}>{title}</span>
        <div className="flex items-center gap-2">{right}</div>
      </div>
      <div className={cx('px-4 pb-4 m-tr', scrolled && 'opacity-0')}>
        <h1 className={cx('m-title text-m-text origin-left transition-[scale,translate,opacity] duration-[250ms] ease-[var(--m-ease)]', scrolled && 'scale-[0.75] -translate-y-3')}>{title}</h1>
        {children}
      </div>
    </>
  )
}

export function TopBar({ title, right }: { title: string; right?: ReactNode | LucideIcon }) {
  const r = right && !isValidElement(right) && typeof right !== 'string' ? <IconButton icon={right as LucideIcon} label="Seçenekler" /> : (right as ReactNode)
  return (
    <div className="h-14 px-2 grid grid-cols-[44px_1fr_44px] gap-2 items-center bg-m-background">
      <IconButton icon={ChevronLeft} label="Geri" />
      <span className="m-heading text-m-text text-center truncate">{title}</span>
      <div>{r}</div>
    </div>
  )
}

const TABS: { id: string; label: string; icon: LucideIcon }[] = [
  { id: 'home', label: 'Anasayfa', icon: House },
  { id: 'events', label: 'Etkinlikler', icon: CalendarDays },
  { id: 'map', label: 'Harita', icon: MapIcon },
  { id: 'ads', label: 'İlanlar', icon: Tag },
  { id: 'profile', label: 'Profil', icon: UserRound },
]
/* Alt menü: surface + üst border. Ortadaki Harita 64 px primary daire, çizginin yarısı kadar yukarı taşar.
   Dokununca ikon 0,85 → yay; orta buton 0,92 → yay + ışıma bir kez nabız atar. */
export function TabBar({ active = 'home' }: { active?: string }) {
  const [cur, setCur] = useState(active)
  const [pulse, setPulse] = useState(0)
  useEffect(() => setCur(active), [active])
  return (
    <nav className="relative z-10 shrink-0 bg-m-surface border-t border-m-border pb-[34px]">
      <div className="h-[64px] grid grid-cols-5">
        {TABS.map(({ id, label, icon: Icon }) => {
          const on = id === cur
          if (id === 'map')
            return (
              <button key={id} aria-current={on ? 'page' : undefined} aria-label={label} onClick={() => { setCur(id); setPulse((n) => n + 1) }} className="group relative flex flex-col items-center justify-end pb-[11px]">
                <span className="absolute left-1/2 -translate-x-1/2 -top-8 w-16 h-16">
                  {pulse > 0 && <span key={pulse} className="absolute inset-0 rounded-full bg-m-primary m-fab-pulse" />}
                  <span className="m-fab m-spring relative w-16 h-16 rounded-full bg-m-primary text-m-on-primary grid place-items-center group-active:scale-[0.92] group-active:duration-150">
                    <Icon size={28} strokeWidth={2} fill="currentColor" fillOpacity={on ? 0.3 : 0} className="m-tr-fast" />
                  </span>
                </span>
                <span className="m-tab text-m-primary">{label}</span>
              </button>
            )
          return (
            <button key={id} aria-current={on ? 'page' : undefined} onClick={() => setCur(id)} className="min-w-0 flex flex-col items-center justify-center gap-1">
              <span className={cx('m-tabicon grid place-items-center', on ? 'text-m-primary' : 'text-m-text')}><Icon size={24} strokeWidth={on ? 2.2 : 1.8} /></span>
              <span className={cx('m-tab m-tr-fast truncate max-w-full px-1', on ? 'text-m-primary' : 'text-m-text-muted')}>{label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

/* ---------- Eylemler ---------- */
type BtnVariant = 'primary' | 'tonal' | 'secondary' | 'outline' | 'text' | 'danger'
const btn: Record<BtnVariant, string> = {
  primary: 'bg-m-primary text-m-on-primary [--m-state:var(--m-on-primary)]',
  tonal: 'bg-m-primary-container text-m-on-primary-container',
  secondary: 'bg-m-primary-container text-m-on-primary-container',
  outline: 'border border-m-outline text-m-primary',
  text: 'text-m-primary px-3',
  danger: 'bg-m-danger text-m-surface [--m-state:var(--m-surface)]',
}
type BtnState = 'normal' | 'pressed' | 'disabled' | 'loading' | 'success'
/* Basınca 0,96 + yay; %12 durum katmanı. Yükleniyor: yazı solar, yerine gösterge; genişlik sabit.
   Başarı: gösterge tike döner, success renginde kalır. Etiketler üst üste dizilir, genişlik en uzununa göre sabitlenir. */
export function Button({ variant = 'primary', full, disabled: d, loading: l, state, icon: I, iconClass, iconKey, successLabel, children, onClick }: { variant?: BtnVariant; full?: boolean; disabled?: boolean; loading?: boolean; state?: BtnState; icon?: LucideIcon; iconClass?: string; iconKey?: number; successLabel?: ReactNode; children: ReactNode; onClick?: () => void }) {
  const disabled = d || state === 'disabled'
  const loading = l || state === 'loading'
  const success = state === 'success'
  const label = (txt: ReactNode, show: boolean, icon?: ReactNode) => (
    <span aria-hidden={!show} className={cx('[grid-area:1/1] inline-flex items-center justify-center gap-2 m-tr-fast', !show && 'opacity-0')}>{icon}{txt}</span>
  )
  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      data-pressed={state === 'pressed' || undefined}
      className={cx('m-press h-12 px-6 rounded-full m-label inline-grid place-items-center disabled:opacity-[0.38]', full ? 'w-full min-w-0 min-h-12' : 'shrink-0', success ? 'bg-m-success text-m-surface [--m-state:var(--m-surface)]' : btn[variant], loading && 'disabled:opacity-100')}
    >
      {label(children, !loading && !success, I && <I key={iconKey} size={20} className={cx('shrink-0', iconClass)} />)}
      {successLabel !== undefined && label(successLabel, success && !loading)}
      {loading && <span className="[grid-area:1/1] m-fade-in"><Loader2 size={22} className="animate-spin" aria-label="Yükleniyor" /></span>}
      {success && successLabel === undefined && <span className="[grid-area:1/1] m-grow"><Check size={22} strokeWidth={2.6} aria-label="Tamamlandı" /></span>}
    </button>
  )
}

/* Eylem butonu: dokun → yükleniyor (0,9 sn) → tik + success (1,2 sn) → eski hal veya kalıcı başarı etiketi */
export function ActionButton({ children, successLabel, icon, variant, full, persist, onDone }: { children: ReactNode; successLabel: ReactNode; icon?: LucideIcon; variant?: BtnVariant; full?: boolean; persist?: boolean; onDone?: () => void }) {
  const [st, setSt] = useState<'normal' | 'loading' | 'success' | 'done'>('normal')
  const t = useRef<number[]>([])
  useEffect(() => () => t.current.forEach(clearTimeout), [])
  const run = () => {
    if (st === 'done') return setSt('normal')
    if (st !== 'normal') return
    setSt('loading')
    t.current.push(window.setTimeout(() => setSt('success'), 900), window.setTimeout(() => { setSt(persist ? 'done' : 'normal'); onDone?.() }, 2100))
  }
  if (st === 'done') return <Button variant="tonal" full={full} icon={Check} onClick={run}>{successLabel}</Button>
  return <Button variant={variant} full={full} icon={icon} state={st === 'normal' ? undefined : st} successLabel={<><Check size={20} strokeWidth={2.6} className="m-grow" />{successLabel}</>} onClick={run}>{children}</Button>
}

/* Bildirim sayısı değişince rozet büyüyüp oturur, zil bir kez sallanır (ilk çizimde oynamaz) */
function useBump(v: unknown) {
  const [n, setN] = useState(0)
  const prev = useRef(v)
  useEffect(() => { if (Object.is(prev.current, v)) return; prev.current = v; setN((x) => x + 1) }, [v])
  return n
}
export function IconButton({ icon: Icon, label, count, dot, onClick, tone = 'muted' }: { icon: LucideIcon; label: string; count?: number; dot?: boolean; onClick?: () => void; tone?: 'plain' | 'muted' | 'surface' }) {
  const bump = useBump(count)
  return (
    <button onClick={onClick} aria-label={count ? `${label}, ${count} okunmamış` : label} className={cx('m-press relative w-11 h-11 rounded-full grid place-items-center text-m-text shrink-0', tone === 'muted' && 'bg-m-surface-muted', tone === 'surface' && 'bg-m-surface m-float')}>
      <span key={`i${bump}`} className={cx('grid place-items-center', bump > 0 && 'm-ring')}><Icon size={24} /></span>
      {dot && !count && <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-m-danger" />}
      {!!count && <span key={`b${bump}`} className={cx('absolute top-0 right-0 min-w-[20px] h-5 px-1 rounded-full bg-m-danger text-m-surface ring-2 ring-m-background text-[11px] leading-5 font-semibold text-center tabular-nums', bump > 0 && 'm-grow')}>{count > 9 ? '9+' : count}</span>}
    </button>
  )
}

/* Kaydet / beğen: dokununca 1,3 → yayla oturur, içi primary dolar */
export function LikeButton({ label = 'Kaydet', initial = false, tone = 'muted' }: { label?: string; initial?: boolean; tone?: 'muted' | 'surface' }) {
  const [on, setOn] = useState(initial)
  const [n, setN] = useState(0)
  return (
    <button aria-label={label} aria-pressed={on} onClick={() => { setOn(!on); setN(n + 1) }} className={cx('m-press w-11 h-11 rounded-full grid place-items-center shrink-0', tone === 'surface' ? 'bg-m-surface m-float' : 'bg-m-surface-muted')}>
      <span key={n} className={cx('grid place-items-center', n > 0 && on && 'm-pop')}>
        <Heart size={24} className={cx('m-tr-fast', on ? 'text-m-primary fill-m-primary' : 'text-m-text fill-transparent')} />
      </span>
    </button>
  )
}

export function Fab({ icon: I, label, onClick }: { icon: LucideIcon; label?: string; onClick?: () => void }) {
  return (
    <button onClick={onClick} aria-label={label} className={cx('m-press h-14 rounded-full bg-m-primary-container text-m-on-primary-container m-label inline-flex items-center justify-center gap-2 m-float', label ? 'px-5' : 'w-14')}>
      <I size={24} />{label}
    </button>
  )
}

/* ---------- Girdi ---------- */
/* Odak çerçevesi 150 ms'de belirir; hata: kutu sallanır (300 ms), açıklama aşağı kayarak gelir.
   onValueChange verilirse gerçek input olur. */
export function TextField({ label, value, placeholder, state = 'normal', helper, leading: L, trailing, onValueChange, shakeKey }: { shakeKey?: number; label?: string; value?: string; placeholder?: string; state?: 'normal' | 'focus' | 'error' | 'disabled'; helper?: string; leading?: LucideIcon; trailing?: ReactNode; onValueChange?: (v: string) => void }) {
  const err = state === 'error'
  const shake = useBump(err ? `${helper}|${shakeKey ?? ''}` : '')
  return (
    <label className={cx('flex flex-col gap-1.5 min-w-0', state === 'disabled' && 'opacity-[0.38]')}>
      {label && <span className="m-label text-m-text">{label}</span>}
      <span key={`f${shake}`} className={cx('h-12 pl-4 pr-1 rounded-[12px] bg-m-surface-muted flex items-center gap-2 m-body ring-0 ring-inset m-tr-fast', state === 'focus' && 'ring-2 ring-m-primary', err ? 'ring-2 ring-m-danger' : 'focus-within:ring-2 focus-within:ring-m-primary', err && shake > 0 && 'm-shake')}>
        {L && <L size={20} className="text-m-text-muted shrink-0" />}
        {onValueChange ? (
          <input value={value} placeholder={placeholder} onChange={(e) => onValueChange(e.target.value)} disabled={state === 'disabled'} className="flex-1 min-w-0 bg-transparent outline-none text-m-text placeholder:text-m-text-muted caret-m-primary" />
        ) : (
          <span className={cx('flex-1 truncate', value ? 'text-m-text' : 'text-m-text-muted')}>{value || placeholder}{state === 'focus' && <span className="inline-block w-[2px] h-5 -mb-1 ml-px bg-m-primary" />}</span>
        )}
        {trailing}
      </span>
      {helper && <span key={`h${shake}`} className={cx('m-caption', err ? 'text-m-danger m-drop' : 'text-m-text-muted')}>{helper}</span>}
    </label>
  )
}

export function SearchBar({ placeholder = 'Ara' }: { placeholder?: string }) {
  return (
    <button className="m-press m-press-98 w-full h-12 px-4 rounded-[12px] bg-m-surface-muted flex items-center gap-3 text-left">
      <Search size={22} className="text-m-text-muted shrink-0" />
      <span className="m-body text-m-text-muted truncate">{placeholder}</span>
    </button>
  )
}

export function Select({ label, value, placeholder = 'Seç', error }: { label: string; value?: string; placeholder?: string; error?: string }) {
  return (
    <label className="flex flex-col gap-1.5 min-w-0 flex-1">
      <span className="m-label text-m-text">{label}</span>
      <span className={cx('h-12 pl-4 pr-3 rounded-[12px] bg-m-surface-muted flex items-center m-body', error && 'ring-2 ring-inset ring-m-danger')}>
        <span className={cx('flex-1 truncate', value ? 'text-m-text' : 'text-m-text-muted')}>{value || placeholder}</span>
        <ChevronDown size={20} className="text-m-text-muted shrink-0" />
      </span>
      {error && <span className="m-caption text-m-danger">{error}</span>}
    </label>
  )
}

/* Chip: zemin 250 ms'de değişir, tik soldan kayarak gelir */
export function Chip({ selected, icon: I, children, onClick }: { selected?: boolean; icon?: LucideIcon; children: ReactNode; onClick?: () => void }) {
  return (
    <button onClick={onClick} aria-pressed={selected} className="group h-11 flex items-center shrink-0">
      <span className={cx('m-tr m-spring group-active:scale-[0.96] h-9 px-3.5 rounded-full m-small inline-flex items-center gap-1.5 whitespace-nowrap border', selected ? 'bg-m-secondary-container border-m-secondary-container text-m-on-secondary-container pl-2.5' : 'border-m-outline text-m-text-muted')}>
        {selected ? <Check size={16} strokeWidth={2.4} className="m-slide-l" /> : I && <I size={16} />}
        {children}
      </span>
    </button>
  )
}

export function FilterChips({ items, initial = 0, icons, value, onChange }: { items: string[]; initial?: number; icons?: (LucideIcon | undefined)[]; value?: number; onChange?: (i: number) => void }) {
  const [own, setOwn] = useState(initial)
  const sel = value ?? own
  const setSel = onChange ?? setOwn
  return (
    <div className="flex gap-2 overflow-x-auto no-scrollbar px-4">
      {items.map((c, i) => <Chip key={c} selected={sel === i} icon={icons?.[i]} onClick={() => setSel(i)}>{c}</Chip>)}
    </div>
  )
}

/* Alt çizgili sekme: çizgi yeni sekmeye kayar, genişliğini yazıya göre ayarlar (translateX + scaleX) */
export function Tabs<T extends string>({ items, value, onChange }: { items: [T, string][]; value: T; onChange: (v: T) => void }) {
  const root = useRef<HTMLDivElement>(null)
  const [bar, setBar] = useState<{ x: number; w: number } | null>(null)
  useLayoutEffect(() => {
    const el = root.current?.querySelector<HTMLElement>('[aria-selected="true"] > span')
    if (el && root.current) setBar({ x: el.getBoundingClientRect().left - root.current.getBoundingClientRect().left, w: el.offsetWidth })
  }, [value])
  return (
    <div ref={root} role="tablist" className="relative flex border-b border-m-border px-4">
      {items.map(([id, l]) => (
        <button key={id} role="tab" aria-selected={value === id} onClick={() => onChange(id)} className={cx('flex-1 min-w-0 h-12 m-label m-tr-fast', value === id ? 'text-m-primary' : 'text-m-text-muted')}>
          <span className="inline-block max-w-full truncate align-middle px-1">{l}</span>
        </button>
      ))}
      {bar && <span className="absolute left-0 bottom-0 h-[3px] w-[100px] origin-left rounded-t-full bg-m-primary m-spring" style={{ transform: `translateX(${bar.x}px) scaleX(${bar.w / 100})` }} />}
    </div>
  )
}

/* Segment: seçili zemin seçenekler arasında yayla kayar */
export function Segmented<T extends string>({ items, value, onChange, iconOnly }: { items: [T, string, LucideIcon?][]; value: T; onChange: (v: T) => void; iconOnly?: boolean }) {
  const idx = Math.max(0, items.findIndex(([id]) => id === value))
  return (
    <div role="radiogroup" className="relative grid h-11 rounded-full border border-m-outline overflow-hidden" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      <span aria-hidden className="absolute inset-y-0 left-0 bg-m-secondary-container m-spring" style={{ width: `${100 / items.length}%`, transform: `translateX(${idx * 100}%)` }} />
      {items.map(([id, l, I], i) => {
        const on = value === id
        return (
          <button key={id} role="radio" aria-checked={on} aria-label={iconOnly ? l : undefined} onClick={() => onChange(id)} className={cx('relative min-w-0 px-2 m-small inline-flex items-center justify-center gap-1.5 m-tr', i > 0 && 'border-l border-m-outline', on ? 'text-m-on-secondary-container' : 'text-m-text')}>
            {iconOnly && I ? <I size={18} /> : on ? <Check key="c" size={16} strokeWidth={2.4} className="shrink-0 m-slide-l" /> : I && <I size={16} className="shrink-0" />}{!iconOnly && <span className="truncate">{l}</span>}
          </button>
        )
      })}
    </div>
  )
}

/* Anahtar: topuz yayla kayar ve büyür, zemin 150 ms'de renk değiştirir */
export function Switch({ on, onChange, label }: { on: boolean; onChange?: () => void; label: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={onChange} className="h-12 w-[60px] grid place-items-center shrink-0">
      <span className={cx('w-[52px] h-8 rounded-full flex items-center m-tr-fast ring-inset', on ? 'bg-m-primary ring-0 ring-m-primary' : 'bg-m-surface-high ring-2 ring-m-outline')}>
        <span className={cx('ml-1 w-6 h-6 rounded-full grid place-items-center m-spring', on ? 'bg-m-on-primary text-m-primary' : 'bg-m-outline text-transparent')} style={{ transform: on ? 'translateX(20px)' : 'scale(0.667)' }}>
          <Check size={14} strokeWidth={3} className="m-tr-fast" />
        </span>
      </span>
    </button>
  )
}

export function Checkbox({ checked, error, tone = 'primary', onChange, children }: { checked?: boolean; error?: boolean; tone?: 'primary' | 'danger'; onChange?: () => void; children: ReactNode }) {
  return (
    <button role="checkbox" aria-checked={!!checked} onClick={onChange} className="min-h-12 w-full flex items-start gap-3 py-3 text-left">
      <span className={cx('mt-px w-[22px] h-[22px] shrink-0 rounded-[6px] grid place-items-center', checked ? (tone === 'danger' ? 'bg-m-danger text-m-surface' : 'bg-m-primary text-m-on-primary') : cx('border-2', error ? 'border-m-danger' : 'border-m-outline'))}>
        {checked && <Check size={16} strokeWidth={3} />}
      </span>
      <span className="m-caption text-m-text">{children}</span>
    </button>
  )
}

/* ---------- Gösterim ---------- */
type Tone = 'primary' | 'tertiary' | 'success' | 'warning' | 'danger' | 'neutral'
const toneCls: Record<Tone, string> = {
  primary: 'bg-m-primary-container text-m-on-primary-container',
  tertiary: 'bg-m-tertiary-container text-m-on-tertiary-container',
  success: 'bg-m-success-container text-m-on-success-container',
  warning: 'bg-m-warning-container text-m-on-warning-container',
  danger: 'bg-m-danger-container text-m-on-danger-container',
  neutral: 'bg-m-surface-muted text-m-text-muted',
}
export function Badge({ tone = 'primary', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cx('inline-flex items-center gap-1 h-6 px-2.5 rounded-full m-small whitespace-nowrap', toneCls[tone])}>{children}</span>
}

export type ApprovalStatus = 'draft' | 'pending' | 'approved' | 'rejected'
const status: Record<ApprovalStatus, [Tone, string]> = { draft: ['neutral', 'Taslak'], pending: ['warning', 'Onay bekliyor'], approved: ['success', 'Onaylandı'], rejected: ['danger', 'Reddedildi'] }
export function StatusBadge({ s }: { s: ApprovalStatus }) {
  return <Badge tone={status[s][0]}>{status[s][1]}</Badge>
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('bg-m-surface border border-m-border', !className?.includes('rounded-') && 'rounded-[20px]', className)}>{children}</div>
}

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const initials = name.split(' ').map((p) => p[0]).slice(0, size < 32 ? 1 : 2).join('')
  return <span className="rounded-full bg-m-secondary-container text-m-on-secondary-container grid place-items-center font-semibold shrink-0" style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}>{initials}</span>
}

export function ListRow({ icon: I, tone = 'primary', title, subtitle, trailing, last }: { icon?: LucideIcon; tone?: Tone; title: string; subtitle?: string; trailing?: ReactNode; last?: boolean }) {
  return (
    <button className="w-full min-h-[64px] pl-4 flex items-center gap-3 text-left active:bg-m-surface-muted">
      {I && <span className={cx('w-10 h-10 rounded-full grid place-items-center shrink-0', toneCls[tone])}><I size={20} /></span>}
      <span className={cx('flex-1 min-w-0 self-stretch flex items-center gap-3 pr-3 py-3', !last && 'border-b border-m-border')}>
        <span className="flex-1 min-w-0">
          <span className="block m-label text-m-text truncate">{title}</span>
          {subtitle && <span className="block m-caption text-m-text-muted truncate">{subtitle}</span>}
        </span>
        {trailing ?? <ChevronRight size={20} className="text-m-text-muted shrink-0" />}
      </span>
    </button>
  )
}

export function Rating({ value, size = 16, showValue = true }: { value: number; size?: number; showValue?: boolean }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`5 üzerinden ${value.toFixed(1).replace('.', ',')}`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={size} className={i <= Math.round(value) ? 'fill-m-warning text-m-warning' : 'text-m-outline'} />)}
      {showValue && <span className="ml-1 m-caption text-m-text-muted"><Num value={value} decimals={1} /></span>}
    </span>
  )
}

export function CommentRow({ name, time, rating, text }: { name: string; time: string; rating: number; text: string }) {
  return (
    <div className="flex gap-3 py-3">
      <Avatar name={name} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2"><span className="m-label text-m-text truncate">{name}</span><span className="m-caption text-m-text-muted shrink-0">{time}</span></div>
        <Rating value={rating} size={12} showValue={false} />
        <p className="m-body text-m-text mt-1">{text}</p>
      </div>
    </div>
  )
}

export function Skeleton({ className, style }: { className?: string; style?: CSSProperties }) {
  return <span style={style} className={cx('block m-skel rounded-[12px]', className)} />
}

function StateIcon({ icon: I }: { icon: LucideIcon }) {
  return <span className="m-grow w-[72px] h-[72px] rounded-full bg-m-primary-container text-m-on-primary-container grid place-items-center"><I size={32} /></span>
}
export function EmptyState({ icon, title, text, action, onAction }: { icon: LucideIcon; title: string; text: string; action?: string; onAction?: () => void }) {
  return (
    <div className="px-6 py-8 flex flex-col items-center text-center">
      <StateIcon icon={icon} />
      <h3 className="m-heading text-m-text mt-4">{title}</h3>
      <p className="m-body text-m-text-muted mt-1 max-w-[280px]">{text}</p>
      {action && <div className="mt-5"><Button variant="tonal" onClick={onAction}>{action}</Button></div>}
    </div>
  )
}
/* Hata: ikon büyüyerek belirir; "Tekrar dene"ye basınca yenile ikonu bir tur döner */
export function ErrorState({ onRetry, title = 'Bağlantı kurulamadı', text = 'İnternet bağlantını kontrol edip tekrar dene.', compact }: { onRetry?: () => void; title?: string; text?: string; compact?: boolean }) {
  const [spin, setSpin] = useState(0)
  return (
    <div className={cx('px-6', compact ? 'py-6' : 'py-8', 'flex flex-col items-center text-center')} role="alert">
      <StateIcon icon={CloudOff} />
      <h3 className="m-heading text-m-text mt-4">{title}</h3>
      <p className="m-body text-m-text-muted mt-1 max-w-[280px]">{text}</p>
      <div className="mt-5"><Button variant="tonal" icon={RefreshCw} iconKey={spin} iconClass={spin ? 'm-spin1' : undefined} onClick={() => { setSpin(spin + 1); onRetry && setTimeout(onRetry, 400) }}>Tekrar dene</Button></div>
    </div>
  )
}

/* Kısa bildirim: alttan kayarak gelir, 3 sn sonra kayıp gider. persist: vitrin ekranlarında sabit kalır */
export function Snackbar({ text, action, persist, onHide }: { text: string; action?: string; persist?: boolean; onHide?: () => void }) {
  const [phase, setPhase] = useState<'in' | 'out' | 'gone'>('in')
  useEffect(() => {
    if (persist) return
    const a = setTimeout(() => setPhase('out'), 3000)
    const b = setTimeout(() => { setPhase('gone'); onHide?.() }, 3250)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [persist, text])
  if (phase === 'gone') return null
  return (
    <div role="status" className={cx('min-h-12 pl-4 pr-1 rounded-[12px] bg-m-inverse-surface text-m-inverse-text flex items-center gap-2 m-float', phase === 'in' ? 'm-snack-in' : 'm-snack-out')}>
      <span className="flex-1 m-body py-3">{text}</span>
      {action && <button onClick={() => setPhase('out')} className="h-12 px-3 m-label text-m-primary-container">{action}</button>}
    </div>
  )
}

/* Alt sayfa: alttan yayla açılır, karartma %0 → %32. Tutamaçtan aşağı çekince (>80 px) kayarak kapanır.
   Ebeveyn relative olmalı; görünür alanın altına sabitlenir. */
export function Sheet({ title, children, footer, onClose, scrim = true }: { title?: ReactNode; children: ReactNode; footer?: ReactNode; onClose?: () => void; scrim?: boolean }) {
  const [drag, setDrag] = useState(0)
  const [closing, setClosing] = useState(false)
  const start = useRef<number | null>(null)
  const close = () => { if (!onClose || closing) return setDrag(0); setClosing(true); setTimeout(onClose, 250) }
  const handle = {
    onPointerDown: (e: React.PointerEvent) => { start.current = e.clientY; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId) },
    onPointerMove: (e: React.PointerEvent) => { if (start.current !== null) setDrag(Math.max(0, e.clientY - start.current)) },
    onPointerUp: () => { start.current = null; drag > 80 ? close() : setDrag(0) },
  }
  return (
    <div className={cx('absolute z-[5] flex flex-col justify-end overflow-hidden', scrim ? 'inset-0' : 'inset-x-0 bottom-0 top-[40%] pointer-events-none [&>*]:pointer-events-auto')}>
      {scrim && <div className={cx('absolute inset-0 bg-black/[0.32]', closing ? 'm-scrim-out' : 'm-scrim-in')} onClick={close} />}
      <div className={cx('relative flex flex-col', closing ? 'm-sheet-out' : 'm-sheet-in', scrim ? 'max-h-[88%]' : 'max-h-full')}>
        <div role="dialog" className={cx('relative flex flex-col min-h-0 bg-m-surface rounded-t-[28px] m-float', !scrim && 'border-t border-m-border', start.current === null && 'm-spring')} style={{ transform: drag ? `translateY(${drag}px)` : undefined }}>
          <div {...handle} className="pt-3 pb-2 grid place-items-center cursor-grab touch-none shrink-0" aria-label="Kapatmak için aşağı çek"><span className="w-8 h-1 rounded-full bg-m-outline" /></div>
          {title !== undefined && (
            <div {...handle} className="pl-6 pr-2 h-14 -mt-1 flex items-center justify-between shrink-0 touch-none">
              <h3 className="m-heading text-m-text min-w-0">{title}</h3>
              <IconButton icon={X} label="Kapat" onClick={close} />
            </div>
          )}
          <div className="px-6 pb-4 min-h-0 overflow-y-auto no-scrollbar">{children}</div>
          {footer && <div className="shrink-0 px-6 pt-3 pb-[34px] border-t border-m-border">{footer}</div>}
          {!footer && <div className="h-[26px] shrink-0" />}
        </div>
      </div>
    </div>
  )
}

export function PhotoUploader() {
  return (
    <div className="flex gap-2">
      <button className="w-[88px] h-[88px] rounded-[20px] border-2 border-dashed border-m-outline text-m-primary flex flex-col items-center justify-center gap-1">
        <ImagePlus size={24} /><span className="m-small">Ekle</span>
      </button>
      {['photo-1522708323590-d24dbb6b0267', 'photo-1505693416388-ac5ce068fe85'].map((id) => (
        <div key={id} className="relative w-[88px] h-[88px] rounded-[20px] overflow-hidden bg-m-surface-muted">
          <Img id={id} w={176} h={176} />
          <button aria-label="Fotoğrafı kaldır" className="absolute top-0 right-0 w-11 h-11 grid place-items-center">
            <span className="w-6 h-6 rounded-full bg-m-inverse-surface text-m-inverse-text grid place-items-center"><X size={14} /></span>
          </button>
        </div>
      ))}
    </div>
  )
}

/* Görsel: yüklenemezse surfaceMuted zemin kalır, alt metin görünmez */
export function Img({ id, w, h, className }: { id: string; w: number; h: number; className?: string }) {
  const [ok, setOk] = useState(true)
  return ok ? <img alt="" src={`https://images.unsplash.com/${id}?w=${w}&h=${h}&fit=crop&auto=format`} onError={() => setOk(false)} className={cx('w-full h-full object-cover', className)} /> : null
}

/* ---------- Etkinlik kartı (degradeli) ---------- */
export type EventItem = { id?: number; title: string; date: string; place: string; img: string; tag?: string; cat?: string; club?: string; going?: number }
export function EventCard({ e, width, joined }: { e: EventItem; width?: number; joined?: boolean }) {
  return (
    <button className={cx('relative h-[220px] rounded-[20px] overflow-hidden bg-m-surface-high text-left shrink-0 m-press m-press-98 m-press-flat', !width && 'w-full')} style={{ width }}>
      <Img id={e.img} w={560} h={440} />
      <span className="absolute inset-0 bg-gradient-to-b from-black/0 from-35% to-black/60" />
      <span className="absolute left-3 top-3"><Badge tone="neutral">{e.tag ?? e.cat}</Badge></span>
      {joined && <span className="absolute right-3 top-3"><Badge tone="success"><Check size={14} strokeWidth={2.6} />Katılıyorsun</Badge></span>}
      <span className="absolute inset-x-4 bottom-4">
        {e.club && <span className="block m-small text-white">{e.club}</span>}
        <span className="block m-heading text-white line-clamp-2">{e.title}</span>
        <span className="block m-caption text-white mt-1 truncate">{e.date} · {e.place}</span>
        {e.going !== undefined && <span className="block m-caption text-white truncate"><Num value={e.going} suffix=" katılımcı" /></span>}
      </span>
    </button>
  )
}

/* ---------- Yorumlar ---------- */
export function ReviewSummary({ avg, count, dist, empty }: { avg: number; count: number; dist: number[]; empty?: boolean }) {
  return (
    <div className="flex gap-5 items-center">
      <div className="text-center shrink-0">
        <div className="m-display text-m-text">{empty ? '—' : <Num value={avg} decimals={1} />}</div>
        <Rating value={empty ? 0 : avg} size={14} showValue={false} />
        <div className="m-caption text-m-text-muted mt-1">{empty ? 'Puan yok' : <Num value={count} suffix=" yorum" />}</div>
      </div>
      <div className="flex-1 min-w-0 flex flex-col gap-1">
        {dist.map((p, i) => (
          <div key={i} className="flex items-center gap-2 m-caption text-m-text-muted">
            <span className="w-2">{5 - i}</span>
            <span className="flex-1 h-1.5 rounded-full bg-m-surface-high overflow-hidden"><span className="block h-full rounded-full bg-m-primary" style={{ width: empty ? 0 : `${p}%` }} /></span>
          </div>
        ))}
      </div>
    </div>
  )
}
export type Review = { name: string; time: string; rating: number; text: string }
export function ReviewItem({ r: { name, time, rating, text }, onReport }: { r: Review; onReport?: () => void }) {
  return (
    <div className="py-4">
      <div className="flex items-center gap-3">
        <Avatar name={name} />
        <div className="flex-1 min-w-0"><div className="m-label text-m-text truncate">{name}</div><Rating value={rating} size={12} showValue={false} /></div>
        <span className="m-caption text-m-text-muted shrink-0">{time}</span>
      </div>
      <p className="m-body text-m-text mt-2">{text}</p>
      <div className="flex gap-1 -ml-3 mt-1">
        <button className="h-11 px-3 rounded-full m-small text-m-text-muted inline-flex items-center gap-1.5"><ThumbsUp size={16} />Faydalı (12)</button>
        <button onClick={onReport} className="h-11 px-3 rounded-full m-small text-m-text-muted inline-flex items-center gap-1.5"><Flag size={16} />Şikayet et</button>
      </div>
    </div>
  )
}

/* ---------- Harita ---------- */
export type PlaceKind = 'fac' | 'food' | 'transit' | 'atm' | 'health' | 'dorm'
export const placeKinds: Record<PlaceKind, { label: string; icon: LucideIcon; tone: Tone; cls: string }> = {
  fac: { label: 'Fakülteler', icon: GraduationCap, tone: 'primary', cls: toneCls.primary },
  food: { label: 'Yemek', icon: Utensils, tone: 'warning', cls: toneCls.warning },
  transit: { label: 'Ulaşım', icon: Bus, tone: 'success', cls: toneCls.success },
  atm: { label: 'ATM', icon: Banknote, tone: 'tertiary', cls: toneCls.tertiary },
  health: { label: 'Sağlık', icon: HeartPulse, tone: 'danger', cls: toneCls.danger },
  dorm: { label: 'Yurtlar', icon: BedDouble, tone: 'neutral', cls: toneCls.neutral },
}
export function BaseMap() {
  return (
    <div className="absolute inset-0 bg-m-surface-muted overflow-hidden" aria-hidden>
      <span className="absolute -left-6 top-6 w-28 h-24 rounded-[28px] bg-m-success-container opacity-60" />
      <span className="absolute right-[-30px] bottom-[-20px] w-40 h-32 rounded-full bg-m-primary-container opacity-70" />
      <span className="absolute left-[28%] top-0 bottom-0 w-3 bg-m-surface" />
      <span className="absolute left-[62%] top-0 bottom-0 w-2 bg-m-surface" />
      <span className="absolute top-[38%] left-0 right-0 h-3 bg-m-surface" />
      <span className="absolute top-[72%] left-0 right-0 h-2 bg-m-surface" />
      {[[8, 12, 14, 9], [38, 8, 16, 12], [70, 14, 12, 10], [10, 50, 12, 14], [40, 48, 14, 9], [72, 52, 14, 12], [36, 78, 16, 10]].map(([l, t, w, h], i) => (
        <span key={i} className="absolute rounded-[8px] bg-m-surface-high" style={{ left: `${l}%`, top: `${t}%`, width: `${w}%`, height: `${h}%` }} />
      ))}
    </div>
  )
}
/* İşaret: sırayla düşüp hafifçe zıplayarak yerleşir (i ile gecikme); seçilince yayla büyür */
export function MapMarker({ kind, active, onClick, label, i = 0 }: { kind: PlaceKind; active?: boolean; onClick?: () => void; label?: string; i?: number }) {
  const k = placeKinds[kind]
  return (
    <button aria-label={label ?? k.label} onClick={onClick} className="m-pin w-11 h-11 -ml-[22px] -mt-[22px] grid place-items-center" style={{ '--i': i } as CSSProperties}>
      <span className={cx('w-9 h-9 rounded-full grid place-items-center border-2 border-m-surface m-spring m-tr-fast', active ? 'scale-[1.22] bg-m-primary text-m-on-primary m-float' : toneCls[k.tone])}><k.icon size={18} /></span>
    </button>
  )
}
export function PriceMarker({ label, active, onClick, icon: I }: { label: string; active?: boolean; onClick?: () => void; icon?: LucideIcon }) {
  return (
    <button onClick={onClick} className="h-11 -translate-x-1/2 -translate-y-1/2 flex items-center">
      <span className={cx('m-pin h-8 px-3 rounded-full m-small inline-flex items-center border-2 border-m-surface gap-1 whitespace-nowrap m-spring m-tr-fast', active && 'scale-110', active ? 'bg-m-primary text-m-on-primary' : 'bg-m-surface text-m-text border-m-border')}>{I && <I size={14} />}{label}</span>
    </button>
  )
}
export function MiniMap({ place = 'Mühendislik Fakültesi', distance = '350 m', action = true }: { place?: string; distance?: string; action?: boolean }) {
  return (
    <Card className="overflow-hidden">
      <div className="relative h-[120px]"><BaseMap /><span className="absolute left-1/2 top-1/2"><MapMarker kind="fac" active /></span></div>
      <div className="pl-4 pr-2 py-3 min-h-[64px] flex items-center gap-2">
        <div className="flex-1 min-w-0"><div className="m-label text-m-text truncate">{place}</div><div className="m-caption text-m-text-muted truncate">{distance} · yürüyerek 5 dk</div></div>
        {action && <Button variant="text">Yol tarifi</Button>}
      </div>
    </Card>
  )
}

/* ============================================================
   Ortak kalıplar
   ============================================================ */
export type DataState = 'ready' | 'loading' | 'empty' | 'error'

/** Phone görünür alanını kaplayan ekran kabı; `overlay` (alt sayfa) görünür alanın altına oturur */
export function Screen({ children, overlay }: { children: ReactNode; overlay?: ReactNode }) {
  return (
    <div className="absolute inset-0 flex flex-col">
      {children}
      {overlay}
    </div>
  )
}

function Radio({ on, error }: { on: boolean; error?: boolean }) {
  return (
    <span className={cx('w-[22px] h-[22px] rounded-full border-2 grid place-items-center shrink-0', on ? 'border-m-primary' : error ? 'border-m-danger' : 'border-m-outline')}>
      {on && <span className="w-[10px] h-[10px] rounded-full bg-m-primary" />}
    </span>
  )
}

/** "Şikayet et" alt sayfası */
export function ReportSheet({ onClose, error, sending, sent, subject = 'yorumu' }: { onClose?: () => void; error?: boolean; sending?: boolean; sent?: boolean; subject?: string }) {
  const reasons = ['Hakaret', 'Spam', 'Yanlış bilgi', 'Diğer']
  const [sel, setSel] = useState<number | null>(error ? null : 2)
  if (sent)
    return (
      <Sheet title="Şikayet et" onClose={onClose} footer={<Button full variant="tonal" onClick={onClose}>Tamam</Button>}>
        <div className="flex flex-col items-center text-center py-4">
          <span className="w-[72px] h-[72px] rounded-full bg-m-success-container text-m-on-success-container grid place-items-center"><Check size={32} strokeWidth={2.4} /></span>
          <div className="m-heading text-m-text mt-4">Bildirimin alındı</div>
          <p className="m-body text-m-text-muted mt-1">Moderatörlerimiz 24 saat içinde inceleyecek. Teşekkürler!</p>
        </div>
      </Sheet>
    )
  return (
    <Sheet title="Şikayet et" onClose={onClose} footer={<div className="grid grid-cols-2 gap-2"><Button variant="outline" onClick={onClose}>Vazgeç</Button><Button variant="danger" loading={sending}>Gönder</Button></div>}>
      <p className="m-body text-m-text-muted">Bu {subject} neden bildiriyorsun? Bildirimin moderatörlere anonim olarak iletilir.</p>
      <div className="mt-2 rounded-[20px] border border-m-border overflow-hidden" role="radiogroup">
        {reasons.map((r, i) => (
          <button key={r} role="radio" aria-checked={sel === i} onClick={() => setSel(i)} className={cx('w-full min-h-12 px-4 flex items-center gap-3 text-left active:bg-m-surface-muted', i < reasons.length - 1 && 'border-b border-m-border')}>
            <Radio on={sel === i} error={error && sel === null} />
            <span className="m-body text-m-text">{r}</span>
          </button>
        ))}
      </div>
      {error && sel === null && <p className="m-caption text-m-danger mt-1.5">Lütfen bir neden seç.</p>}
      <div className="mt-4 flex flex-col gap-1.5">
        <span className="m-label text-m-text">Açıklama {sel !== 3 && <span className="m-caption text-m-text-muted">(isteğe bağlı)</span>}</span>
        <span className={cx('min-h-[96px] p-4 rounded-[12px] bg-m-surface-muted m-body', sel === 2 ? 'text-m-text' : 'text-m-text-muted')}>
          {sel === 2 ? 'Belirtilen fiyat güncel değil, bu yıl fiyatlar değişti.' : 'Kısaca açıkla…'}
        </span>
      </div>
    </Sheet>
  )
}

/** Ortak yorum bölümü: ortalama, dağılım, sıralama ve liste (+ tüm veri halleri) */
export function ReviewSection({ state = 'ready', avg, count, dist, reviews, limit, onReport, onWrite, sort = true }: {
  state?: DataState; avg: number; count: number; dist: number[]; reviews: Review[]; limit?: number; onReport?: () => void; onWrite?: () => void; sort?: boolean
}) {
  const [s, setS] = useState(0)
  if (state === 'loading')
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <div className="flex gap-5"><Skeleton className="w-[96px] h-[90px] rounded-[20px]" /><div className="flex-1 flex flex-col gap-2.5 justify-center">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-2 w-full rounded-full" />)}</div></div>
        {[0, 1, 2].map((i) => <div key={i} className="flex gap-3 mt-2"><Skeleton className="w-10 h-10 rounded-full shrink-0" /><div className="flex-1 flex flex-col gap-2"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-3/4" /></div></div>)}
      </div>
    )
  if (state === 'error') return <Card><ErrorState compact /></Card>
  const empty = state === 'empty'
  return (
    <div>
      <ReviewSummary avg={avg} count={count} dist={dist} empty={empty} />
      {sort && !empty && <div className="mt-4 overflow-hidden"><FilterChips items={['En yeni', 'En faydalı', 'En yüksek', 'En düşük']} value={s} onChange={setS} /></div>}
      {empty ? (
        <div><EmptyState icon={MessageSquare} title="Henüz yorum yok" text="Deneyimini paylaşarak diğer öğrencilere yardımcı ol." action="İlk yorumu yaz" onAction={onWrite} /></div>
      ) : (
        <div className="mt-1 divide-y divide-m-border">{reviews.slice(0, limit).map((r) => <ReviewItem key={r.name} r={r} onReport={onReport} />)}</div>
      )}
    </div>
  )
}

/** "Yorum yaz" alt sayfası */
export function WriteReviewSheet({ onClose, sending }: { onClose?: () => void; sending?: boolean }) {
  const [stars, setStars] = useState(4)
  const [tags, setTags] = useState<string[]>(['Temizlik'])
  const all = ['Temizlik', 'Ulaşım', 'Yemek', 'İnternet', 'Güvenlik', 'Sessizlik']
  return (
    <Sheet title="Yorum yaz" onClose={onClose} footer={<Button full loading={sending}>Gönder</Button>}>
      <div className="flex flex-col items-center">
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} aria-label={`${n} yıldız`} onClick={() => setStars(n)} className="w-12 h-12 grid place-items-center">
              <Star size={32} className={n <= stars ? 'fill-m-warning text-m-warning' : 'text-m-outline'} />
            </button>
          ))}
        </div>
        <span className="m-caption text-m-text-muted">{['', 'Çok kötü', 'Kötü', 'İdare eder', 'İyi', 'Mükemmel'][stars]}</span>
      </div>
      <div className="mt-3 m-label text-m-text">Neleri beğendin?</div>
      <div className="mt-1 flex flex-wrap gap-x-2">
        {all.map((t) => <Chip key={t} selected={tags.includes(t)} onClick={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])}>{t}</Chip>)}
      </div>
      <div className="mt-3 flex flex-col gap-1.5">
        <span className="m-label text-m-text">Yorumun</span>
        <span className="min-h-[100px] p-4 rounded-[12px] bg-m-surface-muted ring-2 ring-inset ring-m-primary m-body text-m-text">
          Odalar temiz ve ferah, çalışma salonu geç saate kadar açık.<span className="inline-block ml-px w-[2px] h-5 align-middle bg-m-primary animate-pulse" />
        </span>
        <span className="m-caption text-m-text-muted text-right">58 / 500</span>
      </div>
      <div className="mt-1"><span className="m-label text-m-text">Fotoğraf ekle (isteğe bağlı)</span><div className="mt-2"><PhotoUploader /></div></div>
      <p className="m-caption text-m-text-muted mt-4">Yorumun adınla yayınlanır. Hakaret ve kişisel bilgi içeren yorumlar kaldırılır.</p>
    </Sheet>
  )
}

/** Form/akış ekranı: isteğe bağlı üst bar + kayan içerik + güvenli alanın üstüne sabit ana eylem */
export function FormScreen({ children, title, footer }: { children: ReactNode; title?: string; footer?: ReactNode }) {
  return (
    <div className="absolute inset-0 flex flex-col">
      {title && <TopBar title={title} />}
      <div className={cx('flex-1 min-h-0 overflow-y-auto no-scrollbar flex flex-col px-4', footer ? 'pb-4' : 'pb-[34px]')}>{children}</div>
      {footer && <div className="shrink-0 bg-m-background px-4 pt-3 pb-[34px]">{footer}</div>}
    </div>
  )
}
