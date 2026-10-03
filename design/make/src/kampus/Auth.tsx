import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { CalendarDays, MapPin, Tag, Bell, Eye, EyeOff, ChevronDown, Check, MailCheck, KeyRound, Navigation } from 'lucide-react'
import { Button, TextField, Card, Badge, Checkbox, Select, FormScreen as Screen, Logo } from './m3'

/* ---------- Shared bits ---------- */
const Pw = ({ shown }: { shown?: boolean }) => (
  <button aria-label="Şifreyi göster" className="w-11 h-11 grid place-items-center">{shown ? <EyeOff size={20} /> : <Eye size={20} />}</button>
)

function ErrorBanner({ children }: { children: ReactNode }) {
  return <div className="rounded-[12px] bg-m-danger-container px-4 py-3 m-caption text-m-on-danger-container">{children}</div>
}

/* ---------- Splash ---------- */
export function Splash() {
  return (
    <div className="h-full bg-m-primary flex flex-col items-center justify-center relative">
      <span className="m-grow text-[40px] leading-[44px] font-bold tracking-tight text-m-on-primary">
        Kampüs<span className="opacity-60">.</span>
      </span>
      <span className="m-enter m-caption text-m-on-primary mt-2" style={{ '--i': 3 } as CSSProperties}>Fırat Üniversitesi öğrencileri için</span>
      <span className="absolute bottom-16 flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <span key={i} className="w-2 h-2 rounded-full bg-m-on-primary animate-pulse" style={{ animationDelay: `${i * 0.2}s` }} />
        ))}
      </span>
    </div>
  )
}

/* ---------- Onboarding ---------- */
const slides = [
  { icon: CalendarDays, title: 'Kampüste neler oluyor?', text: 'Konserler, söyleşiler ve kulüp etkinliklerini kaçırma. Tek dokunuşla takvimine ekle.' },
  { icon: MapPin, title: 'Yolunu kolayca bul', text: 'Fakülteler, yemekhane, kütüphane ve ring durakları harita üzerinde.' },
  { icon: Tag, title: 'Al, sat, paylaş', text: 'Ders kitabı, ev arkadaşı ve not ilanlarını öğrenciler arasında güvenle paylaş.' },
]

function Illustration({ i }: { i: number }) {
  const Icon = slides[i].icon
  return (
    <div className="relative h-[300px] rounded-[28px] bg-m-surface-muted overflow-hidden grid place-items-center">
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 361 300" aria-hidden>
        {i === 1 ? (
          <>
            <path d="M0 150 H361 M120 0 V300 M250 0 V300" className="stroke-m-surface" strokeWidth="14" fill="none" />
            <path d="M60 240 C 140 240, 140 120, 250 110" className="stroke-m-primary" strokeWidth="3" strokeDasharray="7 7" fill="none" />
          </>
        ) : (
          [0, 1, 2, 3].map((k) => <circle key={k} cx="180" cy="150" r={50 + k * 38} className="stroke-m-outline" strokeOpacity="0.5" fill="none" />)
        )}
      </svg>
      <span className="relative w-24 h-24 rounded-[28px] bg-m-primary-container text-m-on-primary-container grid place-items-center">
        <Icon size={44} strokeWidth={1.8} />
      </span>
    </div>
  )
}

