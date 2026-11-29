import {
  CloudDownloadOutlined,
  CopyOutlined,
  LeftOutlined,
  RightOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import { formatPriceKurus, formatRelativeTr } from '@kampus/shared';
import { Alert, App, Button, Modal, Select, Space, Table, Tag, Typography } from 'antd';
import { useState } from 'react';
import { errorMessage } from '../../core/api-client';
import { type MenuDay, useAdminMenuWeek, useCopyWeek, useSyncUnievi } from './api';
import { DayDrawer } from './day-drawer';
import { ImportModal } from './import-modal';
import { addDays, DISH_CATEGORY_COLORS, formatDay, WEEKDAYS } from './labels';

const STATUS: Record<MenuDay['status'], { label: string; color: string }> = {
  OPEN: { label: 'Açık', color: 'green' },
  CLOSED: { label: 'Kapalı', color: 'default' },
  NOT_PUBLISHED: { label: 'Girilmedi', color: 'gold' },
};

const todayYmd = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date());

function Meal({ day, type }: { day: MenuDay; type: 'LUNCH' | 'DINNER' }) {
  const meal = day.meals.find((m) => m.type === type);
  if (!meal) return <Typography.Text type="secondary">—</Typography.Text>;
  return (
    <Space size={[4, 4]} wrap>
      {meal.items.map((dish) => (
        <Tag key={dish.id} color={DISH_CATEGORY_COLORS[dish.category]} variant="outlined">
          {dish.name}
        </Tag>
      ))}
      <Typography.Text type="secondary">{meal.totalCalories} kcal</Typography.Text>
    </Space>
  );
}

/** Haftalık menü: günler tablo halinde; satıra tıkla → günü düzenle. Hafta kopyalama ve CSV. */
export function WeekTab() {
  const { message } = App.useApp();
  const [date, setDate] = useState(todayYmd);
  const [selected, setSelected] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [copyTarget, setCopyTarget] = useState<number | null>(null);
  const week = useAdminMenuWeek(date);
  const copy = useCopyWeek();
  const unievi = useSyncUnievi();
  const weekStart = week.data?.weekStart ?? date;
  const day = week.data?.days.find((d) => d.date === selected) ?? null;
  const range = `${formatDay(weekStart)} – ${formatDay(addDays(weekStart, 6))}`;

  const onCopy = async () => {
    if (copyTarget === null) return;
    const to = addDays(weekStart, copyTarget * 7);
    try {
      await copy.mutateAsync({ from: weekStart, to });
      message.success(`Menü ${formatDay(to)} haftasına kopyalandı`);
      setCopyTarget(null);
      setDate(to);
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  const onSync = async () => {
    try {
      const result = await unievi.mutateAsync();
      const changed = result.days.filter((d) => d.changed).length;
      if (changed > 0) {
        message.success(
          `Üniversite Evi'nden ${result.days.length} günün menüsü okundu, ${changed} gün güncellendi`,
        );
      } else {
        message.info(`Üniversite Evi menüsü zaten güncel (${result.days.length} gün)`);
      }
      setDate(result.date);
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  return (
    <>
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        title="Haftalık menü saatte bir Üniversite Evi sitesinden (unievi.firat.edu.tr) okunur; her gün öğle ile akşama aynı yazılır. Site okunamazsa menüyü buradan girin."
      />
      <Space wrap style={{ width: '100%', justifyContent: 'space-between', marginBottom: 16 }}>
        <Space wrap>
          <Button
            icon={<LeftOutlined />}
            aria-label="Önceki hafta"
            onClick={() => setDate(addDays(weekStart, -7))}
          />
          <Button onClick={() => setDate(todayYmd())}>Bu hafta</Button>
          <Button
            icon={<RightOutlined />}
            aria-label="Sonraki hafta"
            onClick={() => setDate(addDays(weekStart, 7))}
          />
          <Typography.Text strong>{range}</Typography.Text>
          {week.data ? (
            <Typography.Text type="secondary">
              Öğrenci {formatPriceKurus(week.data.studentPriceKurus)} · Personel{' '}
              {formatPriceKurus(week.data.staffPriceKurus)}
            </Typography.Text>
          ) : null}
        </Space>
        <Space wrap>
          <Button icon={<CloudDownloadOutlined />} loading={unievi.isPending} onClick={onSync}>
            Üniversite Evi'nden çek
          </Button>
          <Button icon={<CopyOutlined />} onClick={() => setCopyTarget(1)}>
            Haftayı kopyala
          </Button>
          <Button type="primary" icon={<UploadOutlined />} onClick={() => setImporting(true)}>
            CSV ile yükle
          </Button>
        </Space>
      </Space>

      {week.error ? (
        <Alert
          type="error"
          showIcon
          title={errorMessage(week.error)}
          style={{ marginBottom: 16 }}
        />
      ) : null}

      <Table<MenuDay>
        rowKey="date"
        loading={week.isFetching}
        dataSource={week.data?.days ?? []}
        pagination={false}
        onRow={(record) => ({
          onClick: () => setSelected(record.date),
          style: { cursor: 'pointer' },
        })}
        columns={[
          {
            title: 'Gün',
            width: 170,
            render: (_: unknown, record) => (
              <Space orientation="vertical" size={0}>
                <Typography.Text strong>{WEEKDAYS[record.weekday - 1]}</Typography.Text>
                <Space size={4}>
                  <Typography.Text type="secondary">{formatDay(record.date)}</Typography.Text>
                  {record.isToday ? <Tag color="blue">Bugün</Tag> : null}
                </Space>
              </Space>
            ),
          },
          {
            title: 'Durum',
            width: 160,
            render: (_: unknown, record) => (
              <Space orientation="vertical" size={0}>
                <Tag color={STATUS[record.status].color}>{STATUS[record.status].label}</Tag>
                {record.status === 'CLOSED' ? (
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    {record.closedReason}
                  </Typography.Text>
                ) : null}
                {/* Üniversite Evi'nden okunan gün; panelden değiştirilirse elle girilmiş sayılır */}
                {record.source === 'UNIEVI' ? (
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    Üniversite Evi
                    {record.syncedAt
                      ? ` · ${formatRelativeTr(record.syncedAt)} kontrol edildi`
                      : ''}
                  </Typography.Text>
                ) : null}
              </Space>
            ),
          },
          { title: 'Öğle', render: (_: unknown, record) => <Meal day={record} type="LUNCH" /> },
          { title: 'Akşam', render: (_: unknown, record) => <Meal day={record} type="DINNER" /> },
        ]}
      />

      <DayDrawer day={day} onClose={() => setSelected(null)} />
      <ImportModal open={importing} onClose={() => setImporting(false)} />
      <Modal
        title="Haftayı kopyala"
        open={copyTarget !== null}
        okText="Kopyala"
        cancelText="Vazgeç"
        confirmLoading={copy.isPending}
        onCancel={() => setCopyTarget(null)}
        onOk={onCopy}
      >
        <Typography.Paragraph>
          {range} haftasının menüsü (kapalı günler dahil) seçtiğin haftaya yazılır. Hedef haftadaki
          eski menü silinir.
        </Typography.Paragraph>
        <Select
          value={copyTarget ?? 1}
          onChange={setCopyTarget}
          style={{ width: '100%' }}
          options={[1, 2, 3, 4].map((n) => ({
            value: n,
            label: `${n === 1 ? 'Sonraki hafta' : `${n} hafta sonra`} (${formatDay(
              addDays(weekStart, n * 7),
            )} – ${formatDay(addDays(weekStart, n * 7 + 6))})`,
          }))}
        />
      </Modal>
    </>
  );
}
