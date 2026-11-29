import { QueryClientProvider } from '@tanstack/react-query';
import { App as AntApp, ConfigProvider } from 'antd';
import trTR from 'antd/locale/tr_TR';
import { type ReactNode, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { queryClient } from './core/api-client';
import { getToken, getUser } from './core/auth';
import { AdminLayout } from './layout/admin-layout';
import { canSee, NAV_ITEMS, type NavItem, visibleNavItems } from './layout/navigation';
import LoginPage from './pages/login';

function RequireAuth({ children }: { children: ReactNode }) {
  return getToken() ? children : <Navigate to="/login" replace />;
}

/** Rolün göremediği sayfaya adresten gelinirse kullanabildiği ilk sayfaya gönderir */
function RequireRole({ item, children }: { item: NavItem; children: ReactNode }) {
  const roles = getUser()?.roles ?? [];
  if (canSee(item, roles)) return children;
  const first = visibleNavItems(roles).find((i) => i.path !== item.path);
  return <Navigate to={first?.path ?? '/login'} replace />;
}

/** Panel girişi ve rotalar — Sahibi: Üye 1. Rotalar layout/navigation.tsx'ten üretilir. */
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConfigProvider locale={trTR} theme={{ token: { colorPrimary: '#00677C', borderRadius: 8 } }}>
      <AntApp>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route
                element={
                  <RequireAuth>
                    <AdminLayout />
                  </RequireAuth>
                }
              >
                {NAV_ITEMS.map((item) => (
                  <Route
                    key={item.path}
                    path={item.path}
                    element={
                      <RequireRole item={item}>
                        <item.page />
                      </RequireRole>
                    }
                  />
                ))}
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </QueryClientProvider>
      </AntApp>
    </ConfigProvider>
  </StrictMode>,
);
