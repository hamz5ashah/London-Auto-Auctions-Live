import { createContext, useContext } from 'react';
import type { SiteSettings, Sponsor, AdSlot, Guide, Vehicle, CookiePreferences } from '../types/cms';
export const demo = import.meta.env.MODE === 'demo';
export async function read<T>(path: string): Promise<T> {
  if (demo) return (await import('../data/preview')).preview(path) as T;
  const r = await fetch('/api/' + path, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw Error('Unavailable');
  return r.json();
}
export type Info = { settings: SiteSettings; sponsors: Sponsor[]; adSlots: AdSlot[]; guides: Guide[] };
type Market = Info & {
  stock: Vehicle[];
  path: string;
  params: URLSearchParams;
  go: (to: string) => void;
  replace: (p: URLSearchParams) => void;
  watch: string[];
  compare: string[];
  toggle: (id: string, list: 'watch' | 'compare') => void;
  openCookies: () => void;
  cookiePrefs: CookiePreferences;
  pending: boolean;
  failed: boolean;
  retry: () => void;
  siteError: boolean;
  sitePending: boolean;
};
export const Store = createContext<Market>(null!);
export const useStore = () => useContext(Store);
export function title(t: string, desc?: string, image = '/masthead.webp') {
  document.title = t;
  for (const [key, value] of Object.entries({
    'og:title': t,
    'og:description': desc || 'Find UK auction vehicles, compare costs and request a viewing.',
    description: desc || 'Find UK auction vehicles, compare costs and request a viewing.',
    'og:image': new URL(image || '/masthead.webp', location.origin).href,
    'og:url': location.origin + location.pathname,
  })) {
    document
      .querySelector('meta[property="' + key + '"],meta[name="' + key + '"]')
      ?.setAttribute('content', value);
  }
  const canonical =
    document.querySelector<HTMLLinkElement>('link[rel=canonical]') ||
    document.head.appendChild(document.createElement('link'));
  canonical.rel = 'canonical';
  canonical.href = location.origin + location.pathname;
}
