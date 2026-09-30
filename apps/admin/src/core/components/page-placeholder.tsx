import { Card, Empty, Typography } from 'antd';

interface PagePlaceholderProps {
  title: string;
  owner: string;
  description: string;
}

/** Henüz geliştirilmemiş panel sayfaları için yer tutucu. Sahibi: Üye 1 */
export function PagePlaceholder({ title, owner, description }: PagePlaceholderProps) {
  return (
    <Card>
      <Typography.Title level={3}>{title}</Typography.Title>
      <Empty description={`${description}. Bu sayfayı ${owner} geliştirecek.`} />
    </Card>
  );
}
