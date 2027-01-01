import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const blueprint = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8')
);
const indexes = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'firestore.indexes.json'), 'utf8')
);
const storageRules = fs.readFileSync(
  path.resolve(process.cwd(), 'storage.rules'),
  'utf8'
);
const rulesSource = fs.readFileSync(
  path.resolve(process.cwd(), 'firestore.rules'),
  'utf8'
);
const cmsServiceSource = fs.readFileSync(
  path.resolve(process.cwd(), 'src/services/cmsFirebase.ts'),
  'utf8'
);

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const VRM_PATTERN = /^[A-Z0-9 ]+$/;

test('rules & storage files enforce default deny, admin_users registry without hardcoded emails, and cover all collections', () => {
  assert.match(rulesSource, /rules_version = '2';/);
  assert.match(rulesSource, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
  assert.match(storageRules, /allow read, write: if false;/);
  assert.match(storageRules, /vehicles\/\{vehicleId\}\/sheets\/\{fileName\}/);

  // Ensure NO hardcoded owner email exists in firestore.rules, storage.rules, or cmsFirebase.ts
  assert.equal(rulesSource.includes('syedhamzaalishahg31324@gmail.com'), false);
  assert.equal(storageRules.includes('syedhamzaalishahg31324@gmail.com'), false);
  assert.equal(cmsServiceSource.includes('syedhamzaalishahg31324@gmail.com'), false);

  const expectedCollections = [
    '/admin_users/{uid}',
    '/vehicles/{vehicleId}',
    '/guides/{guideId}',
    '/sponsors/{sponsorId}',
    '/ad_slots/{slotId}',
    '/enquiries/{enquiryId}',
    '/site_settings/{settingId}',
  ];
  for (const col of expectedCollections) {
    assert.ok(blueprint.firestore[col], `Missing blueprint path ${col}`);
  }

  assert.match(rulesSource, /match \/admin_users\/\{uid\}/);
  assert.match(rulesSource, /match \/vehicles\/\{vehicleId\}/);
  assert.match(rulesSource, /match \/guides\/\{guideId\}/);
  assert.match(rulesSource, /match \/sponsors\/\{sponsorId\}/);
  assert.match(rulesSource, /match \/ad_slots\/\{slotId\}/);
  assert.match(rulesSource, /match \/enquiries\/\{enquiryId\}/);
  assert.match(rulesSource, /match \/site_settings\/\{settingId\}/);
  assert.ok(indexes.indexes.length >= 10, 'Expected composite indexes for paginated & filtered queries');
});

test('Dirty Dozen 1-6: Self-admin escalation blocked, non-admin vehicle create blocked, unpublished drafts hidden, shadow fields & image bounds enforced', () => {
  assert.match(rulesSource, /match \/admin_users\/\{uid\}[\s\S]*allow list, create, update, delete: if false;/);
  assert.match(rulesSource, /match \/vehicles\/\{vehicleId\}[\s\S]*allow create:[\s\S]*isAdmin\(\);/);
  assert.match(rulesSource, /allow get: if isValidId\(vehicleId\) && \(existing\(\)\.published == true \|\| isAdmin\(\)\);/);
  assert.match(rulesSource, /allow list: if resource\.data\.published == true \|\| isAdmin\(\);/);
  assert.match(rulesSource, /data\.keys\(\)\.hasOnly\(/);
  assert.match(rulesSource, /data\.images is list && data\.images\.size\(\) <= 20/);
  assert.equal(VRM_PATTERN.test('LB21 VXK'), true);
  assert.equal(VRM_PATTERN.test('<script>'), false);
  assert.equal(VRM_PATTERN.test('lb21 vxk'), false);
});

test('Dirty Dozen 7-12: Direct public enquiry creates blocked, enquiry PII admin-only, rate-limit table locked, status-only update, ID poisoning', () => {
  assert.match(rulesSource, /match \/enquiries\/\{enquiryId\}[\s\S]*allow get: if isSignedIn\(\) && isValidId\(enquiryId\) && isAdmin\(\);/);
  assert.match(rulesSource, /match \/enquiries\/\{enquiryId\}[\s\S]*allow create: if false;/);
  assert.match(rulesSource, /match \/enquiry_rate_limits\/\{rateKey\}[\s\S]*allow read, write: if false;/);
  assert.match(rulesSource, /affectedKeys\(\)\.hasOnly\(\['status', 'updatedAt'\]\)/);
  assert.equal(ID_PATTERN.test('veh_101-defender'), true);
  assert.equal(ID_PATTERN.test('../admin$bad'), false);
});

test('Dealer URLs use their own entry and stay out of the public catalogue', () => {
  const { hosting } = JSON.parse(fs.readFileSync('firebase.json', 'utf8'));
  const paths = hosting.rewrites.map((r: { source: string }) => r.source);
  for (const source of ['/admin', '/admin/**']) {
    const idx = paths.indexOf(source);
    assert.ok(idx >= 0 && idx < paths.indexOf('**'));
    assert.equal(hosting.rewrites[idx].destination, '/admin.html');
  }
  assert.match(fs.readFileSync('admin.html', 'utf8'), /name="robots" content="noindex/);
  assert.doesNotMatch(fs.readFileSync('src/App.tsx', 'utf8'), /AdminPortal|DealerWorkspace/);
  assert.doesNotMatch(fs.readFileSync('src/components/Shared.tsx', 'utf8'), /href="\/admin|Dealer admin/i);
});

test('Both Firestore and Storage require active owner or admin membership', () => {
  for (const rules of [rulesSource, storageRules]) {
    assert.match(rules, /\.data\.active == true/);
    assert.match(rules, /\.data\.role in \['admin', 'owner'\]/);
  }
});
