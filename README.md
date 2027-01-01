# London Auto Auctions

This repository contains the buyer catalogue, dealer workspace, Firebase Functions, data rules and tests. It is based on the London-Auto-Auctions-Live source at revision `35b3454`. See [the dealer guide](DEALER-GUIDE.md) for the daily workflow and [the verification record](QA.md) for what was tested locally.

## Preview on your computer

Use Node 24.12 or newer in the Node 24 series and npm for the frontend. The deployed Functions runtime is Node 22. In the extracted project folder run the following commands.

```sh
npm ci
npm run demo
```

Open the local address printed by Vite. The preview uses the eight example lots in the repository. It has six active listings, two sold results and illustrative sale dates. Search, filters, comparison, watchlist, gallery, price estimates and calendar exports work locally. The sample catalogue cannot accept enquiries. Open `/admin` directly in a separate tab for the staff sign-in page. The catalogue has no staff links. Both the Vite servers and Firebase Hosting route `/admin` and its subpages to the separate `admin.html` entry. Other hosts must route these paths before the fallback to `index.html`. There are no shared credentials.

## Build and test

Use Node 22 for the two commands that specify the functions directory, and Node 24 for the root app. A version manager can keep both installed.

```sh
npm --prefix functions ci
npm run lint
npm test
npm run build
npm --prefix functions run build
```

The Functions lockfile keeps the Firebase Admin database compatibility package on a Node 22 compatible release. Recheck dependency runtime requirements whenever updating the lockfile.

The production build writes the static files to `dist` and copies the application shell to `functions/shell.html` for shared vehicle pages. Production needs the Hosting rewrites and both Functions. Serving the production HTML by itself will not supply any listings. For frontend development against an authorised test backend, set `CATALOGUE_API` to its Hosting origin and run `npm run dev:backend`. This proxies catalogue reads. Sign-in, storage and submissions still use the Firebase client configuration.

### Browser checks

In a Python environment with Playwright support, run the following commands. Use `python3` where appropriate. The run uses local assets and writes PNGs to `test-results`.

```sh
python -m pip install -r tests/requirements.txt
python -m playwright install chromium
npm run build:demo
python tests/browser.py
```

### Firestore tests

After building both packages, run the following with Java and a local Firestore emulator JAR. Supply the actual location of the JAR.

```sh
node tests/run-emulator.mjs /path/to/cloud-firestore-emulator.jar
```

The runner starts an empty emulator on loopback port 8902 with this project's Firestore rules. A local HTTP server also uses 8910. Tests use a demo project, synthetic records, an emulated admin identity and an in-memory mail transport. Expected negative cases log denied writes and one simulated mail failure.

## Private staging setup

1. Use a dedicated test project. Review `firebase-applet-config.json`, the Firestore database name in `firebase.json` and `storage.rules`, and the Functions variable `FIRESTORE_DATABASE_ID`. Keep them consistent. The source includes the original project's public browser configuration. No private credentials are supplied.
2. Configure sign-in providers, authorised domains, Cloud Storage and Firestore. Create `admin_users/{uid}` for each authorised operator from a trusted administrator account. Use `active: true` and either `role: "admin"` or `role: "owner"`. Both roles can manage vehicles, pictures, enquiries and site settings. Public sign-in alone does not grant access.
3. Configure Firebase App Check and set `VITE_RECAPTCHA_SITE_KEY` in the local build environment. Keep debug tokens out of production. Test the restricted-use callable with a real client and the required App Check token verification permission. Set the Functions secrets `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` and `ENQUIRY_NOTIFY_TO` using authorised staging addresses. The public contact email and the notification destination are separate.
4. Build the frontend before compiling Functions. Release Hosting, Functions, indexes, Firestore and Storage rules together to the approved staging environment. Verify the London-region `catalogue` and `submitEnquiry` functions, direct vehicle links, sitemap and images. The Hosting config excludes sample photos. Do not deploy the demo build.
5. Have the client approve the content and run through the remaining checks in QA.md before any public release.

## Implementation notes

The public API returns projected fields for all published lots. This supports matching across pages before rendering 12 cards at a time. Stock and general settings allow 30 seconds of shared cache time. Individual vehicle responses are uncached. The enquiry function rechecks current availability inside a Firestore transaction. A large archive will increase public index size and read costs. Measure this against actual inventory before expanding.

The site supports viewing requests and general or lot-specific enquiries. There is no binding online bidding, payment collection or automatic winner selection. The administrator supplies the approved buying process in Site settings.
