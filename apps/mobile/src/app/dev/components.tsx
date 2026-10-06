/**
 * Bileşen vitrini — Sahibi: Üye 1 · YALNIZCA GELİŞTİRME
 * Tasarım sistemindeki bütün bileşenleri ve hareketlerini telefonda görmek için. Yayın sürümünde açılmaz.
 * Bu ekran ürün ekranı olmadığı için metinler i18n'e taşınmadı; ürün ekranlarında bu kalıbı kullanmayın.
 */
import { Redirect, Stack } from 'expo-router';
import {
  Bell,
  CalendarDays,
  Map as MapIcon,
  Megaphone,
  Plus,
  Search,
  Trash2,
  UserRound,
} from 'lucide-react-native';
import { type ReactNode, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import {
  ActionButton,
  AppText,
  Appear,
  Avatar,
  Badge,
  Banner,
  Button,
  Card,
  Checkbox,
  Chip,
  CountText,
  CountUp,
  Dialog,
  EmptyState,
  ErrorState,
  Fab,
  FadeSwap,
  FilterChips,
  IconButton,
  ImageCard,
  LikeButton,
  ListGroup,
  ListRow,
  RadioMark,
  Rating,
  SearchBar,
  Segmented,
  Select,
  Sheet,
  Skeleton,
  StatusBadge,
  Switch,
  Tabs,
  TextField,
  TopBar,
  useSnackbar,
} from '@/components/ui';
import { type ColorTokens, useTheme } from '@/theme';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const SWATCHES: (keyof ColorTokens)[] = [
  'background',
  'surface',
  'surfaceMuted',
  'surfaceHigh',
  'border',
  'outline',
  'text',
  'textMuted',
  'primary',
  'primaryContainer',
  'secondaryContainer',
  'tertiaryContainer',
  'success',
  'successContainer',
  'warning',
  'warningContainer',
  'danger',
  'dangerContainer',
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.md }}>
      <AppText variant="heading">{title}</AppText>
      {children}
    </View>
  );
}

function Row({ children }: { children: ReactNode }) {
  const { spacing } = useTheme();
  return <View style={[styles.row, { gap: spacing.sm }]}>{children}</View>;
}

