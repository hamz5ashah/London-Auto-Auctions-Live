import { ArrowUpRight, MapPin, Gauge, Fuel, Settings2, CarFront } from 'lucide-react';
import type { Vehicle } from '../types/cms';
import { formatGBP } from '../utils/auctionLogic';
import { fee, gearbox, priceLabel, lotTitle } from '../utils/catalogue';
import { Save, Compare } from './Shared';
export function VehicleCard({ v, priority = false }: { v: Vehicle; priority?: boolean }) {
  const href = '/vehicles/' + v.id,
    name = lotTitle(v),
    cost = fee(v),
    sold = v.status === 'Sold';
  return (
    <article className="lot">
      <div className="lotphoto">
        <a href={href} tabIndex={-1} aria-label={name}>
          {v.coverUrl || v.coverThumbUrl ? (
            <img
              src={v.coverThumbUrl || v.coverUrl}
              srcSet={
                v.coverThumbUrl && v.coverUrl
                  ? v.coverThumbUrl + ' 480w, ' + v.coverUrl + ' 1200w'
                  : undefined
              }
              sizes="(max-width:740px) 95vw, (max-width:1080px) 45vw, 410px"
              alt={name}
              loading={priority ? 'eager' : 'lazy'}
            />
          ) : (
            <CarFront />
          )}
        </a>
        <span className="lotnum">{v.lotNumber}</span>
        <Save id={v.id} />
        <span className="plate">{v.vrm}</span>
      </div>
      <div className="lotinfo">
        <div className="flexrow subline">
          <span className={'stage ' + (sold ? 'sold' : v.status !== 'Available' ? 'soon' : '')}>
            {v.status}
          </span>
          <span>
            <MapPin />
            {v.location}
          </span>
        </div>
        <h3>
          <a href={href}>{name}</a>
        </h3>
        <p className="muted">{v.trim}</p>
        <div className="specstrip">
          <span>
            <Gauge />
            {v.mileage.toLocaleString('en-GB')} mi
          </span>
          <span>
            <Fuel />
            {v.fuelType}
          </span>
          <span>
            <Settings2 />
            {gearbox(v)}
          </span>
        </div>
        <div className="historyrow">
          <b className={v.hpiStatus === 'HPI Clear' ? '' : 'warn'}>{v.hpiStatus}</b>
          <span>{v.ulezStatus}</span>
          <span>{v.auctionGrade}</span>
        </div>
        <div className="pricing">
          <div>
            <small>{priceLabel(v)}</small>
            <strong>{formatGBP(v.priceGbp)}</strong>
          </div>
          <div>
            <small>{sold ? 'Sold on' : 'Est. total incl. fees'}</small>
            <b>{sold ? v.soldOn || 'Unrecorded' : cost ? formatGBP(cost.totalPayable) : 'Enquire'}</b>
          </div>
        </div>
        <div className="flexrow endrow">
          <Compare id={v.id} />
          <a href={href} className="textlink">
            View lot <ArrowUpRight />
          </a>
        </div>
      </div>
    </article>
  );
}