/* Slayt: çizim ile yazı farklı mesafeden kayar (paralaks); noktalar uzayıp kısalır. Kaydırarak ya da noktalarla değişir. */
export function Onboarding({ index: start }: { index: number }) {
  const [[index, dir], setSlide] = useState<[number, number]>([start, 0])
  const go = (n: number) => n >= 0 && n < slides.length && n !== index && setSlide([n, n > index ? 1 : -1])
  const down = useRef<number | null>(null)
  const s = slides[index]
  const last = index === slides.length - 1
  const shift = (px: number) => ({ '--dx': `${px * dir}px` }) as CSSProperties
  return (
    <Screen>
      <div className="h-14 flex items-center justify-end">
        {!last && <Button variant="text" onClick={() => go(slides.length - 1)}>Atla</Button>}
      </div>
      <div
        className="touch-pan-y overflow-hidden rounded-[28px]"
        onPointerDown={(e) => { down.current = e.clientX }}
        onPointerUp={(e) => { if (down.current === null) return; const d = e.clientX - down.current; down.current = null; if (Math.abs(d) > 40) go(index + (d < 0 ? 1 : -1)) }}
      >
        <div key={index} className={dir ? 'm-slide-x' : undefined} style={shift(40)}><Illustration i={index} /></div>
      </div>
      <div className="relative h-1.5 mt-8" role="tablist" aria-label="Tanıtım">
        {slides.map((_, k) => (
          <button key={k} role="tab" aria-selected={k === index} aria-label={`${k + 1}. slayt`} onClick={() => go(k)} style={{ transform: `translateX(${k * 12 + (k > index ? 18 : 0)}px)` }} className="absolute left-0 top-0 h-1.5 w-6 m-spring before:absolute before:-inset-3 before:content-['']">
            <span className={`absolute left-0 top-0 h-1.5 w-6 rounded-full origin-left m-spring m-tr ${k === index ? 'bg-m-primary' : 'scale-x-[0.25] bg-m-outline'}`} />
          </button>
        ))}
      </div>
      <div key={index} className={dir ? 'm-slide-x overflow-hidden' : undefined} style={shift(96)}>
        <h1 className="m-title text-m-text mt-4">{s.title}</h1>
        <p className="m-body text-m-text-muted mt-2">{s.text}</p>
      </div>
      <div className="flex-1" />
      {last ? (
        <>
          <Card className="divide-y divide-m-border">
            {[
              { icon: Bell, t: 'Bildirimler', d: 'Duyuru ve etkinlik hatırlatmaları' },
              { icon: Navigation, t: 'Konum', d: 'Haritada nerede olduğunu göster' },
            ].map(({ icon: I, t, d }) => (
              <div key={t} className="min-h-[64px] px-4 flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-m-primary-container text-m-on-primary-container grid place-items-center"><I size={20} /></span>
                <div className="flex-1">
                  <div className="m-label text-m-text">{t}</div>
                  <div className="m-caption text-m-text-muted">{d}</div>
                </div>
              </div>
            ))}
          </Card>
          <div className="mt-4 flex flex-col gap-2">
            <Button full>İzin ver ve başla</Button>
            <Button full variant="text">Şimdi değil</Button>
          </div>
        </>
      ) : (
        <Button full onClick={() => go(index + 1)}>Devam</Button>
      )}
    </Screen>
  )
}

/* ---------- Login ---------- */
export function Login({ state = 'normal' }: { state?: 'normal' | 'error' | 'loading' }) {
  const err = state === 'error'
  return (
    <Screen>
      <div className="pt-10">
        <Logo />
        <h1 className="m-title text-m-text mt-6">Tekrar hoş geldin</h1>
        <p className="m-body text-m-text-muted mt-1">Üniversite e-postanla giriş yap.</p>
      </div>
      <div className="mt-8 flex flex-col gap-4">
        {err && <ErrorBanner>E-posta veya şifre hatalı. 2 deneme hakkın kaldı.</ErrorBanner>}
        <TextField label="Üniversite e-postası" value={state === 'normal' ? '' : 'ayse.yilmaz@firat.edu.tr'} placeholder="ad.soyad@firat.edu.tr" state={err ? 'error' : 'normal'} />
        <TextField label="Şifre" value={state === 'normal' ? '' : '••••••••'} placeholder="Şifreni gir" state={err ? 'error' : 'normal'} trailing={<Pw />} helper={err ? 'Şifre en az 8 karakter olmalı.' : undefined} />
        <div className="-mt-2 flex justify-end"><Button variant="text">Şifremi unuttum</Button></div>
        <Button full state={state === 'loading' ? 'loading' : state === 'normal' ? 'disabled' : 'normal'}>Giriş yap</Button>
      </div>
      <div className="flex-1" />
      <div className="flex items-center gap-3 my-4"><span className="flex-1 h-px bg-m-outline" /><span className="m-caption text-m-text-muted">veya</span><span className="flex-1 h-px bg-m-outline" /></div>
      <Button full variant="secondary">Misafir olarak devam et</Button>
      <p className="m-caption text-m-text-muted text-center mt-4">
        Hesabın yok mu? <span className="m-label text-m-primary">Kayıt ol</span>
      </p>
    </Screen>
  )
}

