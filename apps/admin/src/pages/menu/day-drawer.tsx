import { MENU_RULES } from '@kampus/shared';
import { Alert, App, Button, Drawer, Form, Input, Switch, Typography } from 'antd';
import { useEffect } from 'react';
import { errorMessage } from '../../core/api-client';
import { type MenuDay, useSaveMenuDay } from './api';
import { type DishOption, DishSelect } from './dish-select';
import { formatDay, WEEKDAYS } from './labels';

interface Values {
  closed: boolean;
  closedReason?: string;
  lunch: DishOption[];
  dinner: DishOption[];
}

const mealOptions = (day: MenuDay, type: 'LUNCH' | 'DINNER'): DishOption[] =>
  day.meals
    .find((meal) => meal.type === type)
    ?.items.map((dish) => ({ value: dish.id, label: dish.name })) ?? [];

/**
 * Bir günün menüsü: öğle ve akşam yemekleri (sırayla) ya da "kapalı" + gerekçe.
 * İkisi de boş kaydedilirse hafta içi "henüz açıklanmadı" görünür; hafta sonu kendiliğinden kapalıdır.
 */
export function DayDrawer({ day, onClose }: { day: MenuDay | null; onClose: () => void }) {
  const { message } = App.useApp();
  const [form] = Form.useForm<Values>();
  const save = useSaveMenuDay();
  const closed = Form.useWatch('closed', form);

  useEffect(() => {
    if (!day) return;
    // Hafta sonunun kendiliğinden kapalı olması bir kayıt değildir
    const explicitClosure = day.status === 'CLOSED' && (day.weekday < 6 || day.meals.length > 0);
    form.setFieldsValue({
      closed: explicitClosure,
      closedReason: explicitClosure ? (day.closedReason ?? '') : '',
      lunch: mealOptions(day, 'LUNCH'),
      dinner: mealOptions(day, 'DINNER'),
    });
  }, [day, form]);

  const onSubmit = async (values: Values) => {
    if (!day) return;
    try {
      await save.mutateAsync({
        date: day.date,
        input: values.closed
          ? { closedReason: values.closedReason?.trim() ?? '', lunch: [], dinner: [] }
          : {
              closedReason: null,
              lunch: values.lunch.map((o) => o.value),
              dinner: values.dinner.map((o) => o.value),
            },
      });
      message.success('Günün menüsü kaydedildi');
      onClose();
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  return (
    <Drawer
      title={day ? `${WEEKDAYS[day.weekday - 1]}, ${formatDay(day.date)}` : ''}
      open={day !== null}
      onClose={onClose}
      size="large"
      extra={
        <Button type="primary" loading={save.isPending} onClick={() => form.submit()}>
          Kaydet
        </Button>
      }
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={onSubmit}
        initialValues={{ closed: false, lunch: [], dinner: [] }}
      >
        <Form.Item
          label="Yemekhane kapalı"
          name="closed"
          valuePropName="checked"
          extra="Resmî tatil, bakım vb. Öğünler silinir ve öğrencilere gerekçe gösterilir."
        >
          <Switch />
        </Form.Item>
        {closed ? (
          <Form.Item
            label="Gerekçe"
            name="closedReason"
            rules={[{ required: true, min: 2, max: MENU_RULES.CLOSED_REASON_MAX }]}
          >
            <Input
              placeholder="Örn. Cumhuriyet Bayramı"
              maxLength={MENU_RULES.CLOSED_REASON_MAX}
              showCount
            />
          </Form.Item>
        ) : (
          <>
            <Form.Item
              label="Öğle yemeği"
              name="lunch"
              extra="Seçim sırası menüdeki sıradır (çorba, ana yemek, yardımcı, tatlı…)."
            >
              <DishSelect />
            </Form.Item>
            <Form.Item label="Akşam yemeği" name="dinner">
              <DishSelect />
            </Form.Item>
            <Alert
              type="info"
              showIcon
              title="Öğün boş bırakılırsa o öğün çıkmaz."
              description={
                <Typography.Text type="secondary">
                  Öğle menüsü her gün {MENU_RULES.NOTIFY_AT}'da bildirim olarak gönderilir.
                </Typography.Text>
              }
            />
          </>
        )}
      </Form>
    </Drawer>
  );
}
