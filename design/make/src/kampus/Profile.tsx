import { useRef, useState, type ReactNode } from 'react'
import {
  Settings as Gear, Pencil, Camera, CalendarDays, MapPin, Tag, Sun, Moon, Smartphone, Lock, EyeOff,
  LogOut, Trash2, ChevronDown, UserRound, Check, AlertTriangle, BookOpen,
} from 'lucide-react'
import { Avatar, Badge, Button, Card, Chip, CommentRow, IconButton, ListRow, TextField, TopBar, Switch, Select, Segmented, Checkbox, Screen, useScrollY } from './m3'

const cover = 'https://images.unsplash.com/photo-1670528148572-9270351b95bd?w=800&h=320&fit=crop&auto=format'

/* Kapak: yüklenemezse surfaceMuted düz zemin kalır, alt metin görünmez */
function Cover({ dim, parallax }: { dim?: boolean; parallax?: boolean }) {
  const [ok, setOk] = useState(true)
  const ref = useRef<HTMLImageElement>(null)
  /* Paralaks: kapak içerikten yavaş kayar (0,4×) ve hafifçe büyür; stil doğrudan yazılır */
  useScrollY((y) => {
    const el = ref.current
    if (!parallax || !el || el.closest('.m-reduce') || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const v = Math.min(Math.max(y, 0), 150)
    el.style.transform = `translateY(${v * 0.4}px) scale(${1 + v / 1000})`
  })
  return ok ? <img ref={ref} src={cover} alt="" onError={() => setOk(false)} className={`w-full h-full object-cover origin-bottom will-change-transform ${dim ? 'opacity-80' : ''}`} /> : null
}
const interests = ['Yazılım', 'Fotoğrafçılık', 'Doğa yürüyüşü', 'Satranç', 'Müzik']

function Section({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <section className="mt-8">
      <div className="px-4 mb-3 flex items-center justify-between">
        <h2 className="m-heading text-m-text">
          {title} {count !== undefined && <span className="text-m-text-muted font-normal">· {count}</span>}
        </h2>
        <button className="h-11 px-1 m-label text-m-primary">Tümü</button>
      </div>
      {children}
    </section>
  )
}


function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-6">
      <div className="px-4 mb-2 m-caption font-semibold text-m-text-muted uppercase tracking-wider">{title}</div>
      <Card className="mx-4 overflow-hidden">{children}</Card>
    </div>
  )
}

/* ---------- Profil ---------- */
export function Profile() {
  return (
    <div className="pb-6">
      <div className="relative h-[150px] bg-m-surface-muted overflow-hidden">
        <Cover parallax />
        <div className="absolute top-2 right-2 flex gap-1">
          <IconButton icon={Gear} label="Ayarlar" tone="surface" />
        </div>
      </div>
      <div className="relative z-10 px-4 -mt-[45px] flex items-end justify-between">
        <span className="rounded-full p-[3px] bg-m-surface"><Avatar name="Ayşe Yılmaz" size={84} /></span>
        <Button variant="secondary"><Pencil size={16} />Düzenle</Button>
      </div>
      <div className="px-4 mt-3">
        <h1 className="m-title text-m-text">Ayşe Yılmaz</h1>
        <p className="m-body text-m-text-muted">Bilgisayar Mühendisliği · 3. sınıf</p>
        <div className="mt-4 flex gap-6">
          {[['12', 'Etkinlik'], ['3', 'İlan'], ['8', 'Yorum']].map(([n, l]) => (
            <div key={l}><div className="m-heading text-m-text">{n}</div><div className="m-caption text-m-text-muted">{l}</div></div>
          ))}
        </div>
      </div>
      <div className="mt-5 flex gap-2 overflow-x-auto no-scrollbar px-4">
        {interests.map((i) => <Chip key={i}>{i}</Chip>)}
      </div>

      <Section title="Katıldığım etkinlikler" count={12}>
        <Card className="mx-4">
          <ListRow icon={CalendarDays} title="Bahar Şenliği Konseri" subtitle="22 Kas 2026, 19:00 · Kongre Merkezi" />
          <ListRow icon={CalendarDays} tone="success" title="Hazar Gölü Doğa Yürüyüşü" subtitle="29 Kas 2026, 08:30 · Rektörlük önü" last />
        </Card>
      </Section>

      <Section title="İlanlarım" count={3}>
        <div className="flex gap-3 overflow-x-auto no-scrollbar px-4">
          {[
            { t: 'Calculus ders kitabı', p: '250,00 TL', s: 'Yayında', tone: 'success' as const, img: 'photo-1544947950-fa07a98d237f' },
            { t: 'Ev arkadaşı aranıyor', p: '3.500,00 TL', s: 'Beklemede', tone: 'warning' as const, img: 'photo-1522708323590-d24dbb6b0267' },
          ].map((a) => (
            <Card key={a.t} className="w-[200px] shrink-0 overflow-hidden">
              <div className="h-[100px] bg-m-surface-muted"><img src={`https://images.unsplash.com/${a.img}?w=400&h=200&fit=crop&auto=format`} alt={a.t} className="w-full h-full object-cover" /></div>
              <div className="p-3">
                <Badge tone={a.tone}>{a.s}</Badge>
                <div className="m-label text-m-text mt-2 truncate">{a.t}</div>
                <div className="m-caption text-m-text-muted">{a.p}</div>
              </div>
            </Card>
          ))}
        </div>
      </Section>

      <Section title="Yorumlarım" count={8}>
        <Card className="mx-4 px-4 divide-y divide-m-border">
          <CommentRow name="Ayşe Yılmaz" time="Dün" rating={5} text="Merkez Kütüphane'nin 3. katı sınav döneminde en sessiz yer." />
          <CommentRow name="Ayşe Yılmaz" time="18 Kas" rating={3} text="Yemekhanede akşam sırası çok uzundu, menü güzeldi ama." />
        </Card>
      </Section>
    </div>
  )
}

