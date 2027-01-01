import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  Expand,
  ZoomIn,
  ZoomOut,
  Share2,
  FileText,
  MapPin,
  Phone,
} from 'lucide-react';
import type { Vehicle } from '../types/cms';
import { useStore, read, title } from '../services/store';
import { Modal, State, Loading, Save, Compare } from './Shared';
import { formatGBP, formatMileage } from '../utils/auctionLogic';
import { priceLabel, dateLabel, lotTitle, fee, offerOpen, calFile } from '../utils/catalogue';
import { Enquiry } from './Enquiry';

function Gallery({ v }: { v: Vehicle }) {
  const [index, set] = useState(0),
    [full, show] = useState(false),
    [scale, zoom] = useState(1);
  const shots = v.images?.length
    ? v.images
    : v.coverUrl
      ? [{ url: v.coverUrl, thumbUrl: v.coverThumbUrl, caption: lotTitle(v) }]
      : [];
  const sheet = v.auctionSheet;
  const photo = shots[index] || shots[0],
    viewport = useRef<HTMLDivElement>(null);
  const [inspection, isSheet] = useState(false);
  const move = (n: number) => {
    zoom(1);
    set((i) => (i + n + shots.length) % shots.length);
  };
  const active = inspection && sheet ? sheet.url : photo?.url;
  function open(s: boolean) {
    zoom(1);
    isSheet(s);
    show(true);
  }
  const arrows = shots.length > 1 && (
    <>
      <button className="ico previous" aria-label="Previous photo" onClick={() => move(-1)}>
        <ChevronLeft />
      </button>
      <button className="ico next" aria-label="Next photo" onClick={() => move(1)}>
        <ChevronRight />
      </button>
    </>
  );
  return (
    <>
      {photo ? (
        <div className="gallery">
          <div className="frame">
            <button
              aria-label={`Open full-screen gallery · ${index + 1} / ${shots.length}`}
              onClick={() => open(false)}
            >
              <img src={photo.url} alt={photo.caption || lotTitle(v)} />
              <span aria-hidden="true">
                <Expand />
                {index + 1} / {shots.length}
              </span>
            </button>
            {arrows}
          </div>
          {shots.length > 1 && (
            <div className="film">
              {shots.map((f, i) => (
                <button
                  key={i}
                  aria-label={'Photo ' + (i + 1)}
                  aria-pressed={index === i}
                  onClick={() => set(i)}
                >
                  <img loading="lazy" src={f.thumbUrl || f.url} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <p className="blank">Photography pending</p>
      )}
      {sheet && (
        <button className="inspection" onClick={() => open(true)}>
          <FileText />
          View inspection report
          <Expand />
        </button>
      )}
      {full && (
        <Modal
          kind="viewer"
          label={inspection ? 'Inspection report' : lotTitle(v)}
          close={() => show(false)}
        >
          <div
            className="lightbox"
            onKeyDown={(e) => {
              if (!inspection && e.key === 'ArrowLeft') move(-1);
              if (!inspection && e.key === 'ArrowRight') move(1);
            }}
          >
            <div ref={viewport} className="pan">
              <img
                src={active}
                alt={inspection ? 'Vehicle inspection sheet' : photo.caption}
                style={{ width: scale * 100 + '%', height: scale * 100 + '%' }}
              />
            </div>
            <div className="controls">
              {!inspection && arrows}
              <button
                aria-label="Zoom out"
                className="ico"
                disabled={scale <= 1}
                onClick={() => zoom(scale - 0.5)}
              >
                <ZoomOut />
              </button>
              <button onClick={() => zoom(1)}>{scale * 100}%</button>
              <button
                aria-label="Zoom in"
                className="ico"
                disabled={scale >= 4}
                onClick={() => zoom(scale + 0.5)}
              >
                <ZoomIn />
              </button>
              <a
                className="ico"
                href={active}
                download
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open original"
              >
                <Download />
              </a>
            </div>
            {!inspection && (
              <p>
                {index + 1} / {shots.length} · {photo.caption}
              </p>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
function Calculator({ v }: { v: Vehicle }) {
  const [value, set] = useState(String(v.priceGbp)),
    est = fee(v, value);
  return (
    <section className="est">
      <h3>Estimate your total</h3>
      <label htmlFor="estimator-price">Vehicle price (£)</label>
      <input
        id="estimator-price"
        type="number"
        min="100"
        max="5000000"
        step="1"
        required
        value={value}
        aria-invalid={!est}
        onChange={(e) => set(e.target.value)}
      />
      {est ? (
        <dl aria-live="polite">
          <div>
            <dt>Buyer’s premium ({est.buyersPremiumRate}%, min £350)</dt>
            <dd>{formatGBP(est.buyersPremium)}</dd>
          </div>
          <div>
            <dt>Administration fee</dt>
            <dd>{formatGBP(est.onlineFee)}</dd>
          </div>
          <div>
            <dt>VAT on fees (20%)</dt>
            <dd>{formatGBP(est.vatOnFees)}</dd>
          </div>
          <div className="total">
            <dt>Estimated total</dt>
            <dd>{formatGBP(est.totalPayable)}</dd>
          </div>
        </dl>
      ) : (
        <p role="alert">Enter a whole amount from £100 to £5,000,000.</p>
      )}
    </section>
  );
}
export default function VehicleDetailPage({ id }: { id: string }) {
  const { settings, stock } = useStore();
  const [form, open] = useState(''),
    [shared, share] = useState('');
  const {
    isPending,
    isError,
    data: v,
    refetch,
  } = useQuery({
    queryKey: ['lot', id],
    queryFn: () => read<Vehicle | null>('lot/' + id),
    staleTime: 0,
    refetchOnWindowFocus: true,
    retry: false,
  });
  const from = history.state?.from || '',
    previous = from.split('?')[0],
    backLabel =
      (
        {
          '/sold': 'Sold results',
          '/calendar': 'Auction calendar',
          '/watchlist': 'Watchlist',
          '/compare': 'Comparison',
        } as Record<string, string>
      )[previous] || 'Vehicle catalogue';
  useEffect(() => {
    if (v)
      title(
        lotTitle(v) + ' · ' + v.lotNumber + ' | ' + settings.companyName,
        v.trim + ' · ' + formatMileage(v.mileage) + ' · ' + v.location,
        v.coverUrl,
      );
  }, [v, settings]);
  if (isPending) return <Loading />;
  if (isError || !v)
    return (
      <State
        heading="This lot is unavailable"
        body="The listing may have been withdrawn or the connection interrupted."
        action="Browse stock"
      />
    );
  const sold = v.status === 'Sold',
    available = offerOpen(v);
  const spec = {
    Registration: v.vrm,
    Mileage: formatMileage(v.mileage),
    Fuel: v.fuelType,
    Gearbox: v.transmission,
    Engine: v.engineSize,
    Colour: v.colour,
    'HPI status': v.hpiStatus,
    ULEZ: v.ulezStatus,
    'MOT expiry': v.motExpiry,
    Logbook: v.v5cStatus,
    Keys: String(v.keysCount),
    Condition: v.auctionGrade,
  };
  const active = stock.filter((item) => item.status !== 'Sold' && item.published);
  const alternative = active.some((item) => item.make === v.make)
    ? '/?make=' + encodeURIComponent(v.make)
    : active.some((item) => item.fuelType === v.fuelType)
      ? '/?fuelType=' + encodeURIComponent(v.fuelType)
      : '/';
  const button = available ? (
    <button className="btn" onClick={() => open('Request a viewing')}>
      <CalendarDays />
      Request a viewing
    </button>
  ) : (
    <a className="btn" href={sold ? alternative : '/'}>
      {sold ? 'View similar cars' : 'Browse active stock'}
      <ArrowRight />
    </a>
  );
  return (
    <div className="wrap detail">
      <div className="flexrow crumb">
        <a
          className="textlink"
          href={from || '/'}
          onClick={(e) => {
            if (from && !e.metaKey && !e.ctrlKey) {
              e.preventDefault();
              history.back();
            }
          }}
        >
          <ArrowLeft />
          {backLabel}
        </a>
        <div className="actions">
          <Compare id={id} />
          <Save id={id} full />
          <button
            className="ico light"
            aria-label="Share lot"
            onClick={async () => {
              try {
                if (navigator.share) await navigator.share({ title: lotTitle(v), url: location.href });
                else {
                  await navigator.clipboard.writeText(location.href);
                  share('Link copied');
                }
              } catch {
                share('Copy the address from your browser.');
              }
            }}
          >
            <Share2 />
          </button>
        </div>
      </div>
      {shared && <p role="status">{shared}</p>}
      <div className="detailgrid">
        <div className="summary">
          <div className="actions">
            <span className="eyebrow">{v.lotNumber}</span>
            <span className="plate">{v.vrm}</span>
            <span className="stage">{v.status}</span>
            {v.isSample && <span className="sample">Sample lot</span>}
          </div>
          <h1>{lotTitle(v)}</h1>
          <p>{v.trim}</p>
        </div>
        <div className="photos">
          <Gallery v={v} />
        </div>
        <aside className="purchase">
          <div className="paper">
            <div className="flexrow">
              <div>
                <small>{priceLabel(v)}</small>
                <strong className="asking">{formatGBP(v.priceGbp)}</strong>
              </div>
              <div className="venue">
                <div className="location">
                  <MapPin />
                  {v.location}
                </div>
                {!sold && v.pricingBasis.includes('Reserve') && <small>{v.pricingBasis}</small>}
              </div>
            </div>
            {v.auctionAt && !sold && (
              <div className="datebar">
                <CalendarDays />
                {dateLabel(v.auctionAt)} UK
                <a
                  title="Add to calendar"
                  aria-label="Add to calendar"
                  href={calFile(id, v.auctionAt, lotTitle(v), v.location)}
                  download="auction.ics"
                >
                  <Download size={17} />
                </a>
              </div>
            )}
            {sold && v.soldOn && <p>Sold {dateLabel(v.soldOn, false)}</p>}
            {v.isSample && <p className="fine">Sample listing. This vehicle is not for sale.</p>}
            {available ? <div className="inline-viewing">{button}</div> : button}
            {available && (
              <button className="btn light" onClick={() => open('Ask about this lot')}>
                Ask about this lot
              </button>
            )}
            {!sold && (
              <>
                <Calculator v={v} />
                <p className="fine">{settings.defaultBuyersPremiumNote}</p>
              </>
            )}
            {settings.phone && (
              <a className="textlink" href={'tel:' + settings.phone}>
                <Phone />
                {settings.phone}
              </a>
            )}
          </div>
        </aside>
        <section className="facts">
          <h2>Vehicle details</h2>
          <dl>
            {Object.entries(spec).map(([k, t]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{t}</dd>
              </div>
            ))}
          </dl>
          <h2>Condition & history</h2>
          <p className={v.hpiStatus === 'HPI Clear' ? '' : 'warn'}>
            <b>{v.hpiStatus}</b> · {v.hpiNote}
          </p>
          <p>{v.serviceHistory}</p>
          <p>{v.description}</p>
          <h2>How to buy</h2>
          <p>
            {settings.biddingInfo ||
              'Contact the auction team for registration and bidding instructions. Online enquiries do not place bids.'}
          </p>
          <a className="textlink" href="/guides">
            Read the buying guide <ArrowRight />
          </a>
        </section>
      </div>
      {available && <div className="stick">{button}</div>}
      {available && form && (
        <Modal
          label={form}
          close={() => {
            open('');
            void refetch();
          }}
        >
          <Enquiry v={v} view={form === 'Request a viewing'} />
        </Modal>
      )}
    </div>
  );
}
