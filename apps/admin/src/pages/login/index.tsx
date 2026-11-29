import type { Schemas } from '@kampus/api-types';
import { type ApiResponse, toLoginEmail } from '@kampus/shared';
import { useMutation } from '@tanstack/react-query';
import { Alert, Button, Card, Form, Input, Typography } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../../core/api-client';
import { canUsePanel, setSession } from '../../core/auth';

type Session = Schemas['SessionDto'];

/**
 * Panel girişi — Sahibi: Üye 2
 * Mobil uygulamayla aynı hesap; yalnızca ADMIN ve MODERATOR rolündekiler girebilir.
 */
export default function LoginPage() {
  const navigate = useNavigate();
  const [denied, setDenied] = useState(false);
  const login = useMutation({
    mutationFn: async (input: Schemas['LoginDto']) =>
      (await api.post<ApiResponse<Session>>('/auth/login', input)).data.data,
  });

  const onFinish = (values: Schemas['LoginDto']) => {
    setDenied(false);
    // Yalnızca kullanıcı adı yazıldıysa sonuna @firat.edu.tr eklenir
    login.mutate(
      { ...values, email: toLoginEmail(values.email) },
      {
        onSuccess: (session) => {
          if (!canUsePanel(session.user.roles)) {
            setDenied(true);
            void api
              .post('/auth/logout', { refreshToken: session.refreshToken })
              .catch(() => undefined);
            return;
          }
          setSession(session);
          navigate('/');
        },
      },
    );
  };

  return (
    <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', padding: 16 }}>
      <Card style={{ width: '100%', maxWidth: 400 }}>
        <Typography.Title level={3} style={{ marginTop: 0 }}>
          Kampüs Cepte Paneli
        </Typography.Title>
        <Typography.Paragraph type="secondary">
          Üniversite e-postan ve uygulamadaki şifrenle giriş yap.
        </Typography.Paragraph>
        {login.isError ? (
          <Alert
            type="error"
            showIcon
            style={{ marginBottom: 16 }}
            title={errorMessage(login.error)}
          />
        ) : null}
        {denied ? (
          <Alert
            type="warning"
            showIcon
            style={{ marginBottom: 16 }}
            title="Bu panele yalnızca yönetici ve moderatörler girebilir."
          />
        ) : null}
        <Form layout="vertical" onFinish={onFinish} requiredMark={false}>
          <Form.Item
            label="E-posta veya kullanıcı adı"
            name="email"
            extra="Yalnızca kullanıcı adını yazarsan sonuna @firat.edu.tr eklenir."
            rules={[
              { required: true, whitespace: true, message: 'E-posta veya kullanıcı adı yaz' },
            ]}
          >
            <Input autoComplete="username" placeholder="ad.soyad@firat.edu.tr" />
          </Form.Item>
          <Form.Item
            label="Şifre"
            name="password"
            rules={[{ required: true, message: 'Şifre gerekli' }]}
          >
            <Input.Password autoComplete="current-password" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={login.isPending}>
            Giriş yap
          </Button>
        </Form>
      </Card>
    </div>
  );
}
