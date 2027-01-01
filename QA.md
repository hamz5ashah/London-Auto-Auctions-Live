# Verification record

Local verification on 1 January 2027 against the revised London Auto Auctions code. The comparison baseline is the review of GitHub revision `35b3454`.

## Dealer access update · 2 January 2027

The buyer catalogue and staff workspace now have separate HTML entries. Staff enter through `/admin`. Removing the public footer link is a navigation change. The access checks rely on the signed-in account and its active owner or admin record.

- All 25 automated tests and nine Firestore emulator groups passed. The additional cases cover separate routing, the role rules, an owner updating a draft and picture metadata, denial of self-assigned privileges, and denial of inactive and buyer accounts.
- Chromium checked desktop and mobile public pages, direct sign-in routes, a settings deep link, and return navigation. The staff workspace did not load on signed-out visits.
- In a separate local integration check with simulated identity and image storage, the editor generated a WebP photo and thumbnail. The vehicle draft and photo reference persisted in the Firestore emulator after a reload. Revoking the account removed the workspace and restoring an active admin role restored access.
- Real account sign-in, deployed rewrites and live image storage still need staging verification. No user accounts were created or changed in Firebase.

## Original catalogue results

| Check | Result | Scope |
| --- | --- | --- |
| TypeScript | Passed | Frontend, including unused code checks, and separate Functions compilation |
| Production build | Passed | Node 24.24.0 frontend, Node 22.24.0 Functions, Vite, generated Functions HTML shell |
| Automated tests | 23 of 23 passed | Validation, image sizing, fee logic, Firestore and Storage rule checks, server input, search, availability, time and settings |
| Firestore emulator | 8 groups passed | Local database with the project's rules, emulated staff identity, HTTP catalogue and direct invocation of the enquiry handler |
| Browser journeys | 5 of 5 sizes passed | Chromium, sample stock, Playwright |
| Accessibility scans | 10 of 10 scans with zero reported violations | axe-core on catalogue, vehicle, comparison, calendar and contact, at 390 and 1,440 CSS pixels. Automated coverage only |
| Additional dealer and buyer checks | Passed locally | Dealer inventory, settings save and clear, viewing inbox, slot picker, mobile form submission, reference and inbox receipt |

The browser check of a timed viewing used a local test adapter for authenticated staff and callable transport. It submitted synthetic data to the real handler with local Firestore and intercepted email. The authenticated dealer route in the application requires the configured admin account. Test adapters are excluded from the shipped application.

## Findings from the review

| Finding | Change and evidence |
| --- | --- |
| Public business information | Optional settings, site images, bidding instructions and policy text are editable. A test number was saved in the dealer workspace, displayed on Contact and cleared. Legacy bracketed placeholders are suppressed. |
| Search and navigation | The published index includes records after row 12. Compact and spaced registrations match. Search criteria survive navigation and the browser test checks scroll restoration within 3 pixels. |
| Stock status | Sold and sample lots have no viewing form. The server rechecks availability in a transaction. A simultaneous pair of requests reserved a single slot. Declining released it, and a superseded request could not be confirmed. |
| Price estimate | £52,400 was valid with its listed fees. Blank, zero, below-minimum and fractional input hid the estimate. £20,000 produced £21,194 with the same sample terms. |
| Cookie controls | Accept, reopen, Escape, individual opt-out, save, reload and reject worked at all five widths. |
| Empty states | Sold plus Cat S returned the reset option. Draft and sample data were absent from the public index. An unavailable record returned HTTP 404. |
| Narrow screens | Search, Contact and controls were in reach. Card details wrap independently. The mobile vehicle view presents a single sticky viewing action. |

The Firestore tests also checked visitor isolation, draft withdrawal and restoration, a shared vehicle title and image, sitemap filtering, and persistence of a general enquiry when the staff notification failed. Expected denial logs and the simulated email failure are part of these checks.

## Search visibility

The following values are CSS pixels from the top of the viewport to the search field. Layouts used the repository's sample stock.

| Width | Review | Revised |
| ---: | ---: | ---: |
| 320 | — | 213 |
| 360 | — | 213 |
| 390 | 2,236 | 214 |
| 768 | 1,562 | 246 |
| 1,440 | 1,010 | 273 |

On the 390 × 844 viewport the first listing began at 446 px and the initial cookie notice at 741 px. The production JavaScript entry file measured 84.24 kB gzip compared with about 303 kB previously. This measures the entry file only. Fonts, photos, CSS and additional chunks also affect actual page speed.

## Pending private staging checks

- Use the client's actual branding, locations, sale dates and approved vehicle data. Confirm fee bands, retention policy, privacy copy, terms and who handles follow-up.
- Sign in as an authorised staff member, upload a complete gallery and inspection sheet to Storage and verify App Check, token verification and real staff email delivery with approved test recipients.
- Test the hosted vehicle URLs, redirects, cache behaviour, social previews and a cold load over mobile data. Check the buyer journey and keyboard focus on physical iPhone Safari and Android Chrome.
- Verify real auction instructions with the client. The site currently takes enquiries and appointment requests. Binding bids and checkout are outside the reviewed scope.

No remote release, real customer email or production database write was performed.