/* ---------- Register ---------- */
export function Register({ state = 'normal' }: { state?: 'normal' | 'error' | 'loading' }) {
  const err = state === 'error'
  return (
    
      <Screen title="Kayıt ol" footer={<Button full state={state === 'loading' ? 'loading' : 'normal'}>Hesap oluştur</Button>}>
        <p className="m-body text-m-text-muted mt-4">Yalnızca @firat.edu.tr adresleriyle kayıt olunabilir.</p>
        <div className="mt-6 flex flex-col gap-4">
          <TextField label="Ad soyad" value="Ayşe Yılmaz" />
          <TextField
            label="Üniversite e-postası"
            value={err ? 'ayse.yilmaz@gmail.com' : 'ayse.yilmaz@firat.edu.tr'}
            state={err ? 'error' : 'normal'}
            helper={err ? 'Lütfen @firat.edu.tr uzantılı adresini kullan.' : undefined}
          />
          <TextField
            label="Şifre"
            value={err ? '••••' : '••••••••••'}
            state={err ? 'error' : state === 'normal' ? 'focus' : 'normal'}
            trailing={<Pw />}
            helper={err ? 'En az 8 karakter, bir rakam içermeli.' : 'En az 8 karakter, bir rakam içermeli.'}
          />
          <div className="flex gap-3">
            <Select label="Bölüm" value="Bilgisayar Müh." />
            <div className="w-[120px]"><Select label="Sınıf" value={err ? undefined : '3. sınıf'} error={err ? 'Sınıf seç' : undefined} /></div>
          </div>
          <div>
            <Checkbox checked={!err} error={err}>
              <span className="text-m-primary font-semibold">KVKK Aydınlatma Metni</span>'ni okudum, kişisel verilerimin işlenmesini kabul ediyorum.
            </Checkbox>
            {err && <span className="m-caption text-m-danger pl-9 block">Devam etmek için onay gerekli.</span>}
          </div>
        </div>
      </Screen>

  )
}

