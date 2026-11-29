import { MENU_RULES } from '@kampus/shared';
import { Select, Space, Typography } from 'antd';
import { useState } from 'react';
import { type DishCategory, useDishes } from './api';
import { DISH_CATEGORY_LABELS } from './labels';

export interface DishOption {
  value: string;
  label: string;
}

/**
 * Öğünün yemekleri: katalogda adla ara, sırayla seç (en fazla 6). Katalogda olmayan yemek önce
 * "Yemekler" sekmesinden eklenir (veya CSV ile yüklenince kendiliğinden eklenir).
 */
export function DishSelect({
  value,
  onChange,
  placeholder,
}: {
  value?: DishOption[];
  onChange?: (value: DishOption[]) => void;
  placeholder?: string;
}) {
  const [search, setSearch] = useState('');
  const dishes = useDishes({ page: 1, limit: 50, search: search.trim() || undefined });
  const selected = value ?? [];
  const options: (DishOption & { category?: DishCategory })[] = [
    ...selected,
    ...(dishes.data?.data ?? [])
      .filter((dish) => !selected.some((o) => o.value === dish.id))
      .map((dish) => ({ value: dish.id, label: dish.name, category: dish.category })),
  ];
  return (
    <Select
      mode="multiple"
      labelInValue
      showSearch
      filterOption={false}
      value={selected}
      options={options}
      placeholder={placeholder ?? 'Yemek ara ve seç'}
      notFoundContent={dishes.isFetching ? 'Aranıyor…' : 'Katalogda yok'}
      loading={dishes.isFetching}
      onSearch={setSearch}
      onBlur={() => setSearch('')}
      optionRender={(option) => (
        <Space>
          {option.label}
          {option.data.category ? (
            <Typography.Text type="secondary">
              {DISH_CATEGORY_LABELS[option.data.category]}
            </Typography.Text>
          ) : null}
        </Space>
      )}
      onChange={(next) =>
        onChange?.((next as DishOption[]).map((o) => ({ value: o.value, label: o.label })))
      }
      maxCount={MENU_RULES.DISHES_PER_MEAL_MAX}
      style={{ width: '100%' }}
    />
  );
}