/* ---------- Profili düzenle ---------- */
export function EditProfile({ saving }: { saving?: boolean }) {
  const [sel, setSel] = useState<string[]>(['Yazılım', 'Fotoğrafçılık', 'Doğa yürüyüşü'])
  const all = [...interests, 'Tiyatro', 'Basketbol', 'Girişimcilik', 'Kitap kulübü', 'Gönüllülük']
  const toggle = (i: string) => setSel((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]))
  return (
    <>
      <TopBar title="Profili düzenle" />
      <div className="pb-[34px]">
        <div className="relative h-[130px] bg-m-surface-muted">
          <Cover dim />
          <button className="absolute right-3 bottom-3 h-11 px-4 rounded-full bg-m-surface text-m-text m-float m-label flex items-center gap-2">
            <Camera size={18} />Kapağı değiştir
          </button>
        </div>
        <div className="relative z-10 px-4 -mt-[45px] flex items-end gap-3">
          <span className="relative rounded-full p-[3px] bg-m-surface">
            <Avatar name="Ayşe Yılmaz" size={84} />
            <button aria-label="Fotoğrafı değiştir" className="absolute -right-4 -bottom-2 w-11 h-11 grid place-items-center">
              <span className="w-8 h-8 rounded-full bg-m-primary text-m-on-primary grid place-items-center ring-[3px] ring-m-surface"><Camera size={16} /></span>
            </button>
          </span>
        </div>
        <div className="px-4 mt-6 flex flex-col gap-4">
          <TextField label="Ad soyad" value="Ayşe Yılmaz" />
          <div className="flex gap-3">
            <Select label="Bölüm" value="Bilgisayar Müh." />
            <div className="w-[120px]"><Select label="Sınıf" value="3. sınıf" /></div>
          </div>
          <div>
            <div className="flex items-center justify-between">
              <span className="m-label text-m-text">İlgi alanları</span>
              <span className="m-caption text-m-text-muted">{sel.length}/5 seçili</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {all.map((i) => (
                <span key={i} onClick={() => toggle(i)} className="contents">
                  <Chip selected={sel.includes(i)}>{i}</Chip>
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="px-4 mt-8"><Button full state={saving ? 'loading' : 'normal'}>Kaydet</Button></div>
      </div>
    </>
  )
}

/* ---------- Ayarlar ---------- */
export function Settings({ confirmDelete }: { confirmDelete?: boolean }) {
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('system')
  const [n, setN] = useState({ duyuru: true, etkinlik: true, ilan: false, kampanya: false })
  const [dialog, setDialog] = useState(!!confirmDelete)
  const [typed, setTyped] = useState(confirmDelete)
  const themes: ['light' | 'dark' | 'system', string, typeof Sun][] = [['light', 'Açık', Sun], ['dark', 'Koyu', Moon], ['system', 'Sistem', Smartphone]]
  const notif: [keyof typeof n, string, string][] = [
    ['duyuru', 'Duyurular', 'Üniversite ve fakülte duyuruları'],
    ['etkinlik', 'Etkinlik hatırlatmaları', 'Katılacağın etkinlikten 1 saat önce'],
    ['ilan', 'İlan mesajları', 'İlanlarına gelen yanıtlar'],
    ['kampanya', 'Kampanyalar', 'Öğrenci indirimleri'],
  ]
  return (
    <Screen overlay={dialog && (
        <div className="absolute inset-0 z-20 bg-black/40 flex items-center px-6">
          <Card className="w-full p-6 rounded-[28px] m-float">
            <span className="w-12 h-12 rounded-full bg-m-danger-container text-m-on-danger-container grid place-items-center"><AlertTriangle size={24} /></span>
            <h3 className="m-heading text-m-text mt-4">Hesabın silinsin mi?</h3>
            <p className="m-body text-m-text-muted mt-1">Etkinliklerin, 3 ilanın ve 8 yorumun kalıcı olarak silinecek. Bu işlem geri alınamaz.</p>
            <div className="mt-4"><Checkbox tone="danger" checked={typed} onChange={() => setTyped(!typed)}>Anladım, hesabımı silmek istiyorum.</Checkbox></div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => setDialog(false)}>Vazgeç</Button>
              <Button variant="danger" state={typed ? 'normal' : 'disabled'}>Hesabı sil</Button>
            </div>
          </Card>
        </div>
      )}>
      <TopBar title="Ayarlar" />
      <div className="flex-1 overflow-y-auto no-scrollbar pb-[34px]">
        <Group title="Tema">
          <div className="p-3"><Segmented items={themes} value={theme} onChange={setTheme} /></div>
        </Group>
        <Group title="Bildirimler">
          {notif.map(([k, t, d], i) => (
            <div key={k} className={`min-h-[64px] pl-4 pr-2 flex items-center gap-3 ${i < notif.length - 1 ? 'border-b border-m-border' : ''}`}>
              <div className="flex-1"><div className="m-label text-m-text">{t}</div><div className="m-caption text-m-text-muted">{d}</div></div>
              <Switch label={t} on={n[k]} onChange={() => setN({ ...n, [k]: !n[k] })} />
            </div>
          ))}
        </Group>
        <Group title="Gizlilik">
          <ListRow icon={EyeOff} title="Profil görünürlüğü" subtitle="Yalnızca Fırat öğrencileri" />
          <ListRow icon={Lock} title="Şifreyi değiştir" subtitle="Son değişiklik: 12 Eyl 2026" />
          <ListRow icon={BookOpen} title="KVKK ve veri talebi" subtitle="Verilerini indir" last />
        </Group>
        <Group title="Hesap">
          <button className="w-full min-h-[56px] px-4 flex items-center gap-3 m-label text-m-text border-b border-m-border"><LogOut size={20} className="text-m-text-muted" />Çıkış yap</button>
          <button onClick={() => setDialog(true)} className="w-full min-h-[56px] px-4 flex items-center gap-3 m-label text-m-danger"><Trash2 size={20} />Hesabı sil</button>
        </Group>
        <p className="m-caption text-m-text-muted text-center mt-6">Kampüs v1.0.0 · ayse.yilmaz@firat.edu.tr</p>
      </div>

    </Screen>
  )
}

/* ---------- Misafir ---------- */
export function GuestProfile() {
  return (
    <div className="min-h-full flex flex-col px-4">
      <div className="h-14 flex items-center justify-between">
        <span className="m-heading text-m-text">Profil</span>
        <IconButton icon={Gear} label="Ayarlar" />
      </div>
      <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
        <span className="w-20 h-20 rounded-full bg-m-surface-muted border border-m-border grid place-items-center text-m-text-muted"><UserRound size={36} /></span>
        <h1 className="m-title text-m-text mt-5">Giriş yap veya kayıt ol</h1>
        <p className="m-body text-m-text-muted mt-2">Etkinliklere katılmak, ilan vermek ve yorum yazmak için Fırat e-postanla hesap oluştur.</p>
        <Card className="w-full mt-6 text-left">
          {[[CalendarDays, 'Etkinlikleri takvimine ekle'], [Tag, 'İlan ver ve mesajlaş'], [MapPin, 'Favori mekanlarını kaydet']].map(([I, t], i) => {
            const Icon = I as typeof CalendarDays
            return (
              <div key={t as string} className={`min-h-[52px] px-4 flex items-center gap-3 m-body text-m-text ${i < 2 ? 'border-b border-m-border' : ''}`}>
                <Icon size={20} className="text-m-primary" />{t as string}
              </div>
            )
          })}
        </Card>
      </div>
      <div className="flex flex-col gap-2 pb-4">
        <Button full>Giriş yap</Button>
        <Button full variant="secondary">Kayıt ol</Button>
      </div>
    </div>
  )
}
