// Run only with a dedicated local Firestore emulator, using a demo-* project.
const assert = require('node:assert/strict');
const path = require('node:path');
const { createRequire } = require('node:module');
const backend = createRequire(path.resolve('functions/package.json'));
if (
  !/^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST || '') ||
  process.env.GCLOUD_PROJECT !== 'demo-london-auctions' ||
  process.env.FIRESTORE_DATABASE_ID !== '(default)'
)
  throw Error('Local demo environment required');
const { getFirestore, Timestamp } = backend('firebase-admin/firestore');
const { initializeApp } = require('firebase/app');
const {
  getFirestore: client,
  connectFirestoreEmulator,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  serverTimestamp,
  terminate,
} = require('firebase/firestore');
const mailer = backend('nodemailer');
let sent = [];
mailer.createTransport = () => ({
  sendMail: async (msg) => {
    if (msg.replyTo === 'failure@example.test') throw new Error('Simulated transport failure');
    sent.push(msg);
  },
});
Object.assign(process.env, {
  SMTP_HOST: 'localhost',
  SMTP_PORT: '1025',
  SMTP_USER: 'test',
  SMTP_PASS: 'test',
  ENQUIRY_NOTIFY_TO: 'desk@example.test',
  SMTP_FROM: 'desk@example.test',
});
const { catalogue, submitEnquiry } = require('../functions/lib/index');
const { publicSettings, londonNow } = require('../functions/lib/market');
const db = getFirestore();
const express = backend('express'),
  server = express();
server.use(['/api/*', '/vehicles/*', '/sitemap.xml'], (req, res, next) => {
  req.url = req.originalUrl;
  catalogue(req, res);
});
server.use(express.static(path.resolve('dist')));
server.get('*', (req, res) => res.sendFile(path.resolve('dist/index.html')));
const address = 'http://127.0.0.1:8910';
const port = Number(process.env.FIRESTORE_EMULATOR_HOST.split(':')[1]);
const app = initializeApp({ projectId: process.env.GCLOUD_PROJECT, apiKey: 'demo' }),
  staff = client(app);
