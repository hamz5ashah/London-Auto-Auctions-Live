import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CataloguePage } from './components/CataloguePage';
import { VehicleDetailPage } from './components/VehicleDetailPage';
import { SoldArchivePage } from './components/SoldArchivePage';
import { GuidesPage } from './components/GuidesPage';
import { ContactPage, PrivacyPolicyPage, TermsPage } from './components/LegalAndContactPages';
import { NotFoundPage } from './components/NotFoundPage';
import { CookieConsentBar } from './components/CookieConsentBar';

const AdminPortal = lazy(() =>
  import('./components/admin/AdminPortal').then((m) => ({ default: m.AdminPortal }))
);
import {
  DEFAULT_SITE_SETTINGS,
  fetchActiveSponsors,
  fetchAdSlots,
  fetchSiteSettings,
} from './services/cmsFirebase';
import type { CookiePreferences } from './types/cms';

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

function normalizePath(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  return pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
}

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(() =>
    normalizePath(window.location.pathname)
  );
  const [cookiePrefs, setCookiePrefs] = useState<CookiePreferences>(() => loadCookiePrefs());
  const [cookieModalOpen, setCookieModalOpen] = useState(false);

  const navigate = useCallback((nextPath: string) => {
    const normalized = normalizePath(nextPath);
    if (normalized !== normalizePath(window.location.pathname)) {
      window.history.pushState({}, '', normalized);
    }
    setCurrentPath(normalized);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const isAdminRoute = currentPath === '/admin' || currentPath.startsWith('/admin/');

  // Cached public configuration queries (5 min staleTime minimises Firestore reads under load)
  const settingsQuery = useQuery({
    queryKey: ['siteSettings'],
    queryFn: fetchSiteSettings,
    staleTime: 5 * 60 * 1000,
    enabled: !isAdminRoute,
  });

  const adSlotsQuery = useQuery({
    queryKey: ['adSlots'],
    queryFn: fetchAdSlots,
    staleTime: 5 * 60 * 1000,
    enabled: !isAdminRoute,
  });

  const sponsorsQuery = useQuery({
    queryKey: ['sponsors', 'active'],
    queryFn: fetchActiveSponsors,
    staleTime: 5 * 60 * 1000,
    enabled: !isAdminRoute,
  });

  const settings = settingsQuery.data ?? DEFAULT_SITE_SETTINGS;
  const adSlots = adSlotsQuery.data ?? [];
  const sponsors = sponsorsQuery.data ?? [];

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

    if (cookiePrefs.advertising && settings.adsenseClientId.trim()) {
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

  const vehicleDetailMatch = currentPath.match(/^\/vehicles\/([^/]+)$/);
  const vehicleId = vehicleDetailMatch ? decodeURIComponent(vehicleDetailMatch[1]) : null;
  const guideDetailMatch = currentPath.match(/^\/guides\/([^/]+)$/);
  const guideSlug = guideDetailMatch ? decodeURIComponent(guideDetailMatch[1]) : null;
  const isGuidesList = currentPath === '/guides';

  // Unique document title per route (vehicle & individual guide pages refine this further)
  useEffect(() => {
    const brand = settings.companyName.startsWith('[')
      ? 'UK Auction Vehicle Catalogue'
      : settings.companyName;

    if (isAdminRoute) {
      document.title = `Dealer Admin — ${brand}`;
    } else if (currentPath === '/') {
      document.title = `${brand} — UK Auction Vehicle Stock`;
    } else if (currentPath === '/sold') {
      document.title = `Sold Results Archive — ${brand}`;
    } else if (isGuidesList) {
      document.title = `UK Buyer’s Guides — ${brand}`;
    } else if (guideSlug) {
      document.title = `Buyer’s Guide — ${brand}`;
    } else if (vehicleId) {
      document.title = `Vehicle Details — ${brand}`;
    } else if (currentPath === '/privacy') {
      document.title = `Privacy Policy — ${brand}`;
    } else if (currentPath === '/terms') {
      document.title = `Terms & Conditions — ${brand}`;
    } else if (currentPath === '/contact') {
      document.title = `Contact Us — ${brand}`;
    } else {
      document.title = `Page Not Found (404) — ${brand}`;
    }
  }, [currentPath, isAdminRoute, isGuidesList, guideSlug, vehicleId, settings.companyName]);

  if (isAdminRoute) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] text-sm text-[#4B5563]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#0F3D2E]" />
            <span>Loading Dealer Admin...</span>
          </div>
        }
      >
        <AdminPortal currentPath={currentPath} onNavigate={navigate} />
      </Suspense>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8FA] text-[#111827]">
      <Header currentPath={currentPath} settings={settings} onNavigate={navigate} />

      <main className="flex-1">
        {vehicleId ? (
          <VehicleDetailPage
            vehicleId={vehicleId}
            settings={settings}
            onBack={() => navigate('/')}
          />
        ) : currentPath === '/' ? (
          <CataloguePage
            settings={settings}
            adSlots={adSlots}
            sponsors={sponsors}
            cookiePrefs={cookiePrefs}
            onSelectVehicle={(id) => navigate(`/vehicles/${id}`)}
            onNavigate={navigate}
            onOpenCookieSettings={() => setCookieModalOpen(true)}
          />
        ) : currentPath === '/sold' ? (
          <SoldArchivePage onSelectVehicle={(id) => navigate(`/vehicles/${id}`)} />
        ) : isGuidesList || guideSlug ? (
          <GuidesPage
            guideSlug={guideSlug}
            settings={settings}
            adSlots={adSlots}
            sponsors={sponsors}
            cookiePrefs={cookiePrefs}
            onNavigate={navigate}
            onOpenCookieSettings={() => setCookieModalOpen(true)}
          />
        ) : currentPath === '/privacy' ? (
          <PrivacyPolicyPage
            settings={settings}
            onNavigate={navigate}
            onOpenCookiePreferences={() => setCookieModalOpen(true)}
          />
        ) : currentPath === '/terms' ? (
          <TermsPage settings={settings} onNavigate={navigate} />
        ) : currentPath === '/contact' ? (
          <ContactPage settings={settings} onNavigate={navigate} />
        ) : (
          <NotFoundPage onNavigate={navigate} />
        )}
      </main>

      <Footer
        settings={settings}
        onNavigate={navigate}
        onOpenCookiePreferences={() => setCookieModalOpen(true)}
      />

      <CookieConsentBar
        visible={cookiePrefs.decidedAt === null}
        preferencesOpen={cookieModalOpen}
        initialPreferences={cookiePrefs}
        onAcceptAll={() => persistCookiePrefs({ analytics: true, advertising: true })}
        onRejectNonEssential={() => persistCookiePrefs({ analytics: false, advertising: false })}
        onSavePreferences={(prefs) => persistCookiePrefs(prefs)}
        onOpenPreferences={() => setCookieModalOpen(true)}
        onClosePreferences={() => setCookieModalOpen(false)}
      />
    </div>
  );
}
