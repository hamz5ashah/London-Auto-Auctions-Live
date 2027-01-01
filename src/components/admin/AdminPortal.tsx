import { lazy, Suspense, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { doc, onSnapshot, type Unsubscribe } from 'firebase/firestore';
import { auth, db } from '../../firebase';
import { AdminLoginGate } from './AdminLoginGate';

const DealerWorkspace = lazy(() => import('./DealerWorkspace'));

interface AdminPortalProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export function AdminPortal({ currentPath, onNavigate }: AdminPortalProps) {
  const cache = useQueryClient();
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [access, setAccess] = useState<'checking' | 'denied' | 'granted'>('checking');

  useEffect(() => {
    let stopRole: Unsubscribe | undefined;
    let generation = 0;
    const stopAuth = onAuthStateChanged(auth, (next) => {
      const id = ++generation;
      stopRole?.();
      cache.clear();
      setUser(next);
      setAccess(next ? 'checking' : 'denied');
      if (!next) return;
      function update(approved: boolean) {
        if (id !== generation) return;
        if (!approved) cache.clear();
        setAccess(approved ? 'granted' : 'denied');
      }
      // Require a server-confirmed registry record and revoke the UI on a role change.
      stopRole = onSnapshot(
        doc(db, 'admin_users', next.uid),
        { includeMetadataChanges: true },
        (snapshot) => {
          if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) {
            if (id === generation) {
              cache.clear();
              setAccess('checking');
            }
            return;
          }
          const record = snapshot.data();
          update(record?.active === true && (record.role === 'admin' || record.role === 'owner'));
        },
        () => update(false),
      );
    });
    return () => {
      generation++;
      stopRole?.();
      stopAuth();
    };
  }, [cache]);

  useEffect(() => {
    document.title =
      (access === 'granted' ? 'Dealer workspace' : 'Dealer sign in') + ' | London Auto Auctions';
  }, [access]);

  if (!user || access !== 'granted')
    return (
      <AdminLoginGate
        user={user ?? null}
        checking={user === undefined || access === 'checking'}
        onBackToSite={() => onNavigate('/')}
      />
    );
  return (
    <Suspense fallback={<p role="status">Loading inventory…</p>}>
      <DealerWorkspace
        key={user.uid}
        currentPath={currentPath}
        onNavigate={onNavigate}
        logout={() => void signOut(auth)}
      />
    </Suspense>
  );
}
