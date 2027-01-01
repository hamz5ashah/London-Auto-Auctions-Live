import { lazy, Suspense, useCallback, useEffect, useState, useRef, useLayoutEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { publicSettings } from '../functions/src/market';
import { Header, Footer, Loading } from './components/Shared';
import { Consent } from './components/CookieConsentBar';
import { CataloguePage } from './components/CataloguePage';
import { Store, read, title, type Info } from './services/store';
import type { CookiePreferences, Vehicle } from './types/cms';
const Detail = lazy(() => import('./components/VehicleDetailPage'));
const Other = lazy(() => import('./components/Pages'));
const Admin = lazy(() =>
  import('./components/admin/AdminPortal').then((m) => ({ default: m.AdminPortal })),
);
const COOKIE_PREFS_KEY = 'laa_uk_gdpr_prefs_v2';

function loadCookiePrefs(): CookiePreferences {
  try {
    const raw = window.localStorage.getItem(COOKIE_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CookiePreferences>;
      return {
        essential: true,
        analytics: Boolean(parsed.analytics),
        advertising: Boolean(parsed.advertising),
        decidedAt: typeof parsed.decidedAt === 'string' ? parsed.decidedAt : null,
      };
    }
  } catch {
    // Ignore storage access errors in private browsing
  }
  return {
    essential: true,
    analytics: false,
    advertising: false,
    decidedAt: null,
  };
}

const lists = ['watch', 'compare'] as const;
function load(k: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem('laa:' + k) || '[]');
    return Array.isArray(v) ? v.filter((s) => typeof s === 'string') : [];
  } catch {
    return [];
  }
}
export default function App() {
  const [url, setUrl] = useState(() => new URL(location.href));
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const [menu, setMenu] = useState(false);
  const isAdminRoute = path === '/admin' || path.startsWith('/admin/');
  const [cookiePrefs, setCookiePrefs] = useState(loadCookiePrefs);
  const [cookieModalOpen, setCookieModalOpen] = useState(false);
  const [ids, setIds] = useState(() => ({ watch: load('watch'), compare: load('compare') }));
  const [toast, msg] = useState('');
  const timer = useRef(0);
  function toggle(id: string, k: (typeof lists)[number]) {
    const current = ids[k],
      exists = current.includes(id);
    if (!exists && k === 'compare' && current.length >= 3) {
      msg('Compare up to three vehicles. Remove one to add another.');
    } else {
      const next = exists ? current.filter((x) => x !== id) : [...current, id];
      setIds({ ...ids, [k]: next });
      try {
        localStorage.setItem('laa:' + k, JSON.stringify(next));
      } catch {}
      msg((exists ? 'Removed from ' : 'Added to ') + (k === 'watch' ? 'watchlist' : 'comparison'));
    }
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => msg(''), 2500);
  }
  const site = useQuery({
    queryKey: ['publicSite'],
    queryFn: () => read<Info>('site'),
    enabled: !isAdminRoute,
  });
  const stock = useQuery({
    queryKey: ['stock'],
    queryFn: () => read<Vehicle[]>('stock'),
    enabled: !isAdminRoute,
    staleTime: 30000,
    refetchOnWindowFocus: true,
  });
  const info = site.data ?? { settings: publicSettings(), sponsors: [], adSlots: [], guides: [] };
  const { settings } = info;
  const restore = useRef<number | null>(null);
  const go = useCallback((to: string) => {
    const target = new URL(to, location.origin);
    if (target.origin !== location.origin) return;
    history.replaceState({ ...history.state, y: scrollY }, '');
    history.pushState({ from: location.pathname + location.search }, '', target);
    restore.current = 0;
    setUrl(target);
    setMenu(false);
  }, []);
  const replace = (p: URLSearchParams) => {
    const dest = new URL(location.href);
    dest.search = p.toString();
    history.replaceState(history.state, '', dest);
    setUrl(dest);
  };
  useEffect(() => {
    history.scrollRestoration = 'manual';
    function back() {
      restore.current = history.state?.y || 0;
      setUrl(new URL(location.href));
      setMenu(false);
    }
    function click(e: MouseEvent) {
      const link = (e.target as Element)?.closest?.('a');
      if (
        !link ||
        link.target ||
        link.hasAttribute('download') ||
        link.origin !== location.origin ||
        link.hash ||
        e.defaultPrevented ||
        e.button ||
        e.ctrlKey ||
        e.metaKey ||
        e.shiftKey ||
        e.altKey
      )
        return;
      e.preventDefault();
      go(link.href);
    }
    addEventListener('popstate', back);
    document.addEventListener('click', click);
    return () => {
      removeEventListener('popstate', back);
      document.removeEventListener('click', click);
    };
  }, [go]);
  useLayoutEffect(() => {
    if (restore.current === null) return;
    const y = restore.current;
    restore.current = null;
    window.scrollTo(0, y);
    if (!y) document.querySelector('main')?.focus({ preventScroll: true });
    else if (scrollY < y) {
      const root = document.getElementById('root')!;
      const o = new ResizeObserver(() => {
        scrollTo(0, y);
        if (scrollY >= y) o.disconnect();
      });
      o.observe(root);
      const id = setTimeout(() => o.disconnect(), 1700);
      return () => {
        o.disconnect();
        clearTimeout(id);
      };
    }
  }, [url]);
  useLayoutEffect(() => {
    const labels: Record<string, string> = {
      '/': 'Vehicle auctions',
      '/sold': 'Sold results',
      '/calendar': 'Auction calendar',
      '/watchlist': 'Watchlist',
      '/compare': 'Compare vehicles',
      '/contact': 'Contact',
      '/terms': 'Terms',
      '/privacy': 'Privacy',
      '/guides': 'Buying guide',
    };
    if (!path.startsWith('/vehicles/'))
      title(
        (labels[path] || (isAdminRoute ? 'Dealer admin' : 'Buying guide')) +
          ' | ' +
          settings.companyName,
      );
  }, [path, settings.companyName]);
  // UK GDPR / PECR Consent-Gated Third-Party Script Loading (GA4 & AdSense)
  useEffect(() => {
    if (isAdminRoute) return;

    const gaId = settings.gaMeasurementId.trim();
    if (cookiePrefs.analytics && /^G-[A-Z0-9]+$/i.test(gaId)) {
      const win = window as unknown as Record<string, unknown> & {
        dataLayer?: unknown[];
        gtag?: (...args: unknown[]) => void;
      };
      win[`ga-disable-${gaId}`] = false;
      win.dataLayer = win.dataLayer || [];
      if (typeof win.gtag !== 'function') {
        win.gtag = function gtag() {
          // eslint-disable-next-line prefer-rest-params
          win.dataLayer?.push(arguments);
        };
      }
      const existing = document.querySelector(`script[data-laa-ga="${gaId}"]`);
      if (!existing) {
        win.gtag('js', new Date());
        win.gtag('config', gaId, { anonymize_ip: true });
        const script = document.createElement('script');
        script.async = true;
        script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
        script.dataset.laaGa = gaId;
        document.head.appendChild(script);
      }
    }

    if (!path.startsWith('/vehicles/') && cookiePrefs.advertising && settings.adsenseClientId.trim()) {
      const clientId = settings.adsenseClientId.trim();
      const existing = document.querySelector(`script[data-laa-adsense="${clientId}"]`);
      if (!existing && /^ca-pub-[0-9]+$/i.test(clientId)) {
        const script = document.createElement('script');
        script.async = true;
        script.crossOrigin = 'anonymous';
        script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`;
        script.dataset.laaAdsense = clientId;
        document.head.appendChild(script);
      }
    }
  }, [
    isAdminRoute,
    path,
    cookiePrefs.analytics,
    cookiePrefs.advertising,
    settings.gaMeasurementId,
    settings.adsenseClientId,
  ]);

  const persistCookiePrefs = (next: { analytics: boolean; advertising: boolean }) => {
    const withdrewAnalytics = cookiePrefs.analytics && !next.analytics;
    const withdrewAdvertising = cookiePrefs.advertising && !next.advertising;

    const updated: CookiePreferences = {
      essential: true,
      analytics: next.analytics,
      advertising: next.advertising,
      decidedAt: new Date().toISOString(),
    };
    setCookiePrefs(updated);
    setCookieModalOpen(false);
    try {
      window.localStorage.setItem(COOKIE_PREFS_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }

    if (withdrewAnalytics || withdrewAdvertising) {
      const gaId = settings.gaMeasurementId.trim();
      const win = window as unknown as Record<string, unknown> & {
        gtag?: (...args: unknown[]) => void;
      };
      if (gaId) {
        win[`ga-disable-${gaId}`] = true;
      }
      if (typeof win.gtag === 'function') {
        win.gtag('consent', 'update', {
          analytics_storage: next.analytics ? 'granted' : 'denied',
          ad_storage: next.advertising ? 'granted' : 'denied',
        });
      }
      window.location.reload();
    }
  };

  if (isAdminRoute)
    return (
      <Suspense fallback={<Loading />}>
        <Admin currentPath={path} onNavigate={go} />
      </Suspense>
    );
  const id = path.match(/^\/vehicles\/([a-zA-Z0-9_-]+)$/)?.[1];
  return (
    <Store.Provider
      value={{
        ...info,
        ...ids,
        stock: stock.data || [],
        path,
        params: url.searchParams,
        go,
        replace,
        toggle,
        openCookies: () => setCookieModalOpen(true),
        cookiePrefs,
        pending: stock.isPending,
        failed: stock.isError,
        siteError: site.isError,
        sitePending: site.isPending,
        retry: () => {
          void stock.refetch();
          void site.refetch();
        },
      }}
    >
      <div className="market">
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Header menu={menu} setMenu={setMenu} />
        <main id="main" tabIndex={-1}>
          <Suspense fallback={<Loading />}>
            {id ? (
              <Detail key={id} id={id} />
            ) : ['/', '/sold', '/watchlist'].includes(path) ? (
              <CataloguePage key={path} />
            ) : (
              <Other key={path} />
            )}
          </Suspense>
        </main>
        <Footer />
        {toast && (
          <div role="status" className="notify">
            {toast}
          </div>
        )}
        <Consent
          prefs={cookiePrefs}
          open={cookieModalOpen}
          close={() => setCookieModalOpen(false)}
          show={() => setCookieModalOpen(true)}
          save={(analytics, advertising) => persistCookiePrefs({ analytics, advertising })}
        />
      </div>
    </Store.Provider>
  );
}