/* ---------- Verify ---------- */
export function Verify({ state = 'normal' }: { state?: 'normal' | 'error' | 'loading' }) {
  const [left, setLeft] = useState(42)
  useEffect(() => {
    if (left <= 0) return
    const t = setTimeout(() => setLeft(left - 1), 1000)
    return () => clearTimeout(t)
  }, [left])
  const [code, setCode] = useState(state === 'normal' ? '481' : '481903')
  const digits = Array.from({ length: 6 }, (_, i) => code[i] ?? '')
  const err = state === 'error'
  return (
    
      <Screen title="E-posta doğrulama" footer={<Button full state={state === 'loading' ? 'loading' : state === 'normal' ? 'disabled' : 'normal'}>Doğrula</Button>}>
        <span className="mt-8 w-14 h-14 rounded-full bg-m-primary-container text-m-on-primary-container grid place-items-center"><MailCheck size={26} /></span>
        <h1 className="m-title text-m-text mt-4">Kodu gir</h1>
        <p className="m-body text-m-text-muted mt-1">
          <span className="text-m-text font-semibold">ayse.yilmaz@firat.edu.tr</span> adresine 6 haneli bir kod gönderdik.
        </p>
        <label className="relative mt-8 grid grid-cols-6 gap-2" aria-label="Doğrulama kodu">
          <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} disabled={state !== 'normal'} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} className="absolute inset-0 opacity-0 caret-transparent" />
          {digits.map((d, i) => {
            const active = state === 'normal' && i === Math.min(code.length, 5) && !d
            return (
              <span
                key={`${i}${d}`}
                className={`${d && state === 'normal' ? 'm-pop-soft' : ''} h-14 rounded-[12px] bg-m-surface-muted grid place-items-center m-title ${
                  err ? 'ring-2 ring-inset ring-m-danger text-m-text' : active ? 'ring-2 ring-inset ring-m-primary' : 'text-m-text'
                }`}
              >
                {d || (active && <span className="w-[2px] h-6 bg-m-primary" />)}
              </span>
            )
          })}
        </label>
        {err && <p className="m-caption text-m-danger mt-2">Kod hatalı veya süresi dolmuş. Tekrar dene.</p>}
        <div className="mt-6 flex items-center justify-between">
          <span className="m-caption text-m-text-muted">Kod gelmedi mi?</span>
          {left > 0 ? (
            <span className="h-11 flex items-center m-label text-m-text-muted">
              Tekrar gönder · 0:{String(left).padStart(2, '0')}
            </span>
          ) : (
            <Button variant="text" onClick={() => setLeft(60)}>Kodu tekrar gönder</Button>
          )}
        </div>
      </Screen>

  )
}

/* ---------- Reset password ---------- */
export function ResetPassword({ step = 'request' }: { step?: 'request' | 'loading' | 'new' | 'done' }) {
  if (step === 'done')
    return (
      <Screen>
        <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
          <span className="w-[72px] h-[72px] rounded-full bg-m-success-container text-m-on-success-container grid place-items-center"><Check size={30} strokeWidth={2.5} /></span>
          <h1 className="m-title text-m-text mt-4">Şifren güncellendi</h1>
          <p className="m-body text-m-text-muted mt-1">Yeni şifrenle giriş yapabilirsin.</p>
        </div>
        <Button full>Giriş yap</Button>
      </Screen>
    )
  if (step === 'new')
    return (
      
        <Screen title="Yeni şifre" footer={<Button full>Şifreyi kaydet</Button>}>
          <div className="mt-6 flex flex-col gap-4">
            <TextField label="Yeni şifre" value="••••••••••" trailing={<Pw />} />
            <div className="flex gap-1.5 -mt-2">
              {[0, 1, 2, 3].map((i) => <span key={i} className={`flex-1 h-1 rounded-full ${i < 3 ? 'bg-m-success' : 'bg-m-outline'}`} />)}
            </div>
            <span className="m-caption text-m-success -mt-2">Güçlü şifre</span>
            <TextField label="Yeni şifre (tekrar)" value="•••••••••" state="error" trailing={<Pw />} helper="Şifreler eşleşmiyor." />
          </div>
        </Screen>

    )
  return (
    
      <Screen title="Şifre sıfırlama" footer={<><Button full state={step === 'loading' ? 'loading' : 'normal'}>Kod gönder</Button><div className="mt-1"><Button full variant="text">Girişe dön</Button></div></>}>
        <span className="mt-8 w-14 h-14 rounded-full bg-m-primary-container text-m-on-primary-container grid place-items-center"><KeyRound size={26} /></span>
        <h1 className="m-title text-m-text mt-4">Şifreni mi unuttun?</h1>
        <p className="m-body text-m-text-muted mt-1">E-posta adresini gir, sana sıfırlama kodu gönderelim.</p>
        <div className="mt-6"><TextField label="Üniversite e-postası" value="ayse.yilmaz@firat.edu.tr" /></div>
        <div className="mt-3"><Badge tone="neutral">Kod 10 dakika geçerlidir</Badge></div>
      </Screen>

  )
}
