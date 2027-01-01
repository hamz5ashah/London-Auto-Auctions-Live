import { useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  LayoutGrid,
  List,
  ChevronDown,
  X,
  ArrowRight,
  ArrowLeftRight,
} from 'lucide-react';
import { useStore, demo } from '../services/store';
import { gearbox, selectStock } from '../utils/catalogue';
import { VehicleCard } from './VehicleCard';
import { Modal, State, Loading, Banner } from './Shared';
const filterNames = {
  make: 'Make',
  model: 'Model',
  min: 'Min price (£)',
  max: 'Max price (£)',
  year: 'From year',
  miles: 'Max mileage',
  gearbox: 'Gearbox',
  fuelType: 'Fuel',
  location: 'Location',
  hpiStatus: 'HPI status',
  ulezStatus: 'ULEZ status',
  date: 'Auction day',
};
function Filters({ close }: { close: () => void }) {
  const { params, replace, stock, path, watch } = useStore();
  const [d, set] = useState(() => new URLSearchParams(params));
  const items = path === '/watchlist' ? stock.filter((v) => watch.includes(v.id)) : stock;
  const patch = (k: string, v: string) => {
    const u = new URLSearchParams(d);
    v ? u.set(k, v) : u.delete(k);
    if (k === 'make') u.delete('model');
    u.delete('page');
    set(u);
  };
  const matching = new URLSearchParams(d);
  if (path === '/watchlist' && !d.has('status')) matching.set('includeSold', '1');
  const count = selectStock(items, matching, path === '/sold').length;
  return (
    <Modal label="Filter vehicles" close={close} kind="drawer">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          replace(d);
          close();
        }}
      >
        <div className="filterfields">
          {Object.entries(filterNames).map(([key, label]) => {
            const k = key as keyof typeof filterNames;
            return (
              <label key={k}>
                {label}
                {k === 'min' || k === 'max' || k === 'year' || k === 'miles' || k === 'date' ? (
                  <input
                    type={k === 'date' ? 'date' : 'number'}
                    min={k === 'year' ? 1980 : k === 'date' ? undefined : 0}
                    placeholder="Any"
                    value={d.get(k) || ''}
                    onChange={(e) => patch(k, e.target.value)}
                  />
                ) : (
                  <select value={d.get(k) || ''} onChange={(e) => patch(k, e.target.value)}>
                    <option value="">Any</option>
                    {Array.from(
                      new Set(
                        items
                          .filter((v) => k !== 'model' || !d.get('make') || d.get('make') === v.make)
                          .map((v) => (k === 'gearbox' ? gearbox(v) : v[k])),
                      ),
                    )
                      .sort()
                      .map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                  </select>
                )}
              </label>
            );
          })}
        </div>
        <div className="flexrow dock">
          <button type="button" className="textlink" onClick={() => set(new URLSearchParams())}>
            Clear all
          </button>
          <button className="btn">
            Show {count} {count === 1 ? 'vehicle' : 'vehicles'} <ArrowRight />
          </button>
        </div>
      </form>
    </Modal>
  );
}
export function CataloguePage() {
  const {
    stock,
    settings,
    path,
    params: p,
    replace,
    watch,
    compare,
    failed,
    pending,
    retry,
  } = useStore();
  const [filters, set] = useState(false);
  const archived = path === '/sold',
    saved = path === '/watchlist',
    home = path === '/',
    flat = p.get('layout') === 'list';
  const all = saved ? stock.filter((v) => watch.includes(v.id)) : stock;
  const search = new URLSearchParams(p);
  if (saved && !search.has('status')) search.set('includeSold', '1');
  const matches = selectStock(all, search, archived);
  const page = Math.max(1, Math.floor(Number(p.get('page')) || 1));
  const shown = matches.slice(0, page * 12);
  const patch = (k: string, v: string) => {
    const u = new URLSearchParams(p);
    if (!['layout', 'page'].includes(k)) u.delete('page');
    if (k === 'make') u.delete('model');
    v ? u.set(k, v) : u.delete(k);
    replace(u);
  };
  const active = Object.keys(filterNames).filter((k) => p.get(k));
  const state = p.get('status') || '';
  const dirty = active.length || state || p.get('q');
  const clear = () => replace(new URLSearchParams());
  const form = (
    <form
      role="search"
      className="find"
      onSubmit={(e) => {
        e.preventDefault();
        document
          .querySelector('#stock')
          ?.scrollIntoView({
            behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth',
          });
      }}
    >
      <Search />
      <input
        type="search"
        value={p.get('q') || ''}
        placeholder="Make, model, reg or lot"
        aria-label="Search all vehicles"
        onChange={(e) => patch('q', e.target.value)}
      />
      <button aria-label="Search" className="btn gold">
        <span>Search</span>
        <ArrowRight />
      </button>
    </form>
  );
  const btn = (
    <button className="btn light filters" onClick={() => set(true)}>
      <SlidersHorizontal /> Filters {active.length > 0 && <b>{active.length}</b>}
    </button>
  );
  return (
    <>
      {home ? (
        <section
          className="hero"
          style={
            settings.heroImage
              ? ({ '--photo': 'url(' + JSON.stringify(settings.heroImage) + ')' } as React.CSSProperties)
              : undefined
          }
        >
          <div className="wrap">
            <h1>
              Find your next car<span>.</span>
            </h1>
            <p>Explore auction stock, check fees and arrange a viewing.</p>
            {form}
          </div>
        </section>
      ) : (
        <div className="wrap inset intro">
          <h1>{saved ? 'Your watchlist' : 'Sold results'}</h1>
          <p>
            {saved
              ? 'Your shortlist is saved on this device.'
              : 'Explore previous lots and recorded sale prices.'}
          </p>
          {form}
        </div>
      )}
      <section className="wrap inventory" id="stock">
        <div className="rowtitle">
          <div>
            <h2>{home ? 'Vehicle catalogue' : saved ? 'Saved vehicles' : 'Past lots'}</h2>
            <span className="count" role="status">
              {pending ? '…' : matches.length}
            </span>
            {demo && <span className="sample">Sample stock</span>}
          </div>
          <div className="formats">
            {btn}
            <label className="order">
              <select
                aria-label="Sort results"
                value={p.get('sort') || ''}
                onChange={(e) => patch('sort', e.target.value)}
              >
                <option value="">{archived ? 'Recently sold' : 'Featured first'}</option>
                <option value="new">Newest first</option>
                <option value="date">Auction date</option>
                <option value="price">Lowest price</option>
                <option value="high">Highest price</option>
                <option value="year">Newest year</option>
                <option value="mileage">Lowest mileage</option>
              </select>
              <ChevronDown size={16} />
            </label>
            <div className="switch">
              <button aria-label="Grid view" aria-pressed={!flat} onClick={() => patch('layout', '')}>
                <LayoutGrid />
              </button>
              <button aria-label="List view" aria-pressed={flat} onClick={() => patch('layout', 'list')}>
                <List />
              </button>
            </div>
          </div>
        </div>
        {!archived && (
          <div className="stocktabs">
            {['', 'Available', 'Upcoming', 'Under Offer', 'Sold'].map((st) => (
              <button key={st} aria-pressed={state === st} onClick={() => patch('status', st)}>
                {st || (saved ? 'All saved' : 'All active')}
              </button>
            ))}
            {compare.length > 0 && (
              <a className="textlink" href="/compare">
                <ArrowLeftRight />
                Compare ({compare.length})
              </a>
            )}
          </div>
        )}
        {!!dirty && (
          <div className="actions chips">
            {active.map((k) => (
              <button key={k} onClick={() => patch(k, '')}>
                {filterNames[k as keyof typeof filterNames]} · {p.get(k)} <X size={14} />
              </button>
            ))}
            <button onClick={clear}>Clear all</button>
          </div>
        )}
        {pending ? (
          <Loading />
        ) : failed ? (
          <State
            heading="We couldn’t load the catalogue"
            body="Please try your connection again."
            click={retry}
            action="Retry"
          />
        ) : !shown.length ? (
          dirty ? (
            <State
              heading="No matching vehicles"
              body="Try another registration or adjust your filters."
              click={clear}
              action="Reset filters"
            />
          ) : (
            <State
              heading={
                saved
                  ? 'Nothing saved yet'
                  : archived
                    ? 'No recorded sales yet'
                    : 'No active listings right now'
              }
              body={
                saved
                  ? 'Use the heart on a vehicle to keep it here.'
                  : 'Check back when the next catalogue is published.'
              }
              action={home ? 'Contact us' : 'Browse stock'}
              href={home ? '/contact' : '/'}
            />
          )
        ) : (
          <>
            <div className={'lots ' + (flat ? 'listview' : '')}>
              {shown.map((v, i) => (
                <VehicleCard key={v.id} v={v} priority={i < 3} />
              ))}
            </div>
            {matches.length > shown.length && (
              <div className="centre">
                <button className="btn light" onClick={() => patch('page', String(page + 1))}>
                  Show more vehicles <ChevronDown />
                </button>
              </div>
            )}
            <Banner />
          </>
        )}
      </section>
      {filters && <Filters close={() => set(false)} />}
    </>
  );
}
