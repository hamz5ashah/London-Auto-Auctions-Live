import { onRequest } from 'firebase-functions/v2/https';
import type { Firestore, DocumentData } from 'firebase-admin/firestore';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { publicSettings, escapeHtml, lotTitle, validTime, londonNow } from './market';

const indexFields =
  'vrm make model trim year mileage fuelType transmission engineSize hpiStatus ulezStatus motExpiry v5cStatus lotNumber auctionGrade location pricingBasis priceGbp buyersPremiumRate onlineFeeGbp status featured published coverThumbUrl coverUrl auctionAt soldOn createdAt updatedAt isSample'.split(
    ' ',
  );
const output = (d: DocumentData): DocumentData => {
  const { createdAt, updatedAt, ...data } = d.data();
  return {
    ...data,
    id: d.id,
    createdAtMs: createdAt?.toMillis() || 0,
    updatedAtMs: updatedAt?.toMillis() || 0,
  };
};
const sample = (r: DocumentData) =>
  r.isSample || r.coverUrl?.startsWith('/sample-images/') || r.location?.startsWith('[');
export function buildHead(page: string, url: string, title: string, desc: string, photo: string) {
  const origin = new URL(url).origin;
  let img = '';
  try {
    const u = new URL(photo || '/masthead.webp', origin);
    if (['https:', 'http:'].includes(u.protocol)) img = u.href;
  } catch {}
  const safe = escapeHtml(title),
    about = escapeHtml(desc);
  return page
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta (?:name="(?:description|twitter:[^"]+)"|property="og:[^"]+")[^>]*>/g, '')
    .replace(
      '</head>',
      () =>
        `<title>${safe}</title><meta name="description" content="${about}"><link rel="canonical" href="${escapeHtml(url)}"><meta property="og:url" content="${escapeHtml(url)}"><meta property="og:type" content="website"><meta property="og:title" content="${safe}"><meta property="og:description" content="${about}"><meta property="og:image" content="${escapeHtml(img)}"><meta name="twitter:card" content="summary_large_image"></head>`,
    );
}
export function storefront(db: Firestore) {
  const stock = db.collection('vehicles');
  const settings = async () => publicSettings((await db.doc('site_settings/general').get()).data());
  return onRequest({ region: 'europe-west2' }, async (req, res) => {
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.status(405).end();
      return;
    }
    const path = req.path.replace(/\/$/, '');
    const page = () => readFileSync(join(__dirname, '../shell.html'), 'utf8');
    try {
      res.set('Cache-Control', 'public,max-age=0,s-maxage=30');
      if (path === '/api/stock' || path === '/sitemap.xml') {
        const result = await stock
          .where('published', '==', true)
          .select(...indexFields)
          .get();
        const items = result.docs
          .map(output)
          .filter((v) => !sample(v))
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        if (path === '/sitemap.xml') {
          const links = [
            '/',
            '/calendar',
            '/guides',
            '/contact',
            '/sold',
            ...items.map((v) => '/vehicles/' + encodeURIComponent(v.id)),
          ];
          res
            .type('application/xml')
            .send(
              '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
                links
                  .map(
                    (link) =>
                      '<url><loc>' + escapeHtml('https://' + req.hostname + link) + '</loc></url>',
                  )
                  .join('') +
                '</urlset>',
            );
          return;
        }
        res.json(items);
        return;
      }
      if (path === '/api/site') {
        const [config, articles, ads, partners] = await Promise.all([
          settings(),
          db.collection('guides').where('published', '==', true).get(),
          db.collection('ad_slots').where('visibility', '==', 'public').get(),
          db.collection('sponsors').where('active', '==', true).get(),
        ]);
        res.json({
          settings: config,
          guides: articles.docs
            .map(output)
            .filter((g) => !g.coverUrl?.startsWith('/sample-images/'))
            .sort((a, b) => b.createdAtMs - a.createdAtMs),
          adSlots: ads.docs.map(output),
          sponsors: partners.docs
            .map(output)
            .filter(
              (s) =>
                s.id !== 'sponsor-sample-partner' &&
                !s.name.startsWith('[') &&
                !s.headline.startsWith('['),
            ),
        });
        return;
      }
      const match = path.match(/^\/(api\/lot|vehicles)\/([a-zA-Z0-9_-]{1,128})$/);
      if (!match) {
        res.status(404).end();
        return;
      }
      const [_, kind, id] = match,
        doc = await stock.doc(id).get();
      const v = doc.exists ? output(doc) : null;
      res.set('Cache-Control', 'no-store');
      if (!v?.published || sample(v)) {
        res.status(404);
        if (kind === 'vehicles') res.type('html').send(page());
        else res.json(null);
        return;
      }
      if (kind === 'vehicles') {
        const name = (await settings()).companyName;
        const title =
          lotTitle(v as { year: number; make: string; model: string }) +
          ' · ' +
          v.lotNumber +
          ' | ' +
          name;
        const desc = [
          v.trim,
          v.mileage.toLocaleString('en-GB') + ' miles',
          v.fuelType,
          v.location,
          v.status,
        ].join(' • ');
        res
          .type('html')
          .send(buildHead(page(), 'https://' + req.hostname + path, title, desc, v.coverUrl));
      } else {
        const slots: string[] = (v.viewingSlots || []).filter(
          (t: string) => validTime(t) && t > londonNow() && (!v.auctionAt || t < v.auctionAt),
        );
        const held = slots.length
          ? await db.getAll(...slots.map((t) => db.doc('viewing_holds/' + id + '_' + t)))
          : [];
        const free = await Promise.all(
          held.map(async (d) => {
            if (!d.exists) return true;
            const state = (await db.doc('enquiries/' + d.get('requestId')).get()).get('status');
            return !state || state === 'Declined';
          }),
        );
        res.json({ ...v, viewingSlots: slots.filter((_, i) => free[i]) });
      }
    } catch (err) {
      console.error('Catalogue unavailable', err instanceof Error ? err.name : 'unknown');
      res.set('Cache-Control', 'no-store').status(503).end();
    }
  });
}