connectFirestoreEmulator(staff, '127.0.0.1', port, {
  mockUserToken: { sub: 'operator', email: 'staff@example.test' },
});
const { SEED_VEHICLES } = require('../src/data/seedUkInventory.ts');
const slot = londonNow(new Date(Date.now() + 86400000 * 4)).slice(0, 10) + 'T11:00';
const sale = londonNow(new Date(Date.now() + 86400000 * 6)).slice(0, 10) + 'T12:00';
async function setup() {
  await db.doc('admin_users/operator').set({ role: 'admin', active: true });
  const { updatedAtMs, ...settings } = publicSettings();
  await setDoc(doc(staff, 'site_settings/general'), {
    ...settings,
    companyNumber: 'LOCAL',
    updatedAt: serverTimestamp(),
  });
  await updateDoc(doc(staff, 'site_settings/general'), {
    companyNumber: '',
    updatedAt: serverTimestamp(),
  });
  console.log('PASS admin settings create/update with unconfirmed details hidden');
  for (const [i, seed] of SEED_VEHICLES.entries()) {
    const { id, ...v } = seed;
    const row = {
      ...v,
      isSample: false,
      location: ['Enfield', 'Heathrow', 'Dartford'][i % 3],
      auctionAt: v.status === 'Sold' ? '' : sale,
      viewingSlots: [slot],
      soldOn: v.status === 'Sold' ? '2026-12-10' : '',
      coverUrl: v.coverUrl.replace('/sample-images/', '/test-images/'),
      coverThumbUrl: v.coverThumbUrl.replace('/sample-images/', '/test-images/'),
      description: 'Local test record',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(staff, 'vehicles', id), row);
  }
  const test = db.doc('vehicles/veh-lr-defender-110'),
    v = (await test.get()).data();
  await updateDoc(doc(staff, test.path), {
    auctionAt: sale,
    viewingSlots: [slot],
    updatedAt: serverTimestamp(),
  });
  const owner = client(
    initializeApp({ projectId: process.env.GCLOUD_PROJECT, apiKey: 'demo' }, 'owner'),
  );
  connectFirestoreEmulator(owner, '127.0.0.1', port, { mockUserToken: { sub: 'owner' } });
  const membership = db.doc('admin_users/owner');
  const ownerLot = doc(owner, 'vehicles/owner-draft');
  const deny = (e) => e.code === 'permission-denied';
  try {
    await assert.rejects(setDoc(doc(owner, membership.path), { role: 'owner', active: true }), deny);
    await membership.set({ role: 'owner', active: true });
    await setDoc(ownerLot, {
      ...v,
      published: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const photo = { ...v.images[0], caption: 'Front view' };
    const edit = () =>
      updateDoc(ownerLot, { trim: 'Owner edit', images: [photo], updatedAt: serverTimestamp() });
    await edit();
    const saved = (await getDoc(ownerLot)).data();
    assert.equal(saved.trim, 'Owner edit');
    assert.equal(saved.images[0].caption, 'Front view');
    await membership.update({ active: false });
    await assert.rejects(edit(), deny);
    await assert.rejects(getDoc(ownerLot), deny);
    await membership.update({ active: true, role: 'buyer' });
    await assert.rejects(edit(), deny);
    await assert.rejects(getDoc(ownerLot), deny);
    console.log(
      'PASS owner inventory and photo metadata writes, blocked inactive, buyer and self-granted access',
    );
  } finally {
    await terminate(owner);
    await db.doc('vehicles/owner-draft').delete();
  }
  await db.doc('vehicles/draft').set({ ...v, published: false });
  await db.doc('vehicles/fixture').set({ ...v, isSample: true });
  await db
    .doc('vehicles/final')
    .set({ ...v, make: 'Austin', vrm: 'AC27 END', createdAt: Timestamp.fromMillis(1) });
  for (let i = 0; i < 7; i++)
    await db
      .doc('vehicles/fleet' + i)
      .set({ ...v, featured: false, createdAt: Timestamp.fromMillis(20 + i) });
  console.log('PASS create inventory, edit, publish, draft and sample records');
  const get = async (url) => await fetch(address + url);
  let r = await get('/api/stock');
  assert.equal(r.status, 200);
  const items = await r.json();
  assert.equal(items.find((row) => row.id === test.id).engineSize, v.engineSize);
  const config = (await (await get('/api/site')).json()).settings;
  assert.equal(config.phone, '');
  assert.equal(config.companyNumber, '');
  assert.equal(items.length, 16);
  assert.equal(items.at(-1).vrm, 'AC27 END');
  assert(!items.some((v) => ['draft', 'fixture'].includes(v.id)));
  for (const id of ['draft', 'fixture']) assert.equal((await get('/api/lot/' + id)).status, 404);
  const head = await (await get('/vehicles/veh-lr-defender-110')).text();
  assert.match(head, /<title>2023 Land Rover Defender 110/);
  assert.match(head, /property="og:image" content="https?:[^"]+lot_defender_110.webp"/);
  const sitemap = await (await get('/sitemap.xml')).text();
  assert(!sitemap.includes('draft') && !sitemap.includes('/admin'));
  console.log('PASS public index, unpublished 404, shared link metadata, sitemap');
  const send = (vehicleId, email, appointment = '') =>
    submitEnquiry.run({
      data: {
        vehicleId,
        appointment,
        fullName: 'Test Account',
        vrm: 'GENERAL',
        vehicleTitle: 'Enquiry',
        email,
        phone: '',
        message: 'Test request',
      },
      rawRequest: { headers: {}, ip: '127.0.0.1' },
    });
  const id = test.id;
  for (const bad of ['draft', 'fixture', 'veh-volvo-xc60-recharge', 'missing'])
    await assert.rejects(send(bad, 'test@example.test'), { code: 'failed-precondition' });
  await assert.rejects(send(id, 'test@example.test', '2011-01-01T10:00'), { code: 'invalid-argument' });
  console.log('PASS server rejects sold, demo, withdrawn, missing and stale requests');
  const result = await Promise.allSettled(
    ['one', 'two'].map((n) => send(id, n + '@example.test', slot)),
  );
  assert.equal(result.filter((r) => r.status === 'fulfilled').length, 1);
  assert.equal(result.find((r) => r.status === 'rejected').reason.code, 'already-exists');
  const ref = result.find((r) => r.status === 'fulfilled').value.enquiryId;
  assert(sent[0].text.includes(slot));
  assert(sent[0].text.includes(v.vrm));
  const visitor = client(
    initializeApp({ projectId: process.env.GCLOUD_PROJECT, apiKey: 'demo' }, 'visitor'),
  );
  connectFirestoreEmulator(visitor, '127.0.0.1', port);
  try {
    await assert.rejects(getDoc(doc(visitor, 'enquiries', ref)), (e) => e.code === 'permission-denied');
    await assert.rejects(
      setDoc(doc(visitor, 'enquiries', 'fake'), { status: 'New' }),
      (e) => e.code === 'permission-denied',
    );
    await assert.rejects(
      updateDoc(doc(visitor, 'site_settings', 'general'), { phone: 'test' }),
      (e) => e.code === 'permission-denied',
    );
    console.log('PASS visitor enquiry isolation and denied settings writes');
  } finally {
    await terminate(visitor);
  }
  const record = doc(staff, 'enquiries', ref);
  assert.equal((await getDoc(record)).get('vrm'), v.vrm);
  assert.equal((await getDoc(record)).get('delivery'), 'sent');
  assert.equal(sent.length, 1);
  assert.equal((await (await get('/api/lot/' + id)).json()).viewingSlots.length, 0);
  await updateDoc(record, { status: 'Confirmed', updatedAt: serverTimestamp() });
  await updateDoc(record, { status: 'Declined', updatedAt: serverTimestamp() });
  assert.equal((await (await get('/api/lot/' + id)).json()).viewingSlots.length, 1);
  await send(id, 'three@example.test', slot);
  await assert.rejects(
    updateDoc(record, { status: 'Confirmed', updatedAt: serverTimestamp() }),
    (e) => e.code === 'permission-denied',
  );
  console.log('PASS concurrent requests, hold, admin confirmation, release and rebooking');
  const enquiry = await send('general', 'failure@example.test');
  assert.equal((await db.doc('enquiries/' + enquiry.enquiryId).get()).get('delivery'), 'failed');
  assert.equal((await db.collection('enquiries').get()).size, 3);
  console.log('PASS staff email failure still saves one general enquiry');
  await updateDoc(doc(staff, test.path), { published: false, updatedAt: serverTimestamp() });
  assert.equal((await get('/api/lot/' + id)).status, 404);
  await updateDoc(doc(staff, test.path), { published: true, updatedAt: serverTimestamp() });
  console.log('PASS withdraw and restore published listing');
}
const running = server.listen(8910, '127.0.0.1', async () => {
  try {
    await setup();
    console.log('Integration complete');
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    running.close();
    await terminate(staff);
    await db.terminate();
  }
});
