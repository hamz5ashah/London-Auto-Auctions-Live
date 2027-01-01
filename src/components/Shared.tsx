import { useEffect, useRef, type ReactNode } from 'react';
import { X, Heart, Check, ArrowRight, ArrowLeftRight, Menu, Mail } from 'lucide-react';
import { useStore, demo } from '../services/store';
import { AdSlotBanner } from './AdSlotBanner';
export function Mark({ name = 'London Auto Auctions', icon }: { name?: string; icon?: string }) {
  return (
    <a className="wordmark" href="/">
      {icon ? (
        <img src={icon} alt="" />
      ) : (
        <svg viewBox="0 0 60 40" width="53" fill="currentColor" aria-hidden="true">
          <path d="M8 3h8L8 29h9L31 3h7l2 13-6 11-1.7-13L20 36H0zM29 36 47 3h7l6 33h-8l-3-22-12 22z" />
          <path fill="#d49b32" d="m40 36 4-7h5l1 7z" />
        </svg>
      )}
      <span>
        {name === 'London Auto Auctions' ? (
          <>
            London <span>Auto Auctions</span>
          </>
        ) : (
          name
        )}
      </span>
    </a>
  );
}
export function Modal({
  children,
  label,
  close,
  kind = '',
}: {
  children: ReactNode;
  label: string;
  close: () => void;
  kind?: string;
}) {
  const r = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = r.current!,
      old = document.body.style.overflow;
    el.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      el.close();
      document.body.style.overflow = old;
    };
  }, []);
  return (
    <dialog
      className={'sheet ' + kind}
      ref={r}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === r.current) close();
      }}
    >
      <div className="layer">
        <div className="flexrow cap">
          <h2>{label}</h2>
          <button className="ico" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function Header({ menu, setMenu }: { menu: boolean; setMenu: (b: boolean) => void }) {
  const { path, watch, compare, settings } = useStore();
  const nav = [
    ['/', 'Vehicles'],
    ['/calendar', 'Auction calendar'],
    ['/sold', 'Sold results'],
    ['/guides', 'Buying guide'],
    ['/contact', 'Contact'],
  ];
  const links = nav.map(([to, t]) => (
    <a
      key={to}
      href={to}
      aria-current={
        path === to ||
        (to === '/' && path.startsWith('/vehicles/')) ||
        (to === '/guides' && path.startsWith('/guides/'))
          ? 'page'
          : undefined
      }
      onClick={() => setMenu(false)}
    >
      {t}
    </a>
  ));
  return (
    <header className="mast">
      <div className="wrap headinner">
        <Mark name={settings.companyName} icon={settings.brandIcon} />
        <nav aria-label="Main">{links}</nav>
        <div className="utils">
          <a className="mob" href="/contact" aria-label="Contact">
            <Mail /> <span>Contact</span>
          </a>
          <a href="/compare" aria-label={'Compare ' + compare.length} title="Compare vehicles">
            <ArrowLeftRight />
            <span>Compare </span>
            {!!compare.length && <b>{compare.length}</b>}
          </a>
          <a href="/watchlist" aria-label={'Watchlist ' + watch.length} title="Watchlist">
            <Heart />
            <span>Watchlist </span>
            {!!watch.length && <b>{watch.length}</b>}
          </a>
          <button aria-label="Menu" className="mob" onClick={() => setMenu(true)}>
            <Menu />
          </button>
        </div>
      </div>
      {menu && (
        <Modal label="Menu" close={() => setMenu(false)} kind="navmenu">
          <nav>{links}</nav>
        </Modal>
      )}
    </header>
  );
}
export function Footer() {
  const { settings: s, openCookies } = useStore();
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="footgrid">
          <div>
            <Mark name={s.companyName} icon={s.brandIcon} />
            <p>{s.tagline}</p>
            {demo && <p>Sample catalogue · No vehicles for sale</p>}
          </div>
          <div>
            <strong>Auctions</strong>
            <a href="/">Vehicles</a>
            <a href="/calendar">Auction calendar</a>
            <a href="/sold">Sold results</a>
          </div>
          <div>
            <strong>Buying</strong>
            <a href="/guides">How to buy</a>
            <a href="/compare">Compare</a>
            <a href="/watchlist">Watchlist</a>
          </div>
          <div>
            <strong>Get in touch</strong>
            <a href="/contact">Contact the team</a>
            {s.phone && <a href={'tel:' + s.phone.replace(/\s/g, '')}>{s.phone}</a>}
            {s.email && <a href={'mailto:' + s.email}>{s.email}</a>}
            <p>{s.openingHours}</p>
          </div>
        </div>
        <div className="footbase">
          <span>
            © {new Date().getFullYear()} {s.companyName}
            {s.companyNumber && ' · No. ' + s.companyNumber}
            {s.registeredOffice && ' · ' + s.registeredOffice}
          </span>
          <a href="/terms">Terms</a>
          <a href="/privacy">Privacy</a>
          <button onClick={openCookies}>Cookie preferences</button>
          <a href="/admin">Dealer admin</a>
        </div>
      </div>
    </footer>
  );
}
export function Save({ id, full = false }: { id: string; full?: boolean }) {
  const { watch, toggle } = useStore(),
    on = watch.includes(id);
  return (
    <button
      className={'save ' + (full ? 'btn light' : 'ico') + (on ? ' liked' : '')}
      aria-label={
        on ? (full ? 'Saved · Remove from watchlist' : 'Remove from watchlist') : 'Save to watchlist'
      }
      aria-pressed={on}
      onClick={() => toggle(id, 'watch')}
    >
      <Heart fill={on ? 'currentColor' : 'none'} />
      {full && (on ? 'Saved' : 'Save')}
    </button>
  );
}
export function Compare({ id }: { id: string }) {
  const { compare, toggle } = useStore(),
    on = compare.includes(id);
  return (
    <button className="comparecheck" aria-pressed={on} onClick={() => toggle(id, 'compare')}>
      <span>{on && <Check size={13} />}</span>Compare
    </button>
  );
}
export function State({
  heading,
  body,
  action,
  click,
  href = '/',
}: {
  heading: string;
  body?: string;
  action?: string;
  click?: () => void;
  href?: string;
}) {
  return (
    <section className="blank">
      <h2>{heading}</h2>
      {body && <p>{body}</p>}
      {action &&
        (click ? (
          <button className="btn" onClick={click}>
            {action}
          </button>
        ) : (
          <a href={href} className="btn">
            {action}
            <ArrowRight />
          </a>
        ))}
    </section>
  );
}
export function Loading() {
  return (
    <div role="status" className="blank">
      <span className="spinner" /> Loading…
    </div>
  );
}
export function Banner({ guides = false }) {
  const { adSlots, sponsors, settings, cookiePrefs, go, openCookies } = useStore();
  return (
    <AdSlotBanner
      placement={guides ? 'guides_top' : 'catalogue_mid'}
      adSlots={adSlots}
      sponsors={sponsors}
      settings={settings}
      cookiePrefs={cookiePrefs}
      onNavigate={go}
      onOpenCookieSettings={openCookies}
    />
  );
}
