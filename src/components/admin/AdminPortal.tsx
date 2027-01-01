import { Mark } from '../Shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { dashboard } from '../../services/cmsFirebase';
import './admin.css';
import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { BookOpen, Car, ExternalLink, Inbox, LogOut, Megaphone, Settings } from 'lucide-react';
import { auth } from '../../firebase';
import { checkIsAdmin } from '../../services/cmsFirebase';
import { AdminLoginGate } from './AdminLoginGate';
import { AdminInventoryTab } from './AdminInventoryTab';
import { AdminGuidesTab } from './AdminGuidesTab';
import { AdminAdsTab } from './AdminAdsTab';
import { AdminEnquiriesTab } from './AdminEnquiriesTab';
import { AdminSettingsTab } from './AdminSettingsTab';

interface AdminPortalProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({ currentPath, onNavigate }) => {
  const cache = useQueryClient();
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [checkingAdmin, setCheckingAdmin] = useState<boolean>(false);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
      if (!nextUser) {
        cache.removeQueries({ queryKey: ['admin'] });
        setIsAdmin(false);
        return;
      }
      setCheckingAdmin(true);
      try {
        const authorised = await checkIsAdmin(nextUser);
        setIsAdmin(authorised);
      } catch {
        setIsAdmin(false);
      } finally {
        setCheckingAdmin(false);
      }
    });
    return () => unsub();
  }, []);

  if (authLoading || checkingAdmin || !user || !isAdmin) {
    return (
      <AdminLoginGate
        user={user}
        authLoading={authLoading}
        checkingAdmin={checkingAdmin}
        isAdmin={isAdmin}
        onBackToSite={() => onNavigate('/')}
      />
    );
  }

  return <Console currentPath={currentPath} onNavigate={onNavigate} logout={() => signOut(auth)} />;
};
export function Console({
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
