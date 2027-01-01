import { ArrowLeft, ArrowRight, CalendarPlus, MapPin, X, Clock, Mail, Phone } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useStore, title } from '../services/store';
import { State, Loading, Banner } from './Shared';
import { MarkdownView } from './MarkdownView';
import { dateLabel, lotTitle, londonNow, fee, calFile } from '../utils/catalogue';
import { formatGBP, formatMileage } from '../utils/auctionLogic';
import { Enquiry } from './Enquiry';
function Calendar() {
  const { stock } = useStore(),
    now = londonNow();
  const lots = stock
    .filter((v) => v.status !== 'Sold' && v.auctionAt && v.auctionAt >= now)
    .sort((a, b) => a.auctionAt!.localeCompare(b.auctionAt!));
  const months = [...new Set(lots.map((v) => v.auctionAt!.slice(0, 7)))];
  const [month, set] = useState('');
  return (
    <>
      <div className="intro">
        <h1>Auction calendar</h1>
        <p>Upcoming sales by date and location. All times are local to London.</p>
      </div>
      {lots.length ? (
        <>
          <div className="stocktabs">
            {['', ...months].map((m) => (
              <button key={m} aria-pressed={month === m} onClick={() => set(m)}>
                {m
                  ? new Date(m + '-01T12:00Z').toLocaleDateString('en-GB', {
                      month: 'long',
                      year: 'numeric',
                    })
                  : 'All dates'}
              </button>
            ))}
          </div>
          {lots
            .filter((v) => v.auctionAt!.startsWith(month))
            .map((v) => (
              <div className="event" key={v.id}>
                <div>
                  <strong>{dateLabel(v.auctionAt!, false)}</strong>
                  <span>
                    {v.auctionAt!.slice(-5)} · {v.location}
                  </span>
                </div>
                <a href={'/vehicles/' + v.id}>
                  {v.coverUrl && <img src={v.coverThumbUrl || v.coverUrl} alt="" />}
                  <div>
                    <small>
                      {v.lotNumber} {v.isSample && '· Sample lot'}
                    </small>
                    <b>{lotTitle(v)}</b>
                  </div>
                </a>
                <a
                  className="textlink"
                  href={calFile(v.id, v.auctionAt!, lotTitle(v), v.location)}
                  download="auction.ics"
                >
                  <CalendarPlus />
                  Add to calendar
                </a>
              </div>
            ))}
        </>
      ) : (
        <State heading="No dates announced" action="Browse vehicles" />
      )}
    </>
  );
}
function Comparison() {
  const { compare, stock, toggle } = useStore(),
    items = compare.map((id) => stock.find((v) => v.id === id));
  return (
    <>
      <div className="intro">
        <h1>Compare vehicles</h1>
        <p>Review up to three lots side by side. Estimates include the listed fees.</p>
      </div>
      {!items.length ? (
        <State
          heading="Choose a vehicle to begin"
          body="Select Compare on a listing to bring it here."
          action="Browse vehicles"
        />
      ) : (
        <>
          <div className="tablewrap" tabIndex={0}>
            <table className="comparison">
              <thead>
                <tr>
                  <th scope="col">Vehicle</th>
                  {items.map((v, i) => (
                    <th key={i} scope="col">
                      {v ? (
                        <a href={'/vehicles/' + v.id}>
                          {v.coverUrl && <img src={v.coverThumbUrl || v.coverUrl} alt="" />}
                          {lotTitle(v)}
                        </a>
                      ) : (
                        'Unavailable'
                      )}
                      <button className="textlink" onClick={() => toggle(compare[i], 'compare')}>
                        <X />
                        Remove
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  'Lot',
                  'Listed price',
                  'Est. total',
                  'Mileage',
                  'Fuel',
                  'Transmission',
                  'Engine',
                  'Grade',
                  'HPI',
                  'ULEZ',
                  'MOT',
                  'Logbook',
                  'Location',
                  'Auction date',
                ].map((label, i) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    {items.map((v, j) => (
                      <td key={j}>
                        {v
                          ? [
                              v.lotNumber,
                              formatGBP(v.priceGbp),
                              v.status !== 'Sold' && fee(v) ? formatGBP(fee(v)!.totalPayable) : '—',
                              formatMileage(v.mileage),
                              v.fuelType,
                              v.transmission,
                              v.engineSize,
                              v.auctionGrade,
                              v.hpiStatus,
                              v.ulezStatus,
                              v.motExpiry,
                              v.v5cStatus,
                              v.location,
                              dateLabel(v.auctionAt || ''),
                            ][i]
                          : '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <a href="/" className="btn light">
            Browse stock <ArrowRight />
          </a>
        </>
      )}
    </>
  );
}
export default function Pages() {
  const {
    path,
    settings: s,
    guides,
    openCookies,
    pending,
    failed,
    retry,
    siteError,
    sitePending,
  } = useStore();
  const guide = guides.find((g) => '/guides/' + encodeURIComponent(g.slug) === path);
  useEffect(() => {
    if (guide) title(guide.title + ' | ' + s.companyName, guide.summary, guide.coverUrl);
  }, [guide, s.companyName]);
  const privacy = path === '/privacy';
  const inventory = ['/compare', '/calendar'].includes(path);
  const company = (
    <div className="company">
      <h3>{s.companyName}</h3>
      {s.companyNumber && <p>Company number {s.companyNumber}</p>}
      {s.registeredOffice && <p>Registered office · {s.registeredOffice}</p>}
      {s.email && (
        <a href={'mailto:' + s.email}>
          <Mail />
          {s.email}
        </a>
      )}
      {s.phone && (
        <a href={'tel:' + s.phone}>
          <Phone />
          {s.phone}
        </a>
      )}
      {s.openingHours && (
        <p>
          <Clock />
          {s.openingHours}
        </p>
      )}
      {[s.addressEnfield, s.addressHeathrow, s.addressDartford].filter(Boolean).map((t, i) => (
        <p key={i}>
          <MapPin />
          {t}
        </p>
      ))}
    </div>
  );
  return (
    <div className="wrap inset">
      {(inventory ? pending : sitePending) ? (
        <Loading />
      ) : (inventory ? failed : siteError) ? (
        <State heading="We couldn’t load this page" click={retry} action="Retry" />
      ) : path === '/calendar' ? (
        <Calendar />
      ) : path === '/compare' ? (
        <Comparison />
      ) : path === '/contact' ? (
        <>
          <div className="intro">
            <h1>Contact the auction team</h1>
            <p>Ask about a vehicle, request documents or get help registering for a sale.</p>
          </div>
          <div className="columns">
            <div>
              {company}
              <a className="textlink" href="/calendar">
                View sale dates <ArrowRight />
              </a>
            </div>
            <div className="paper">
              <h2>Send an enquiry</h2>
              <Enquiry />
            </div>
          </div>
        </>
      ) : path === '/guides' ? (
        <>
          <div className="intro">
            <h1>Buying at auction</h1>
            <p>From choosing a lot to collecting your vehicle.</p>
          </div>
          <div className="steps">
            {[
              [
                'Find a vehicle',
                'Check mileage, history, condition and any available inspection report. Save your shortlist and compare total costs.',
              ],
              [
                'View the lot',
                'Choose a viewing time on the vehicle page. Wait for the team to confirm before travelling. Arrange your own checks.',
              ],
              [
                'Register to bid',
                s.biddingInfo ||
                  'Ask the auction team how to register and where to bid. Confirm fees, payment and collection terms before bidding. This website accepts enquiries only.',
              ],
            ].map(([a, b], i) => (
              <div key={a}>
                <small>0{i + 1}</small>
                <h3>{a}</h3>
                <p>{b}</p>
              </div>
            ))}
          </div>
          <div className="actions">
            <a className="btn" href="/contact">
              Contact the team <ArrowRight />
            </a>
            <a className="btn light" href="/calendar">
              Auction calendar
            </a>
          </div>
          <Banner guides />
          {!!guides.length && (
            <>
              <h2 className="sectiontitle">Buyer’s guides</h2>
              <div className="lots">
                {guides.map((g) => (
                  <a className="guide" key={g.slug} href={'/guides/' + encodeURIComponent(g.slug)}>
                    {g.coverUrl && <img src={g.coverUrl} loading="lazy" alt="" />}
                    <small>
                      {g.category} · {g.readMinutes} min
                    </small>
                    <h3>{g.title}</h3>
                    <p>{g.summary}</p>
                  </a>
                ))}
              </div>
            </>
          )}
        </>
      ) : guide ? (
        <article className="prose">
          <a className="textlink" href="/guides">
            <ArrowLeft />
            All guides
          </a>
          <h1>{guide.title}</h1>
          {guide.coverUrl && <img src={guide.coverUrl} alt="" />}
          <MarkdownView content={guide.bodyMarkdown} />
        </article>
      ) : privacy || path === '/terms' ? (
        <article className="prose">
          <h1>{privacy ? 'Privacy & cookies' : 'Website terms'}</h1>
          {company}
          {privacy ? (
            <>
              {s.privacyText ? (
                <MarkdownView content={s.privacyText} />
              ) : (
                <>
                  <h2>Enquiries and appointments</h2>
                  <p>
                    We use your name, email, optional phone number, message and viewing choices to answer
                    requests and coordinate visits. Our team receives notifications and manages requests
                    in Firebase. We use Google reCAPTCHA and rate limits to help prevent automated
                    submissions.
                  </p>
                  <p>
                    {s.retention ||
                      'Contact us about how long we keep a request, to get a copy of your details, or to ask for a correction or deletion.'}
                  </p>
                </>
              )}
              <h2>Storage on your device</h2>
              <p>
                This browser remembers your vehicle lists and cookie choices. Optional analytics and
                advertising are controlled separately.
              </p>
              <button onClick={openCookies} className="btn light">
                Change cookie preferences
              </button>
            </>
          ) : s.termsText ? (
            <MarkdownView content={s.termsText} />
          ) : (
            <>
              <h2>Viewing and bidding</h2>
              <p>
                Enquiries and viewing requests do not create a bid, purchase or confirmed booking. Wait
                for confirmation before travelling. {s.biddingInfo}
              </p>
              <h2>Vehicle information</h2>
              <p>
                Availability can change. Check vehicle history, documentation, mileage and condition
                before purchase. Sample listings are for illustration only.
              </p>
              <h2>Fees and collection</h2>
              <p>
                All prices are in pounds sterling. {s.defaultBuyersPremiumNote} Check the sale terms and
                collection arrangements directly with the team.
              </p>
            </>
          )}
          <a className="textlink" href="/contact">
            Contact us <ArrowRight />
          </a>
        </article>
      ) : (
        <State heading="Page not found" action="Browse stock" />
      )}
    </div>
  );
}
