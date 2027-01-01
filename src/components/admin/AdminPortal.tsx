import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  BookOpen,
  Car,
  ExternalLink,
  Inbox,
  LogOut,
  Megaphone,
  Settings,
} from 'lucide-react';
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
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [checkingAdmin, setCheckingAdmin] = useState<boolean>(false);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
      if (!nextUser) {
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

  const tabs = [
    { path: '/admin', label: 'Inventory', icon: Car },
    { path: '/admin/guides', label: 'Buyer Guides', icon: BookOpen },
    { path: '/admin/ads', label: 'Sponsors & Ads', icon: Megaphone },
    { path: '/admin/enquiries', label: 'Enquiries Inbox', icon: Inbox },
    { path: '/admin/settings', label: 'Site Settings', icon: Settings },
  ];

  const activePath =
    tabs.find((t) => t.path !== '/admin' && currentPath.startsWith(t.path))?.path ?? '/admin';

  return (
    <div className="min-h-screen bg-[#F7F8FA]">
      <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-[#0F3D2E] font-display text-xs font-bold text-white">
              LA
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-[#111827]">
                Dealer CMS &amp; Inventory Console
              </p>
              <p className="truncate text-[11px] text-[#6B7280]">Authorised Administrator</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-semibold text-[#111827] hover:border-[#0F3D2E] hover:text-[#0F3D2E]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">View Public Site</span>
            </button>
            <button
              type="button"
              onClick={() => void signOut(auth)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-[#F7F8FA] px-3 py-1.5 text-xs font-semibold text-[#111827] hover:bg-[#E5E7EB]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Admin Section Tabs */}
        <nav
          aria-label="Admin sections"
          className="border-t border-[#E5E7EB] bg-[#F7F8FA]"
        >
          <div className="mx-auto flex max-w-[1320px] items-center gap-1 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activePath === tab.path;
              return (
                <button
                  key={tab.path}
                  type="button"
                  onClick={() => onNavigate(tab.path)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#0F3D2E] text-white'
                      : 'text-[#4B5563] hover:bg-white hover:text-[#111827]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-[1320px] px-4 py-7 sm:px-6 lg:px-8">
        {activePath === '/admin' && <AdminInventoryTab />}
        {activePath === '/admin/guides' && <AdminGuidesTab />}
        {activePath === '/admin/ads' && <AdminAdsTab />}
        {activePath === '/admin/enquiries' && <AdminEnquiriesTab />}
        {activePath === '/admin/settings' && <AdminSettingsTab />}
      </main>
    </div>
  );
};
