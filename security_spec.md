# Security Specification — UK Auction Car Catalogue

## 1. Data Invariants

1. **Admin Registry (`/admin_users/{uid}`)**:
   - No client can create, update, delete, or list `admin_users`.
   - Admin privileges rely exclusively on an active `admin_users/{uid}` document (`active == true && role in ['admin', 'owner']`) created via Firebase Console or the Admin SDK. No owner email is hardcoded in rules or client code.
2. **Vehicles (`/vehicles/{vehicleId}`)**, **Guides (`/guides/{guideId}`)**, **Sponsors (`/sponsors/{sponsorId}`)**, **Ad Slots (`/ad_slots/{slotId}`)**, and **Site Settings (`/site_settings/general`)**:
   - Public visitors can only read published vehicles (`published == true`), published guides (`published == true`), active sponsors (`active == true`), public ad slots (`visibility == 'public'`), and `/site_settings/general`.
   - Unpublished drafts and inactive sponsors are readable only by admins.
   - All create, update, and delete mutations are strictly admin-only and validate every required field, string size bound, array bound (`images.size() <= 20`), and server timestamps (`request.time`).
3. **Buyer Enquiries (`/enquiries/{enquiryId}`) & Rate Limits (`/enquiry_rate_limits/{rateKey}`) — PII Isolation**:
   - Direct public writes to `/enquiries` are blocked (`allow create: if false`).
   - Enquiries are submitted exclusively through the `submitEnquiry` Cloud Function (`europe-west2`), which enforces Firebase App Check (reCAPTCHA v3), validates all inputs and honeypot, applies per-client rate limiting via `/enquiry_rate_limits`, writes the enquiry with the Admin SDK, and attempts a staff email notification. The delivery state is stored independently.
   - Both `/enquiry_rate_limits` and `/viewing_holds` deny direct client reads and writes. The callable validates a vehicle and time again before creating an enquiry and setting its hold in one transaction.
   - The public catalogue returns available viewing times only. Declining or deleting a request releases its slot. Confirmation requires the current hold to point to the same request.
   - Only admins can `get`, `list`, `update` (`status` + `updatedAt` only), or `delete` enquiries.
4. **Firebase Storage (`storage.rules`)**:
   - Public read for media folders (`vehicles/{id}/gallery/*`, `vehicles/{id}/sheets/*`, `guides/*`, `sponsors/*`, `branding/*`). Upload only media cleared for public access, including on draft listings.
   - Admin-only upload/delete via `admin_users/{uid}` with image MIME allowlist (`image/webp`, `image/jpeg`, `image/png`) and explicit byte caps.
   - Every uploaded auction sheet and vehicle photo is re-encoded client-side via Canvas to strip GPS and EXIF metadata before upload.

## 2. Adversarial Payloads Blocked

1. **Self-Admin Escalation**: Any signed-in user attempting to create `/admin_users/{uid}` -> `PERMISSION_DENIED`.
2. **Non-Admin Vehicle Create**: Arbitrary authenticated user creating a document in `/vehicles/{id}` -> `PERMISSION_DENIED`.
3. **Unpublished Draft Scraping**: Public visitor attempting `get` or `list` on a vehicle with `published: false` -> `PERMISSION_DENIED`.
4. **Vehicle Shadow Field Injection**: Unexpected key on `/vehicles/{id}` -> `PERMISSION_DENIED` (`hasOnly`).
5. **Vehicle Images Array Overflow**: Submitting 21 images in `vehicle.images` -> `PERMISSION_DENIED` (`size() <= 20`).
6. **Invalid UK VRM Pattern**: Submitting lowercase or script tags in `vrm` -> `PERMISSION_DENIED` (`matches('^[A-Z0-9 ]+$')`).
7. **PII Enquiry Leak (Public Read/List)**: Unauthenticated or non-admin user attempting `get` or `list` on `/enquiries/{id}` -> `PERMISSION_DENIED`.
8. **Direct Public Enquiry Write**: Unauthenticated or non-admin client attempting direct `create` on `/enquiries/{id}` -> `PERMISSION_DENIED`.
9. **Rate Limit Tampering**: Any client attempting read/write on `/enquiry_rate_limits/{key}` -> `PERMISSION_DENIED`.
10. **Enquiry PII Tampering on Update**: Admin update attempting to overwrite `email` or `createdAt` instead of only `['status', 'updatedAt']` -> `PERMISSION_DENIED`.
11. **ID Poisoning & String Overflow**: Path variable `../admin$bad` or 5,000-char `description` -> `PERMISSION_DENIED` (`isValidId` + `.size()`).