export default function ComponentShowcase() {
  const { colors, spacing } = useTheme();
  const snackbar = useSnackbar();
  const [count, setCount] = useState(3);
  const [liked, setLiked] = useState(false);
  const [chip, setChip] = useState(0);
  const [tab, setTab] = useState<'goods' | 'roommate' | 'lost'>('goods');
  const [seg, setSeg] = useState<'all' | 'kyk' | 'private'>('all');
  const [dept, setDept] = useState<string | undefined>('ceng');
  const [year, setYear] = useState<string | undefined>();
  const [on, setOn] = useState(true);
  const [checked, setChecked] = useState(false);
  const [radio, setRadio] = useState(1);
  const [email, setEmail] = useState('ayse.yilmaz@');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [tries, setTries] = useState(0);
  const [query, setQuery] = useState('');
  const [sheet, setSheet] = useState(false);
  const [dialog, setDialog] = useState(false);
  const [extended, setExtended] = useState(true);
  const [replay, setReplay] = useState(0);
  const [loading, setLoading] = useState(false);

  if (!__DEV__) return <Redirect href="/" />;

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <TopBar
        title="Bileşen vitrini"
        right={
          <IconButton
            icon={Bell}
            label="Bildirimler"
            count={count}
            onPress={() => setCount((c) => (c >= 9 ? 1 : c + 1))}
          />
        }
      />
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, gap: spacing.xxl, paddingBottom: 120 }}
      >
        <Section title="Renkler">
          <View style={[styles.wrap, { gap: spacing.sm }]}>
            {SWATCHES.map((k) => (
              <View key={k} style={styles.swatchCell}>
                <View
                  style={[
                    styles.swatch,
                    { backgroundColor: colors[k], borderColor: colors.border },
                  ]}
                />
                <AppText variant="tab" muted numberOfLines={1}>
                  {k}
                </AppText>
              </View>
            ))}
          </View>
        </Section>

        <Section title="Yazı stilleri">
          <AppText variant="display">Merhaba, Ayşe</AppText>
          <AppText variant="title">Etkinlikler</AppText>
          <AppText variant="heading">Yaklaşan etkinlikler</AppText>
          <AppText>Final sınav programı Öğrenci İşleri sayfasında yayımlandı.</AppText>
          <AppText variant="label">Tekrar dene</AppText>
          <AppText variant="caption" muted>
            22 Kas 2026, 14:00 · Kongre Merkezi
          </AppText>
          <AppText variant="small">Rozet yazısı</AppText>
          <AppText variant="tab">Alt menü</AppText>
        </Section>

        <Section title="Butonlar (basılı tutun)">
          <Row>
            <Button label="Katıl" onPress={() => undefined} />
            <Button
              label="Takvime ekle"
              variant="tonal"
              icon={CalendarDays}
              onPress={() => undefined}
            />
          </Row>
          <Row>
            <Button label="Vazgeç" variant="outline" onPress={() => undefined} />
            <Button label="Tümü" variant="text" onPress={() => undefined} />
            <Button label="İlanı sil" variant="danger" icon={Trash2} onPress={() => undefined} />
          </Row>
          <Row>
            <Button label="Pasif" disabled onPress={() => undefined} />
            <Button
              label="Yükleniyor"
              loading={loading}
              onPress={() => {
                setLoading(true);
                setTimeout(() => setLoading(false), 1500);
              }}
            />
          </Row>
          <ActionButton
            label="Katıl"
            successLabel="Katılıyorsun"
            persist
            onAction={() => wait(900)}
            fullWidth
          />
        </Section>

        <Section title="Simge butonları">
          <Row>
            <IconButton icon={Search} label="Ara" />
            <IconButton
              icon={Bell}
              label="Bildirimler"
              count={count}
              onPress={() => setCount((c) => (c >= 9 ? 1 : c + 1))}
            />
            <IconButton icon={UserRound} label="Profil" dot />
            <LikeButton liked={liked} onToggle={setLiked} label="Kaydet" />
            <LikeButton liked={liked} onToggle={setLiked} label="Kaydet" tone="surface" />
          </Row>
          <Row>
            <Fab
              icon={Plus}
              label="İlan ver"
              extended={extended}
              onPress={() => setExtended((e) => !e)}
            />
          </Row>
        </Section>

        <Section title="Metin kutusu ve arama">
          <TextField label="Ad soyad" placeholder="Ayşe Yılmaz" />
          <TextField
            label="Üniversite e-postası"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            error={emailError}
            shakeKey={tries}
            helper="@firat.edu.tr ile biten adresin"
          />
          <Button
            label="Doğrula (hata sallanır)"
            variant="tonal"
            onPress={() => {
              setTries((n) => n + 1);
              setEmailError(
                email.endsWith('@firat.edu.tr')
                  ? undefined
                  : 'Geçerli bir @firat.edu.tr adresi gir.',
              );
            }}
          />
          <SearchBar
            placeholder="Etkinlik, mekan, ilan ara"
            onPress={() => snackbar.show('Arama ekranı açılacak')}
          />
          <SearchBar placeholder="Kampüste ara" value={query} onChangeText={setQuery} />
        </Section>

        <Section title="Seçiciler">
          <View style={{ marginHorizontal: -spacing.lg }}>
            <FilterChips
              items={['Tümü', 'Konser', 'Söyleşi', 'Spor', 'Gezi']}
              value={chip}
              onChange={setChip}
            />
          </View>
          <Row>
            <Chip
              label="Tek chip"
              selected={checked}
              onPress={() => setChecked((c) => !c)}
              icon={MapIcon}
            />
          </Row>
          <View style={{ marginHorizontal: -spacing.lg }}>
            <Tabs
              items={[
                ['goods', 'Eşya'],
                ['roommate', 'Ev arkadaşı'],
                ['lost', 'Kayıp eşya'],
              ]}
              value={tab}
              onChange={setTab}
            />
          </View>
          <FadeSwap value={tab}>
            {(v) => (
              <AppText muted>
                {v === 'goods'
                  ? 'Eşya ilanları burada (FadeSwap: sekme değişince solup belirir)'
                  : v === 'roommate'
                    ? 'Ev arkadaşı ilanları burada'
                    : 'Kayıp eşya ilanları burada'}
              </AppText>
            )}
          </FadeSwap>
          <Segmented
            items={[
              ['all', 'Tümü'],
              ['kyk', 'Devlet (KYK)'],
              ['private', 'Özel'],
            ]}
            value={seg}
            onChange={setSeg}
          />
          <View style={[styles.fields, { gap: spacing.md }]}>
            <View style={styles.flex}>
              <Select
                label="Bölüm"
                value={dept}
                onChange={setDept}
                options={[
                  ['ceng', 'Bilgisayar Müh.'],
                  ['eee', 'Elektrik-Elektronik Müh.'],
                  ['med', 'Tıp'],
                ]}
              />
            </View>
            <View style={styles.narrow}>
              <Select
                label="Sınıf"
                value={year}
                onChange={setYear}
                error={year ? undefined : 'Sınıf seç'}
                options={[
                  ['1', '1. sınıf'],
                  ['2', '2. sınıf'],
                  ['3', '3. sınıf'],
                  ['4', '4. sınıf'],
                ]}
              />
            </View>
          </View>
          <Row>
            <Switch value={on} onValueChange={setOn} label="Etkinlik hatırlatmaları" />
            <AppText>Etkinlik hatırlatmaları</AppText>
          </Row>
          <Checkbox checked={checked} onChange={setChecked}>
            KVKK aydınlatma metnini okudum, kabul ediyorum.
          </Checkbox>
          <ListGroup>
            {['Hakaret', 'Spam', 'Yanlış bilgi'].map((r, i) => (
              <ListRow
                key={r}
                title={r}
                onPress={() => setRadio(i)}
                trailing={<RadioMark selected={radio === i} />}
              />
            ))}
          </ListGroup>
        </Section>

        <Section title="Gösterim">
          <Row>
            <Badge label="Konser" />
            <Badge label="%20 indirim" tone="tertiary" />
            <Badge label="Açık" tone="success" />
            <Badge label="Son 3 gün" tone="warning" />
            <Badge label="Kayıp" tone="danger" />
          </Row>
          <Row>
            <StatusBadge status="DRAFT" />
            <StatusBadge status="PENDING" />
            <StatusBadge status="APPROVED" />
            <StatusBadge status="REJECTED" />
          </Row>
          <Row>
            <Avatar name="Ayşe Yılmaz" />
            <Avatar name="Mert Kaya" size={56} />
            <Rating value={4.4} />
          </Row>
          <Row>
            <CountUp key={`n${replay}`} value={186} suffix=" katılımcı" variant="label" />
            <CountUp key={`r${replay}`} value={4.4} decimals={1} variant="display" />
            <CountText key={`t${replay}`} variant="label">
              %20 indirim
            </CountText>
          </Row>
          <Card onPress={() => snackbar.show('Kart basıldı')}>
            <AppText variant="label">Kahve Durağı</AppText>
            <AppText muted>Öğrenci kimliğiyle tüm sıcak içeceklerde %20 indirim.</AppText>
          </Card>
          <ListGroup>
            <ListRow
              icon={Megaphone}
              title="Final sınav programı yayımlandı"
              subtitle="Öğrenci İşleri · 2 saat önce"
              onPress={() => undefined}
            />
            <ListRow
              icon={CalendarDays}
              tone="warning"
              title="Kayıt yenileme son gün 27 Kasım"
              subtitle="Rektörlük · Dün"
              onPress={() => undefined}
            />
          </ListGroup>
          <ImageCard
            uri="https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=560&h=440&fit=crop"
            badge={{ label: 'Konser' }}
            overline="Müzik Topluluğu"
            title="Bahar Şenliği Konseri"
            lines={['22 Kas 2026, 19:00 · Kongre ve Kültür Merkezi']}
            topRight={
              <LikeButton liked={liked} onToggle={setLiked} label="Kaydet" tone="surface" />
            }
            onPress={() => undefined}
          />
        </Section>

        <Section title="Giriş hareketi (liste)">
          <Button label="Tekrar oynat" variant="tonal" onPress={() => setReplay((r) => r + 1)} />
          <View key={replay} style={{ gap: spacing.sm }}>
            {[0, 1, 2, 3].map((i) => (
              <Appear key={i} index={i}>
                <Card>
                  <AppText variant="label">{`${i + 1}. öğe`}</AppText>
                </Card>
              </Appear>
            ))}
          </View>
        </Section>

        <Section title="Durumlar">
          <Skeleton height={20} width="60%" />
          <Skeleton height={120} radius={20} />
          <Card>
            <EmptyState
              title="Henüz yorum yok"
              description="Deneyimini paylaşarak diğer öğrencilere yardımcı ol."
              actionLabel="İlk yorumu yaz"
              onAction={() => setSheet(true)}
            />
          </Card>
          <Card>
            <ErrorState onRetry={() => snackbar.show('Yeniden deneniyor…')} />
          </Card>
        </Section>

        <Section title="Pencereler">
          <Banner message="E-posta veya şifre hatalı. 2 deneme hakkın kaldı." />
          <Banner tone="warning" message="Etkinlik onay bekliyor." />
          <Row>
            <Button label="Alt sayfa aç" onPress={() => setSheet(true)} />
            <Button label="Onay penceresi" variant="outline" onPress={() => setDialog(true)} />
            <Button
              label="Kısa bildirim"
              variant="tonal"
              onPress={() =>
                snackbar.show({ message: 'Etkinlik takvimine eklendi.', actionLabel: 'Geri al' })
              }
            />
          </Row>
        </Section>
      </ScrollView>

      <Dialog
        visible={dialog}
        onClose={() => setDialog(false)}
        icon={Trash2}
        tone="danger"
        title="İlan kaldırılsın mı?"
        description="İlan yayından kalkar ve mesajlar silinir. Bu işlem geri alınamaz."
        actions={
          <>
            <Button fullWidth variant="tonal" label="Vazgeç" onPress={() => setDialog(false)} />
            <Button
              fullWidth
              variant="danger"
              label="Kaldır"
              onPress={() => {
                setDialog(false);
                snackbar.show('İlan kaldırıldı.');
              }}
            />
          </>
        }
      />

      <Sheet
        visible={sheet}
        onClose={() => setSheet(false)}
        title="Şikayet et"
        footer={
          <Row>
            <View style={styles.flex}>
              <Button label="Vazgeç" variant="outline" fullWidth onPress={() => setSheet(false)} />
            </View>
            <View style={styles.flex}>
              <Button
                label="Gönder"
                variant="danger"
                fullWidth
                onPress={() => {
                  setSheet(false);
                  snackbar.show('Bildirimin alındı.');
                }}
              />
            </View>
          </Row>
        }
      >
        <AppText muted>
          Bu yorumu neden bildiriyorsun? Bildirimin moderatörlere anonim iletilir.
        </AppText>
        <View style={{ marginTop: spacing.md }}>
          <ListGroup>
            {['Hakaret', 'Spam', 'Yanlış bilgi', 'Diğer'].map((r, i) => (
              <ListRow
                key={r}
                title={r}
                onPress={() => setRadio(i)}
                trailing={<RadioMark selected={radio === i} />}
              />
            ))}
          </ListGroup>
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  fields: { flexDirection: 'row', alignItems: 'flex-start' },
  narrow: { width: 120 },
  swatchCell: { width: 76, gap: 4 },
  swatch: { height: 44, borderRadius: 12, borderWidth: 1 },
});
