import { Mark } from '../Shared';
import { useQuery } from '@tanstack/react-query';
import { dashboard } from '../../services/cmsFirebase';
import { BookOpen, Car, ExternalLink, Inbox, LogOut, Megaphone, Settings } from 'lucide-react';
import { AdminInventoryTab } from './AdminInventoryTab';
import { AdminGuidesTab } from './AdminGuidesTab';
import { AdminAdsTab } from './AdminAdsTab';
import { AdminEnquiriesTab } from './AdminEnquiriesTab';
import { AdminSettingsTab } from './AdminSettingsTab';

export default function DealerWorkspace({
  currentPath,
  onNavigate,
  logout,
}: {
  currentPath: string;
  onNavigate: (to: string) => void;
  logout: () => void;
}) {
  const { data: counts, isError } = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: dashboard,
    refetchInterval: 60000,
  });
  const tabs = [
    { path: '/admin', label: 'Inventory', icon: Car },
    { path: '/admin/enquiries', label: 'Enquiries', icon: Inbox },
    { path: '/admin/guides', label: 'Buying guides', icon: BookOpen },
    { path: '/admin/ads', label: 'Advertising', icon: Megaphone },
    { path: '/admin/settings', label: 'Site settings', icon: Settings },
  ];
  const active = tabs.find((t) => t.path === currentPath) || tabs[0];
  const activePath = active.path;
  return (
    <div className="office">
      <aside className="rail">
        <Mark />
        <p>DEALER WORKSPACE</p>
        <nav>
          {tabs.map((t) => (
            <button
              key={t.path}
              aria-current={t === active ? 'page' : undefined}
              onClick={() => onNavigate(t.path)}
            >
              <t.icon size={18} />
              {t.label}
            </button>
          ))}
        </nav>
        <div className="railbase">
          <button onClick={() => onNavigate('/')}>
            <ExternalLink size={17} />
            Public catalogue
          </button>
          <button onClick={logout}>
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>
      <main className="desk">
        <div className="flexrow desktitle">
          <h1>{activePath === '/admin' ? 'Vehicle inventory' : active.label}</h1>
          <span>
            {new Date().toLocaleDateString('en-GB', { dateStyle: 'full', timeZone: 'Europe/London' })}
          </span>
        </div>
        {activePath === '/admin' && (
          <section className="metrics">
            {['Total stock', 'Available', 'Upcoming', 'New enquiries'].map((t, i) => (
              <div key={t}>
                <span>{t}</span>
                <strong>{counts?.[i] ?? '–'}</strong>
              </div>
            ))}
            {isError && <p role="alert">Counts unavailable</p>}
          </section>
        )}
        {activePath === '/admin' && <AdminInventoryTab />}
        {activePath === '/admin/guides' && <AdminGuidesTab />}
        {activePath === '/admin/ads' && <AdminAdsTab />}
        {activePath === '/admin/enquiries' && <AdminEnquiriesTab />}
        {activePath === '/admin/settings' && <AdminSettingsTab />}
      </main>
    </div>
  );
}
