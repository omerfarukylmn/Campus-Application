import { App, Button, Select, Space, Typography } from 'antd';
import { useState } from 'react';
import { errorMessage } from '../../core/api-client';
import { useUserSearch } from '../communities/api';
import { type DormAdmin, useSetDormManagers } from './api';

interface Option {
  value: string;
  label: string;
}

/**
 * Yurt yetkilileri: ad veya e-postayla ara, ekle/çıkar, kaydet. Kaydedince yeni yetkililere
 * "Yurt yetkilisi" rolü verilir ve bildirim gider; son yurdundan çıkarılanın rolü geri alınır.
 */
export function ManagersField({ dorm }: { dorm: DormAdmin }) {
  const { message } = App.useApp();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Option[]>(
    dorm.managers.map((m) => ({ value: m.id, label: `${m.fullName} (${m.email})` })),
  );
  const users = useUserSearch(search);
  const save = useSetDormManagers();
  const key = (ids: string[]) => [...ids].sort().join();
  const changed = key(selected.map((o) => o.value)) !== key(dorm.managers.map((m) => m.id));

  const options: Option[] = [
    ...selected,
    ...(users.data ?? [])
      .filter((u) => !selected.some((o) => o.value === u.id))
      .map((u) => ({ value: u.id, label: `${u.fullName} (${u.email})` })),
  ];

  return (
    <Space orientation="vertical" style={{ width: '100%' }}>
      <Typography.Text type="secondary">
        Yetkili uygulamadan yurdun açıklama, iletişim, imkân, oda tipi, fiyat ve boş yer bilgisini
        günceller; her güncelleme onay kuyruğuna düşer. Önce yetkilinin uygulamada hesap açması
        gerekir. Rol değişikliği en geç 15 dakikada geçerli olur.
      </Typography.Text>
      <Select
        mode="multiple"
        labelInValue
        showSearch
        filterOption={false}
        value={selected}
        options={options}
        placeholder="Ad veya e-postayla ara (en az 2 harf)"
        notFoundContent={search.length >= 2 ? 'Kullanıcı bulunamadı' : null}
        loading={users.isFetching}
        onSearch={setSearch}
        onChange={(value) => setSelected(value as Option[])}
        style={{ width: '100%' }}
        maxCount={10}
      />
      <Button
        disabled={!changed}
        loading={save.isPending}
        onClick={async () => {
          try {
            await save.mutateAsync({ id: dorm.id, userIds: selected.map((o) => o.value) });
            message.success('Yurt yetkilileri kaydedildi');
          } catch (e) {
            message.error(errorMessage(e));
          }
        }}
      >
        Yetkilileri kaydet
      </Button>
    </Space>
  );
}
