import { ReloadOutlined } from '@ant-design/icons';
import { formatDateTimeTr } from '@kampus/shared';
import { Alert, App, Button, Card, Table, Tag, Tooltip, Typography } from 'antd';
import { errorMessage } from '../../core/api-client';
import { type AnnouncementFeed, useAnnouncementFeeds, useSyncAnnouncementFeed } from './api';

const date = (iso: string | null) => (iso ? formatDateTimeTr(iso) : '—');

/**
 * Okunan web siteleri — Sahibi: Üye 1
 * Uygulamadaki "Bölümüm" ve "Üniversite" sekmeleri bu sitelerden okunur. Bölüm sitesi, o bölümden
 * bir öğrenci Duyurular ekranını ilk açtığında listeye eklenir; sonra 30 dakikada bir okunur.
 * Site okunamıyorsa (kapalı, tasarımı değişmiş) nedeni burada görünür.
 */
export function FeedsCard() {
  const { message } = App.useApp();
  const { data, isFetching, error } = useAnnouncementFeeds();
  const sync = useSyncAnnouncementFeed();

  const onSync = async (key: string) => {
    try {
      const feed = await sync.mutateAsync(key);
      if (feed.lastError) message.warning(`Okunamadı: ${feed.lastError}`);
      else message.success(`${feed.key} okundu (${feed.itemCount} duyuru)`);
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  return (
    <Card>
      <Typography.Title level={4} style={{ marginTop: 0 }}>
        Okunan web siteleri
      </Typography.Title>
      <Typography.Paragraph type="secondary">
        Uygulamadaki “Bölümüm” sekmesi öğrencinin bölüm sitesinden, “Üniversite” sekmesi
        www.firat.edu.tr’den okunur. Bölüm sitesi, o bölümden bir öğrenci Duyurular’ı ilk açtığında
        listeye eklenir ve 30 dakikada bir yenilenir. Bölümün sitesi Kullanıcılar → Bölümler’den
        düzenlenir.
      </Typography.Paragraph>
      {error ? (
        <Alert type="error" showIcon title={errorMessage(error)} style={{ marginBottom: 16 }} />
      ) : null}
      <Table<AnnouncementFeed>
        rowKey="key"
        size="small"
        loading={isFetching}
        dataSource={data ?? []}
        pagination={false}
        columns={[
          {
            title: 'Site',
            render: (_: unknown, feed) => (
              <>
                <Typography.Link href={feed.url} target="_blank">
                  {feed.key}
                </Typography.Link>
                <br />
                <Typography.Text type="secondary">
                  {feed.kind === 'UNIVERSITY' ? 'Ana site' : feed.departments.join(', ') || '—'}
                </Typography.Text>
              </>
            ),
          },
          { title: 'Duyuru', dataIndex: 'itemCount', width: 90 },
          {
            title: 'Son başarılı okuma',
            dataIndex: 'lastSuccessAt',
            width: 180,
            render: date,
          },
          {
            title: 'Durum',
            width: 140,
            render: (_: unknown, feed) =>
              feed.lastError ? (
                <Tooltip title={feed.lastError}>
                  <Tag color="red">Okunamadı</Tag>
                </Tooltip>
              ) : feed.lastSuccessAt ? (
                <Tag color="green">Güncel</Tag>
              ) : (
                <Tag>Henüz okunmadı</Tag>
              ),
          },
          {
            title: '',
            width: 120,
            render: (_: unknown, feed) => (
              <Button
                size="small"
                icon={<ReloadOutlined />}
                loading={sync.isPending && sync.variables === feed.key}
                onClick={() => void onSync(feed.key)}
              >
                Şimdi oku
              </Button>
            ),
          },
        ]}
      />
    </Card>
  );
}
