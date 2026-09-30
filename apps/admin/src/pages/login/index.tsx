import { Alert, Button, Card, Form, Input, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';
import { setToken } from '../../core/auth';

/**
 * Panel girişi — Sahibi: Üye 2
 * GEÇİCİ: auth modülü hazır olana kadar `pnpm --filter api dev-token ADMIN` çıktısı yapıştırılır.
 * Üye 2 bu ekranı e-posta + şifre formuyla değiştirecek.
 */
export default function LoginPage() {
  const navigate = useNavigate();

  const onFinish = ({ token }: { token: string }) => {
    setToken(token.trim());
    navigate('/');
  };

  return (
    <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', padding: 16 }}>
      <Card style={{ width: '100%', maxWidth: 420 }}>
        <Typography.Title level={3}>Kampüs Paneli</Typography.Title>
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          title="Geliştirme girişi"
          description="Terminalde `pnpm --filter api dev-token ADMIN` çalıştırıp çıkan token'ı yapıştırın."
        />
        <Form layout="vertical" onFinish={onFinish}>
          <Form.Item
            label="Token"
            name="token"
            rules={[{ required: true, message: 'Token gerekli' }]}
          >
            <Input.TextArea rows={4} />
          </Form.Item>
          <Button type="primary" htmlType="submit" block>
            Giriş yap
          </Button>
        </Form>
      </Card>
    </div>
  );
}
