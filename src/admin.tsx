import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AdminPortal } from './components/admin/AdminPortal';
import './index.css';
import './components/admin/admin.css';

const client = new QueryClient({ defaultOptions: { queries: { retry: 1 } } });
const currentPage = () => location.pathname.replace(/\/+$/, '') || '/admin';

function DealerApp() {
  const [page, setPage] = useState(currentPage);
  useEffect(() => {
    const back = () => setPage(currentPage());
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);
  function navigate(to: string) {
    if (to === '/') {
      location.assign('/');
      return;
    }
    if (page !== to) {
      history.pushState(null, '', to);
      setPage(to);
      window.scrollTo(0, 0);
    }
  }
  return <AdminPortal currentPath={page} onNavigate={navigate} />;
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <QueryClientProvider client={client}>
      <DealerApp />
    </QueryClientProvider>
  </ErrorBoundary>,
);
