# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Start dev server with Turbopack
npm run build        # Production build
npm run lint         # ESLint
npm run typecheck    # tsc --noEmit
npm run format       # Prettier (writes in place)
npm run format:check # Prettier (verify only, for CI)
npm test             # Jest (all tests)
npm run test:watch   # Jest watch mode
npm run test:machine # Run only machine-step tests
npm run test:coverage # Jest with coverage report
npm run test:ci      # Jest in CI mode with coverage
```

Run a single test file: `npx jest src/components/order/steps/__tests__/SomeTest.test.tsx`

`.github/workflows/ci.yml` runs `typecheck`, `lint`, `format:check`, `test:ci` and `build` on every push and PR to `main`. The build step is what gates static generation — 68 pages are prerendered, and a page that throws during prerender is a red deploy the other four gates all report green. That figure is the **CI** count, with no database: `generateStaticParams` for `/blog/[slug]` and `/[...slug]` returns more against a reachable Mongo, so a local build against production data legitimately prerenders more than 67. It runs with a deliberately unreachable `MONGODB_URI`, because `src/lib/mongodb.ts` throws at import when the variable is absent while the one page that reads the database at build time catches the connection failure. `test:ci` deliberately does **not** pass `--passWithNoTests`, and `jest.config.js` carries `coverageThreshold`s set just under the measured coverage — raise them, do not lower them to get a build out. They had drifted to within 0.12 of a point of actual, which makes the next uncovered helper a red build for a reason unrelated to the change that tripped it; keep a point or two of headroom when you raise them.

Two jest footguns in this repo: importing `jest` from `@jest/globals` defeats SWC's `jest.mock` hoisting, so a `jest.mock("next/navigation", ...)` in such a file silently does nothing — use the global `jest`. And `nanoid` is ESM-only, so `transformIgnorePatterns` must keep transforming it.

Model tests are offline `doc.validate()` with one deliberate exception: `src/models/__tests__/deliveryZonesPersist.test.ts` spins up `mongodb-memory-server` and reads back through the **raw driver**. It has to. Mongoose applies schema defaults on _hydration_, so a document holding no `deliveryZones` reads back through the model as a complete one — every predicate that asks the hydrated document answers "already there" while the stored document holds nothing. bounce-v3 shipped a self-migration built on that assumption; it did nothing, passed its tests, and production ran with an empty field while the API served defaults. The raw collection is the only place that difference is visible. `beforeAll` carries a 120s timeout because the first run on a machine (CI included) downloads a mongod binary. Do not widen the exception: every other model test stays offline.

Tests are co-located in `__tests__/` folders next to the code they cover. Jest is configured via `next/jest` with `jest-environment-jsdom`. The path alias `@/*` resolves to `src/*` (set in both `tsconfig.json` and `jest.config.js`). `npm test` passes `--passWithNoTests`, so a filter that matches nothing exits 0 — check the reported test count, don't trust a green exit alone. `test:machine` and `test:ci` deliberately do not, so a filter that stops matching is a failure rather than a silent pass.

Jest 30 renamed `--testPathPattern` to `--testPathPatterns`. `test:machine` carried the old spelling and so exited 1 without running anything, for as long as it took someone to run it — CI never does.

`npm run typecheck` (`tsc --noEmit`) is the fast type gate. `next.config.ts` sets `typescript.ignoreBuildErrors: false`, so `npm run build` type-checks too — do not flip it back to `true` to get a build out; fix the type.

`npm run lint` calls `eslint .` directly (`next lint` is removed in Next 16). `eslint.config.mjs` must keep its `ignores` entry for `.next/` — without it ESLint walks the build output and reports thousands of bogus errors in minified chunks. It uses eslint-config-next 16's native flat configs; do not reintroduce `FlatCompat`, which throws "Converting circular structure to JSON" against v16.

`react-hooks/set-state-in-effect`, `react-hooks/immutability` and `react-hooks/purity` (new in eslint-plugin-react-hooks 7) are set to **warn**. The triage is done: 24 warnings became 18, and the `purity` and `immutability` classes are gone. Four were genuine and were fixed (`OrderFormTracker` held two values in state that are never rendered; `DateSelectionStep` mirrored the parent's dates and synced them back with an effect; `CreateOrderModal` set `price` unconditionally). Six were an effect calling a `const` fetcher declared below it — the effects moved, they were not suppressed. The one true false positive, `ReviewStep`'s `window.location.href`, carries a targeted disable and the reason.

The remaining warnings are all `set-state-in-effect` and all benign: canonical `mounted` hydration guards, a fetch-on-mount that populates an admin list, `setCurrentPage(1)` on a filter change, and conditionally-mounted form initialisation. **None loops, and there is no in-place state mutation anywhere in the set.** Do not add blanket disables to make the number zero.

The count was 18 at triage and is **24** now — the blog, landing-page and delivery-zone admin screens each added a fetch-on-mount list page of the same benign shape. Treat the number as a ratchet you check against, not a constant: `npm run lint` must stay at 0 errors, and a new warning outside that one pattern is worth reading before it is accepted.

`@typescript-eslint/no-unused-vars` is configured with the underscore convention (`argsIgnorePattern: "^_"`). Next fixes a route handler's signature, so a `POST` that reads nothing from the request still has to declare the parameter — `service-area-seed` names it `_request`. Dropping the parameter instead would break its own test, which types the argument off `Parameters<typeof POST>[0]`.

**Styling is Tailwind 4.** There is no `tailwind.config.ts` — the theme lives in an `@theme` block in `src/app/globals.css`, and `postcss.config.js` loads `@tailwindcss/postcss` (nesting and vendor prefixing are built in, so there is no `autoprefixer`). Add a colour or keyframe by adding a `--color-*` / `--animate-*` custom property there. The dark variant is `@custom-variant dark (&:where(.dark, .dark *))`, matching the class next-themes puts on `<html>`.

`--color-margarita` (#4b7a0a) clears WCAG AA against white (5.14:1) but **not** against `--color-charcoal` (2.46:1). Anywhere the brand green is text or an icon on the dark surface, use `--color-margarita-dark` (#8ec63f, 6.20:1 on charcoal) via `dark:text-margarita-dark`. Never put `text-charcoal` on `bg-margarita` — that fails in both themes. Also: do not drive theme-dependent colour from `@media (prefers-color-scheme)`, because next-themes is class-based; a visitor on a dark OS who explicitly picks Light gets the dark value against a light background, which is what made body text invisible.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript 5 · MongoDB/Mongoose 9 · NextAuth.js v4 · Zod · Tailwind CSS 4

## Architecture

### Routing & Pages

`src/app/` uses the Next.js App Router. Public pages live at the root (`/order`, `/pricing`, `/long-term-lease`, etc.), plus a `/service-area` hub and the `/blog` index (see **Blog** below). The hub exists because the bare path was a 404 and the city pages linked only within their own region, leaving four disconnected islands.

**`src/app/[...slug]/page.tsx` is a root catch-all serving every database-backed landing page**, including the 16 `/service-area/[city]` URLs, which are now `LandingPage` documents rather than a route file (see **Landing Pages** below). Admin pages are under `src/app/admin/` and are protected by the proxy (`src/proxy.ts` — Next 16's rename of the middleware file convention). API routes are split between `src/app/api/v1/` (public) and `src/app/api/admin/` (auth-required). `/api/save-booking` (the public checkout) and `/api/cron/release-holds` sit outside both namespaces at `src/app/api/`.

Two customer-facing verticals share this codebase: **event rentals** (the `/order` wizard, `Rental` model) and **long-term commercial leases** (`/long-term-lease`, an inquiry form only — no payment, `LeaseInquiry` model).

### Multi-Step Order Form

The order flow (`/order`) is a single client component `src/components/order/OrderForm.tsx` that manages a 5-step wizard: date → machine → details → extras → review. Each step is lazy-loaded via `next/dynamic`. Form state is persisted to `localStorage` under key `satx-ritas-order-draft` so drafts survive page reloads. The draft carries a `version`; a mismatch discards it rather than merging. **Validate every field you restore** — `machineType` and both selection arrays reach `calculatePrice`, which _throws_ rather than defaulting, from inside a `useState` initialiser. An unchecked value took the whole order page into the error boundary, and "Try again" re-read the same draft, so it was unrecoverable without the visitor clearing localStorage. The `?machine=` query param is validated for the same reason. On mount, the form fetches `/api/v1/settings` to get dynamic overrides (mixer options, delivery window hours, pricing). The `StepProps` interface in `src/components/order/types.ts` is the contract between the parent form and each step component.

### Pricing

The single source of truth for all order totals is `computeOrderTotal()` in `src/components/order/utils.ts`. It wraps `calculatePrice()` from `src/lib/pricing.ts` and adds multi-day, extras, and discount logic:

- `perDayRate = basePrice + mixerPrice`
- `rentalDays = calculateRentalDays(rentalDate, returnDate)` — a `Math.max(1, …)` clamp over `spanInDays()` from `src/lib/dates.ts`, which diffs **UTC** calendar dates. Do not reintroduce a millisecond diff of local-midnight `Date`s: a DST fall-back day is 25 hours, which billed one night as two. There is one implementation now; it used to exist twice, with the comment recording that bug on only one copy.
- `subtotal = perDayRate × rentalDays + deliveryFee + extrasTotal + specificTimeCharge` (machine rate is per-day; `deliveryFee` is a **flat base fee plus the destination ZIP's distance surcharge**, resolved once by `deliveryChargeFor()` — see **Delivery Zones** below; each extra is per-day unless its catalog entry says `pricingType: "flat"`)
- `specificTimeCharge = resolveSpecificTimeCharge()` (`src/lib/specific-time-charge.ts`, ported from bounce-v3) — `Settings.fees.specificDeliveryTimeFee` if the delivery leg is **specific**, plus `specificPickupTimeFee` if the pickup leg is; $25 each by default, flat per leg, never per day. **Every leg carries a required preferred clock time and a stored preference** (`rentalTimePreference` / `returnTimePreference`, `"flexible" | "specific"` — bounce-v3's shape). Flexible is free and means delivery **at or before** the time, pickup **at or after** it; specific is exactly then. There is no "any time" option any more: `rentalDataSchema` refuses `"ANY"` and a missing preference with a 400, and the order draft is at version 2 so a v1 draft carrying `"ANY"` is discarded. **Legacy orders** stored no preference and wrote a flexible leg as `"ANY"`; `legPreference()` is the one reader for them (`"ANY"` ⇒ flexible, clock time ⇒ specific — how they were sold), so they price and display unchanged. The charge is recomputed from the preferences, never stored. It sits inside `subtotal` (so it is marked up and taxed, as in bounce-v3) and **outside `rentalSubtotal`**, like the distance surcharge. **Every `computeOrderTotal` caller must pass `rentalTimePreference`/`returnTimePreference`** (and the times, for legacy derivation). They are required keys on `PricedOrder`, but the server callers build their input with `as PricedOrder`, which a missing key survives — the server routes once hand-picked their fields without the times and billed $0 for a leg the browser quoted at $25. Flipping a preference is a pricing edit on the admin `PUT`. The admin modals use `OrderTimeField` (a required time plus a Flexible/Specific radio; a legacy `"ANY"` shows an empty required input so the office names a real time on the next edit); the partner payload sends the charge in `totals.specificTimeCharge` and inside bounce's `subtotal`
- `serviceDiscountAmount = subtotal × discountRate` — **retired**. No UI sets it and no server route accepts it from a request body; the field survives only for legacy bookings.
- `discountedSubtotal = subtotal − serviceDiscountAmount`

- `processingFee = discountedSubtotal × processingFeeRate`
- `salesTax = (discountedSubtotal + processingFee) × salesTaxRate` — the processing fee is a taxable line item, matching the QuickBooks invoice
- `finalTotal = discountedSubtotal + processingFee + salesTax`

Every money figure goes through `roundCurrency()` — defined in `src/lib/money.ts` and re-exported from `utils.ts` — not `Number(x.toFixed(2))`. It lives in its own module because `lib/delivery/deliveryCharge.ts` needs it and cannot import `utils.ts` without a cycle; a second copy of a money function is the shape `calculateRentalDays` was in when one of its two copies carried the DST bug and the other did not. `toFixed` rounds the _binary_ double, so a value that is an exact half-cent in decimal rounds down: a 489.50 subtotal produced a 14.68 processing fee against the invoice's 14.69, and the error cascaded into `salesTax` and `finalTotal`. QuickBooks rounds decimal half-up; so does this.

Extras prices always come from `buildExtrasCatalog()` in `src/lib/extras-catalog.ts` (the static items in `types.ts` plus one `mixer-*` entry per flavour). Mixer entries are enumerated from `Settings.mixers` when overrides are passed, so a flavour an admin adds in `/admin/settings` is a real, purchasable add-on; enumerating only the static four made those cards price at $0 and then fail checkout with a 400. Tank mixers work the same way: `buildMixerCatalog()`/`resolveSelectedMixers()` resolve `selectedMixers` against `mixerDetails` ∪ `Settings.mixers`, and `mixerIdSchema` in `validation.ts` only checks that an id is well-formed. Pinning the schema to the original four flavours meant a flavour an admin added rendered a selectable tank card and then 400'd at checkout. `computeOrderTotal` looks each `selectedExtras[].id` up in the catalog and **ignores any `price`/`pricingType` on the item itself** — those may have arrived in a request body. Any UI that renders extras line items must use the same catalog, or the lines will not sum to the total.

Default constants: base delivery fee $20 (`DEFAULT_BASE_DELIVERY_FEE`, and the legacy flat `fees.deliveryFee` that answers when no `deliveryZones` exist at all), sales tax 8.25%, processing 3%. Base machine prices come from `src/lib/rental-data.ts`. The `PricingOverrides` type in `src/lib/pricing.ts` and `SettingsOverrides` in `utils.ts` allow the admin `Settings` document to override any of these at runtime.

### Availability & Inventory

`isMachineAvailable()` in `src/lib/inventory.ts` is the single source of truth for "can this machine be booked". `GET /api/v1/availability?machineType=&date=&returnDate=` is a thin validating wrapper over it (`returnDate` optional, defaults to `date`). **`capacity` is derived from `machineType` via `MACHINE_CAPACITY`, never read from the query** — the overlap count filters by capacity while inventory is keyed off machineType alone, so a mismatched pair matched no rentals and reported a full date as available. The param is still accepted and ignored for older clients. The algorithm:

1. Expand `[rentalDate, returnDate]` into every `YYYY-MM-DD` day in range.
2. Reject if any day falls in a `BlackoutDate` range (`isDateBlackedOut`).
3. Look up the per-type unit count via `getMachineInventory()` — reads `Settings.machines[type].inventory`; reject outright if `0`.
4. Count overlapping `Rental` docs **per day** — `confirmed`, `in-progress` and `pending_payment` always count; `pending` counts only while newer than `STALE_HOLD_MINUTES`. Reject if any single day has `booked >= inventory`.

So a machine type is bookable while units remain, not simply because one rental exists. `DEFAULT_INVENTORY` in `inventory.ts` matches the `Settings` schema defaults (`single: 3, double: 3, triple: 2, quad: 1`) and applies only when no Settings document or configured value exists — keep the two in sync.

**The machine catalogue is `machinePackages` in `src/lib/rental-data.ts`: single (15L, 1 mixer), double (30L, 2), triple (45L, 3), quad (60L, 4, added 2026-11-03).** Tank count, capacity and the list of types are read from it — `maxMixersFor`, `capacityFor`, `MACHINE_TYPES`, `machineShortLabel` — by the zod schema, the `Rental` validator, the order form, the review step, the confirmation email and the admin modals. Those used to be `single ? 1 : double ? 2 : 3` ternaries that silently capped any new machine at three mixers. A new machine still needs its own `Settings.machines.<type>` key (schema, interface, zod `settingsUpdateSchema`, the admin settings page, `DEFAULT_INVENTORY`), a `MACHINE_LABELS` entry in `src/lib/partner/payload.ts`, and a matching `PARTNER_MACHINE_NAMES` sku in bounce-v3. The quad's photo is the triple's until one of its own is added.

`isMachineAvailable` accepts an `excludeRentalId` option so a booking is not blocked by its own hold, and an `ignoreCreatedFrom` option that makes the post-write recheck asymmetric. `/api/save-booking` passes both to re-check after the write and roll back on oversell, which closes the check-then-write race on the last unit. The recheck must stay asymmetric: when it was symmetric, two racers for the last unit each saw the other and each rolled itself back, rejecting both customers and selling nothing.

A third option, `tieBreakId`, settles the same-millisecond case. `createdAt` comes from `default: Date.now`, so two requests constructed in the same tick each fell outside the other's `$lt` cutoff and both survived, putting inventory one over. The id comparison decides which of the two counts as having been there first.

**Only `pending` expires.** `releaseStaleHolds()` cancels `pending` holds older than `STALE_HOLD_MINUTES` (120); it runs from the `/api/cron/release-holds` Vercel cron (see `vercel.json`, guarded by `PAYPAL_WEBHOOK_ID                                  (the webhook's id from the PayPal
                                                    dashboard, what its signature is
                                                    verified against. Unset ships the
                                                    webhook dark. Injected at deploy
                                                    time like the rest, so a change
                                                    needs a redeploy.)
CRON_SECRET`) and again at the top of `/api/save-booking` as a safety net. `pending_payment` is the status a _submitted_ booking carries — the customer has a confirmation email and is invoiced out of band — and nothing promotes it to `confirmed` except a manual admin edit. Reaping it cancelled every real booking two hours after it was placed and put the machine back on sale. Do not add it back to either the reaper or the query-time cutoff.

**`pending` now means exactly one thing: a PayPal window is open.** It is
written only by `POST /api/v1/paypal/create-order`, so `STALE_HOLD_MINUTES` has
stopped being a generic knob and _is_ the payment window — a buyer who opens
PayPal and walks away holds a unit for two hours. That is deliberate, and it is
why the PayPal hold is not written as `pending_payment`: that status is never
reaped, so an abandoned checkout would park a unit forever. The cron is
`0 9 * * *` — **daily**, not hourly — but availability is correct regardless,
because the cutoff is applied inside `isMachineAvailable`'s own query. What
lingers is the _stored_ status, so `OrdersTable` hides expired unpaid `pending`
rows by default rather than filling the admin list with abandoned carts and
their customer PII.

`MachineStep.tsx` checks every machine type (`MACHINE_TYPES`) **in parallel** on mount so every card shows live availability, greys out unavailable ones, and auto-switches the selection to another available type (priority `triple > double > single > quad` — the quad is last so an automatic switch never moves a customer up to the dearest machine) when the current pick is unavailable. `useAvailabilityCheck` (`src/hooks/useAvailabilityCheck.ts`) wraps the single-type fetch.

Admins manage blackout date ranges via `/admin/blackout-dates` → `GET/POST /api/admin/blackout-dates` and `DELETE /api/admin/blackout-dates/[id]`.

### Delivery Zones

**`Settings.deliveryZones.customFees` is the only price and the only definition
of the service area.** A ZIP absent from that map is not delivered to — a
different state from a fee of `$0`, and collapsing the two is how a ZIP nobody
priced reads as free delivery. `insideZips`/`outsideZips` are **geography only**
— a label and a colour on the admin map — and imply no price. The order minimum
is **derived** from the ZIP's fee band (`tierMinimums`), never stored per ZIP.

The model, the admin map and most of `src/lib/delivery/` were ported from
bounce-v3, which delivers out of the same depot; `docs/delivery-zones-port.md`
is the full write-up, including the two deliberate departures.

**Delivery is two terms, summed in exactly one place**, `deliveryChargeFor()` in
`src/lib/delivery/deliveryCharge.ts`:

- the **distance surcharge** — the ZIP's own `customFees` figure. Prices how far
  the truck drives;
- the **base delivery fee** — `Settings.deliveryZones.baseFee`, `$20`. Prices
  the truck, the two people and the round trip, which every order buys.

The second term exists because the fee table was copied wholesale from
bounce-v3's production document (`src/lib/delivery/zone-snapshot.json`), and
**25 of its 94 ZIPs are priced at `$0`** — all of central San Antonio. There a
`$0` is the absence of a _surcharge_, survivable because bounce-v3 charges its
own flat fee, waived only when the cart holds an inflatable. Copied here without
that term it meant a machine to Alamo Heights bought a truck, two people and a
round trip for nothing, having charged a flat `$20` for the same trip the day
before. bounce-v3 reached the same conclusion about its own table and added the
field in `72fcdb813` — 28 minutes after this snapshot was taken.

**There is no waiver, deliberately.** This business rents frozen drink machines
and nothing else, so in bounce-v3's terms every order it takes is the
no-inflatable case that always pays. Do not port `cartWaivesBaseFee`; nothing
could ever satisfy it.

`baseFee` is a schema default and is **not seeded and not self-migrated**,
unlike `tierMinimums`: that ladder is a per-band policy decision and had to
exist in the stored document, while this is one scalar whose default _is_ the
policy. A document that has never carried it reads the current price. `0` is a
legal, stored value and means "charge distance alone" — distinct from absent.

With **no `deliveryZones` at all** there is no ZIP table and no stored base fee,
so the legacy flat `fees.deliveryFee` answers alone. Adding a base term on top of
it there would bill `$40` for a trip nobody repriced.

Read paths all funnel through `resolveZipFee()` (`src/lib/delivery/zones.ts`).
`getDeliveryFee()` answers `0` for an unpriced ZIP and **is not the gate** — it
only keeps a `NaN` out of a total. The gates are `isServicedZipCode()`
(`src/components/order/utils.ts`, the browser) and `resolveDeliveryFee()`
(`src/lib/delivery/resolveDeliveryFee.ts`, the server, a 400). The admin order
routes are exempt — the office quotes by phone — and that exemption is the
route's identity, never a body field. `isBexarCountyZipCode` is **gone**: priced
is serviced, and the old name claimed a county the copy no longer claims.

**Writes go through `PATCH /api/admin/settings`, five narrow verbs**, never a
resent subtree: `setCustomZipFee`, `removeCustomZipFee` (which **deletes the
key rather than writing 0**), `updateZipLists`, `updateTierMinimums` (merged)
and `updateBaseFee`. An admin page that priced one ZIP by resending the whole
map had to rebuild every entry from whatever the browser had loaded, and
reverted every fee written since that page load — bounce-v3 lost a verified
production seed that way. `PUT` writes `deliveryZones` one **dotted path** at a
time for the same reason and excludes it from `EDITABLE_SETTINGS_FIELDS`;
`$set: { deliveryZones: {...} }` would replace the whole subtree, and the fee
map is the service area, so that is the whole business, silently.

`getPublicSettings()` returns `deliveryZones` **whole**, so a term added to the
charge reaches every browser consumer without a second edit. Do not start
picking fields out of it: bounce-v3 did, and its `baseFee` reaches the server
but not the review screen, where the price guard cannot catch the difference.
`toObject({ flattenMaps: true })` is load-bearing — `JSON.stringify` renders a
Mongoose `Map` as `{}`, which would make every ZIP read as unserviced in the
browser while the server prices them correctly.

**Seeding** is `scripts/delivery/seed-zip-fees.mjs` (`npm run seed-zip-fees`),
raw driver on purpose — Mongoose applies defaults on _hydration_, so a hydrated
read reports a complete document over an empty stored field. It is insert-only
by default, so a routine re-run cannot flatten a price retuned in the admin;
`--force` is what applies a changed fee and `--prune-unlisted` is the only
destructive path. **Nothing syncs with bounce-v3** — a fee retuned there does
not reach here, and the snapshot records the date it was read.

That has already cost one reconcile. The snapshot was taken at 17:11 on
2026-09-12; bounce-v3 priced 78052 Lytle, 78054 Macdona, 78069 Somerset and
78150 Randolph AFB by nearest neighbour 37 minutes later, so those four sat at
ritas' previous flat $20 against $100/$50/$100/$25 there — the same depot and
the same drive, quoted two ways. The tables were reconciled on 2026-09-12 and
`defaultZones.test.ts` now pins all seven late arrivals by value. **There is
deliberately no drift guard**: comparing the two tables automatically would
mean reading bounce-v3's production database from this repo. A retune there
reaches here only by hand.

The **order minimum is inert and that is the current state, not a gap.** Every
band in `tierMinimums` ships at `0` and the global fallback
`Settings.fees.minOrderAmount` also defaults to `0`, so no cart is refused for
being too small. The fallback is editable in Fees & Rates on `/admin/settings`
(it was not, until 2026-09-12 — Zod stripped it from every body). Enforcement
lives only in `POST /api/save-booking`; `ReviewStep` has no check, so the first
floor anybody sets will be discovered at submit rather than on the review
screen. Add the browser-side block then, not before — it is dead UI at zero.

### Landing Pages

Admin-authored pages at arbitrary paths, served by the root catch-all
`src/app/[...slug]/page.tsx`. The 16 `/service-area/[city]` pages are seeded
instances of this; `src/app/service-area/[city]/page.tsx` **was deleted**,
because Next matches `[city]` before `[...slug]` and leaving it in place made
every seeded row unreachable.

Two models, both with a `Mixed` `sections` array: `LandingPage`
(`src/models/landingPage.ts`, keyed by `path`) and `SharedBlock`
(`src/models/sharedBlock.ts`, keyed by `slug`) — a run of sections written once
and inserted into many pages by `{ kind: "blockRef", blockSlug }`.

`src/lib/landing.ts` is the **zod-free, mongoose-free** shared module, the same
split `blog.ts` makes: the section types, the path helpers, `resolveSections`
and `defaultSection`, imported by the client editor _and_ the models _and_
`validation.ts`. It reuses `SLUG_PATTERN`/`slugify` from `blog.ts` rather than
declaring a second slug regex.

**Because `sections` is `Mixed`, the zod union in `validation.ts` is the only
real validation on it** — mongoose neither casts nor deep-validates it, and
`runValidators` on a query update runs path validators only, the same trap
documented on `settingsUpdateSchema`. Every writer goes through
`landingPageCreateSchema`, the seeder included. Writes replace the **whole**
array with `$set`, never a positional update. The models carry a shallow
`sectionShapeError` net for anything that reaches a document another way.

Recursion is impossible by construction, not by a depth limit: there are two
unions, `contentSectionSchema` (no `blockRef`) and `pageSectionSchema`. A block
validates against the former, so a cycle cannot be expressed.

Two section kinds deliberately store **no content**. `pricingCards` resolves
machine prices from `Settings` at render, and `nearbyAreas` computes its link
mesh from `SERVICE_AREAS` via `nearbyServiceAreas(slug)`. Flattening either
into stored JSON would freeze prices into the database and stop a newly added
area from joining the other pages' mesh.

**Reserved paths.** `isReservedPath()` refuses a write at a path a real route
owns — it would save and then never render. `service-area` is exact-reserved
(the hub owns it) but _not_ prefix-reserved, which is what lets the 16 city
pages live below it. Path validity is checked structurally, `SLUG_PATTERN` per
segment, which rejects dots for free — so `/og-image.jpg` can never be a
landing path and `public/` needs no entry.
`src/lib/__tests__/reserved-paths.test.ts` walks `src/app/` and fails if a
route exists the list does not cover. **That test, not the list, is what keeps
this honest when someone adds a route.**

**Seeding.** `POST /api/admin/service-area-seed`, driven by a button on
`/admin/landing-pages`. It upserts with **`$setOnInsert`, never `$set`**, so
re-running can never overwrite an admin's edits. It sits in its own namespace
on purpose: as a `landing-pages/seed/` child it would win precedence over the
`[...path]` catch-all and make a landing page at `/seed` unaddressable.

**The `SERVICE_AREAS` invariant has weakened, and this is the biggest cost of
the feature.** Adding an area to `src/lib/service-areas.ts` still gives it a
homepage link, a hub entry, a `generateStaticParams` entry and a sitemap entry
— but no longer a page, because the page lives in Mongo. **The new ritual is:
add the area, then click "Seed" on `/admin/landing-pages`.** CI cannot catch
the drift (it has no database), so the admin page renders a banner listing any
area with no page yet.

Two mitigations make the gap survivable. `generateStaticParams` unions the
database paths with `SERVICE_AREAS`, so a CI build against an unreachable Mongo
still prerenders all 16. And `getPublishedPageByPathSafe` falls back to
`serviceAreaFallbackPage()` in two cases: the read **threw**, or a service-area
path has **no stored document at all**. It does _not_ fall back when a document
exists but is not published — that is a deliberate unpublish, and resurrecting
it would make taking a page down impossible. `src/lib/service-area-page.ts`
builds both the seed and the fallback from one function, so they cannot drift.

`sitemap.ts` lists the published paths plus any service-area path with no
stored document, so it advertises exactly what returns 200. **It carries
`export const revalidate = 3600` and must keep it** — see **Sitemap** below.

**Draft preview** is `src/app/admin/preview/[...slug]/page.tsx`,
`dynamic = "force-dynamic"`, rendering the same `SectionRenderer`. It is under
`/admin/*` so the proxy authenticates it, `robots.ts` disallows it and
`AnalyticsGate` keeps GA4 off it. A `?preview=` param on the public route was
rejected: reading `searchParams` opts the route out of static rendering for
_every_ visitor.

Rich text is authored HTML rendered with `dangerouslySetInnerHTML`, the same
trust model as the blog — `hasDangerousHtml` is defense-in-depth, not a
sanitizer, and the control that matters is the admin session.

A root catch-all means every unrouted request could reach the database, so the
path-shape and reserved checks run **before** any I/O; a crawler probing
`/wp-login.php` costs no round trip. `SectionRenderer` returns `null` for a
kind it does not know, so a document written by a newer deploy cannot take a
page into the error boundary. Admin writes call `revalidatePath` through
`src/lib/landing-revalidate.ts`, always caught — it runs after the write has
committed, and a cache-API throw must not turn a successful save into a 500.

**A path rename does not redirect the old URL.** Same gap the blog has.

### Blog

Admin-authored posts at `/blog/<slug>`, the pattern the landing pages were
later modelled on. One model, `BlogPost` (`src/models/blogPost.ts`), pinned to
the **`blogposts`** collection explicitly. `createdAt`/`updatedAt` are declared
by hand rather than by `timestamps: true`, so anything writing a document
outside the routes must set both.

`src/lib/blog.ts` is the **zod-free, mongoose-free** shared module — statuses,
the length limits, `SLUG_PATTERN`, `slugify`, `isSafeCoverImagePath`,
`hasDangerousHtml`, and the serialized `BlogPostRecord` shape — imported by the
client editor _and_ the model _and_ `validation.ts`. `src/lib/blog-posts.ts` is
the read side, every query filtered to `status: "published"`, with `…Safe`
variants for prerender. Its `LIST_FIELDS` is `"-__v -body"`, which is why
`/admin/blog` re-fetches a single post before editing it.

**The `pre("save")` hook does not fire on the update path.** It throws
`PUBLISHED_WITHOUT_DATE` when a post is published with no `publishedAt`, but
`PUT` writes through `findOneAndUpdate`, where `runValidators` runs path
validators only — the same trap documented on `settingsUpdateSchema` and the
landing `sections` array. The route compensates by stamping `publishedAt`
itself, and only on the **first** publish
(`src/app/api/admin/blog/[slug]/route.ts:121`), so unpublishing and
republishing keeps the original date. `MODEL_RULE_MESSAGES` exists to map the
hook's plain `Error` to a 400 on the create path, and is effectively dead code
on `PUT` for this reason.

`PUT` treats an empty string as a clear, not a value: the six `CLEARABLE`
fields (`excerpt`, `coverImagePath`, `coverImageAlt`, `seoTitle`,
`seoDescription`, `focusKeyword`) become `$unset` rather than `$set`. The form
always sends all eleven fields, which is what makes that work — and what makes
`blogPostUpdateSchema`'s "no editable fields supplied" refine unreachable from
the UI. Both write routes raise the body cap to `BLOG_BODY_LIMIT` (256 KB),
over `guardAdminWrite`'s 64 KB default, because a long post exceeds it.

**Post bodies are authored HTML rendered with `dangerouslySetInnerHTML`** —
same trust model as the landing pages. `hasDangerousHtml` is defense-in-depth,
not a sanitizer; the control that matters is the admin session. Typography
comes from plain `.blog-body` rules in `src/app/globals.css`, not
`@tailwindcss/typography`, so a new element in a post body may simply be
unstyled rather than broken.

`/blog` and `/blog/[slug]` are both `revalidate = 60`, with
`generateStaticParams` over the published slugs and `dynamicParams` left at its
default — a post published after a deploy renders on demand rather than 404ing.
**No blog route calls `revalidatePath`**, so 60 seconds is the floor on how
fast a publish goes live. `buildArticleJsonLd` emits `BlogPosting`.

**A slug rename does not redirect the old URL.** Same gap the landing pages
have.

Two constraints live only in zod and not on the model: `tags` (max 10, each max
40 chars) and every field's `.trim()`. A write that reaches the collection
another way — a script, a shell — satisfies neither.

**Seed content.** `src/lib/blog-seed.ts` holds the three launch posts as data,
with **no runtime imports at all**, because it is read both through Jest's
`@/*` alias and by a throwaway `node` script that strips types but cannot
resolve that alias. `src/lib/__tests__/blog-seed.test.ts` is the gate: it runs
`blogPostCreateSchema`, the real `BlogPost` validators, `auditPost` and the
pairwise duplicate check offline, and asserts each post scores **100 with
sixteen applicable checks** — the count as well as the score, since a rule that
started reporting `skipped` would hold the score at 100 while measuring less.
Those documents were inserted straight into the production collection with
`$setOnInsert`, so re-running can never overwrite an admin's edit.

### SEO Audit

Two advisory scorers, one shared core. Neither blocks a save, and neither is a
security control — `hasDangerousHtml` remains the only thing that matters on
authored rich text.

- `src/lib/seo-audit.ts` — `auditPost()` for blog posts, plus the primitives
  everything else reuses: the `AuditCheck` / `AuditReport` / `AuditGroup` /
  `AuditSeverity` shapes, every named threshold (`TITLE_MAX`, `DESCRIPTION_MIN`,
  `CONTENT_MIN_WORDS`, `DUPLICATE_SIMILARITY_MAX`, …), the regex HTML
  extractors, `shingles`/`similarity`, and `summariseChecks()`.
- `src/lib/landing-audit.ts` — `auditLandingPage()` and `sectionsToHtml()`.
- `src/components/admin/SeoAuditPanel.tsx` renders either report. It is generic
  over `AuditReport`; the only thing that varies is the optional `checkLabel`
  on its server-check button.

**Both are pure, synchronous, zod-free and mongoose-free**, the same discipline
`blog.ts` and `landing.ts` keep, because the admin editor is a client component
and the audit routes are server-side and both must run the _same_ code. Two
implementations would let the live score and the saved score disagree, which is
worse than having no score at all. For the same reason `summariseChecks()` was
extracted: one score formula, shared — the percentage of non-`skipped` checks
that pass, with `skipped` outside both numerator and denominator.

Each editor derives its report with **`useMemo`, never an effect** — an effect
is a `set-state-in-effect` warning and puts the score a render behind what the
author just typed. Thresholds are exported constants, and the tests assert
boundaries against those constants rather than literals, so a threshold and its
message cannot drift apart. `auditPost({})` and `auditLandingPage({})` both
return the _full_ check list; a check that does not apply reports `skipped` so
the panel never reflows.

**A landing page is sections, not a document.** `sectionsToHtml()` renders a
synthetic approximation so the `seo-audit` extractors work unchanged: a hero
heading becomes the `<h1>` `SectionRenderer` will actually render, every other
section heading an `<h2>`, feature and FAQ items `<h3>`, and each CTA an
anchor. `pricingCards` and `nearbyAreas` contribute their heading and nothing
else — they store no content and resolve at render from `Settings` and
`SERVICE_AREAS`, so counting what they _would_ render would make the score
depend on data the editor does not have. `blockRef` contributes nothing.

The checks that need the other documents live behind one button each:

- `POST /api/admin/blog-audit` → the closest other post by similarity.
- `POST /api/admin/landing-audit` → the closest other page, a `seoTitle` or
  `seoDescription` another page already claims, the published landing paths
  (so an internal link pointing at a 404 is visible), and the published shared
  block slugs (so a `blockRef` to a missing _or draft_ block is caught — either
  renders as nothing, with no error anywhere).

Both are POST, because the compared text is unsaved draft content: too big for
a query string and not something to put in a URL that ends up in logs. Both
return **raw facts only** — every threshold stays in the audit module, so the
editor and any future caller interpret them identically. Both are fired on
demand, not per keystroke.

**Neither route may be nested under the resource it audits.** A static segment
outranks a dynamic one in Next's matcher, so `blog/audit` would shadow
`blog/[slug]` for a post slugged "audit", and `landing-pages/audit` would
shadow the `[...path]` catch-all outright. Hence `blog-audit` and
`landing-audit` as siblings.

Landing-page checks worth knowing about, because each encodes a real trap:

- `meta-description-length` **errors** on empty. `generateMetadata` in
  `src/app/[...slug]/page.tsx` has no excerpt to fall back on, so the page
  silently ships a blank `<meta name="description">` and a blank
  `og:description`.
- `structured-data` **errors** on `schemaType: "FAQPage"` with no `faq`
  section: `buildFaqJsonLd` returns null _and_ no WebPage node is emitted, so
  the page gets no structured data at all. It warns on `Service` with no
  `serviceAreaName` (no `areaServed`) or no `pricingCards` (no `offers`).
- `heading-structure` errors on a second `hero` or an `<h1>` inside rich text —
  both render a second H1.
- `path-quality` errors on a reserved path, which would save and never render.

`focusKeyword` is optional on both `BlogPost` and `LandingPage`, deliberately
unindexed on each: nothing queries it, it is only read back with the document
it belongs to. Blank means the keyword checks report `skipped` rather than
failing.

### Sitemap

`src/app/sitemap.ts` reads blog slugs and landing paths from the database, so
it carries **`export const revalidate = 3600`**. Without it Next classes the
route as fully static, prerenders it once at build and freezes that list: every
post or page published afterwards returns 200 and is simply never advertised.
Nothing fails — no error, no red build, no 404 — the URLs are just absent from
the XML, so the symptom is "Google never found it" weeks later. Three published
blog posts sat unlisted exactly that way before the export was added.

The general rule, and it is the same one the settings-reading pages already
follow: **a route that reads the database at render time must export
`revalidate` or `dynamic`.** `src/app/__tests__/sitemap-revalidate.test.ts`
pins this for `sitemap.ts` and for every DB-backed page — add a new one to the
`DB_BACKED_ROUTES` list there. `src/app/page.tsx` is deliberately exempt: it
reads only `getReviewSummary`, whose `fetch` carries its own `revalidate`.

**Publishing content does not refresh the sitemap immediately.** The blog admin
routes call no `revalidatePath` at all, so a new post appears at `/blog/<slug>`
on the next ISR pass (60s) and in the sitemap within the hour. That is the
intended behaviour; do not add a `revalidatePath` to the sitemap route
expecting it to help, because the path Next caches is `/sitemap.xml`, not the
page you just wrote.

### Long-Term Lease Flow

`/long-term-lease` renders three tiers (`single-15`, `double-30`, `triple-45`) via `LeaseTierCard.tsx`. Baseline tier data lives in `src/lib/lease-data.ts` (`leaseTiers`); `mergeLeaseTiers(overrides)` shallow-merges the admin `Settings.leaseTiers` overrides on top, so pricing/specs are editable at runtime without a deploy. `LeaseInquiryForm.tsx` posts to `POST /api/v1/lease-inquiries` (stored in the `LeaseInquiry` model, `src/models/leaseInquiry.ts`); admins triage them at `/admin/lease-inquiries` → `GET /api/admin/lease-inquiries`, `PATCH/DELETE /api/admin/lease-inquiries/[id]`. `LEASE_BUSINESS_TYPES` and `LEASE_TERMS` in `lease-data.ts` are the form's dropdown sources.

### Database

MongoDB via Mongoose 9. Connection is cached in `src/lib/mongodb.ts` using a global variable to avoid creating new connections on every serverless invocation.

Mongoose 9 middleware takes no `next` callback: a `pre` hook signals completion by returning and failure by **throwing**. Do not reintroduce `function (next)` — it type-errors, and the model's validation would silently never run. `src/models/__tests__/schemas.test.ts` exercises the real schemas offline (`doc.validate()` needs no connection) and is what catches a hook that stops firing. Models live in `src/models/`: `rental.ts`, `thumbprint.ts`, `contact.ts`, `blackout-date.ts`, `settings.ts`, `leaseInquiry.ts`, `blogPost.ts`, `landingPage.ts`, `sharedBlock.ts`. Every model uses the `mongoose.models.X || mongoose.model(...)` guard — keep that pattern or hot reload throws `OverwriteModelError`.

### Authentication (Admin)

NextAuth.js credentials provider with JWT session strategy (no database sessions). Config is in `src/lib/auth.ts`.

`package.json` carries an `overrides` entry pinning `nodemailer` to `^9.0.5`. next-auth v4 depends on a vulnerable range (six advisories, one high) purely for its email provider, which this app does not use — only `CredentialsProvider` is configured. **If an email provider is ever added, drop the override and check next-auth against nodemailer 9 first.** next-auth v5 is still beta and is not a fix for this.
The username comes from `ADMIN_USERNAME`; the password is checked against the bcrypt hash in `ADMIN_PASSWORD_HASH`. **There is no plaintext fallback** — `ADMIN_PASSWORD` was removed because it kept a second copy of the credential in the environment and let a typo'd or dropped hash silently downgrade admin auth to a plaintext compare. Without the hash, admin login is disabled. Both comparisons are constant-time and the credentials callback is IP rate-limited. Auth is enforced in two layers: `src/proxy.ts` uses `getToken()` to reject unauthenticated requests early — it requires both a token and `token.role === "admin"` (page requests redirect to `/admin/login`, API requests return 401) — and individual admin route handlers redundantly call `getServerSession(authOptions)` as defense-in-depth. The proxy also force-redirects HTTP→HTTPS in production via `x-forwarded-proto`, using the host from `SITE_URL` rather than the `Host` header (trusting the header made it an open redirect). Its matcher is scoped to `/admin/*` and `/api/admin/*` — widen it if `PERMANENT_REDIRECTS` ever gains a public-page entry.

### Checkout Flow

**Paying online is optional, and there are two paths.** Both end in the same
`Rental` and the same one confirmation email.

- **Invoice me.** `ReviewStep.tsx` posts to `POST /api/save-booking`, the public
  customer checkout (unauthenticated by design). It persists a `Rental` with
  status `pending_payment` and a nanoid `bookingId`, then notifies. The customer
  is invoiced out of band. Unchanged.
- **Pay now.** PayPal, card (guest checkout) or Pay Later, via
  `@paypal/react-paypal-js` v10 — which targets the PayPal JS SDK **v6**, so
  `PayPalScriptProvider`/`PayPalButtons` do not exist in it and `environment` is
  a required prop. Venmo is disabled by omitting it from `components`, which is
  why no venmo.com origin is in the CSP.

**The whole booking pipeline lives in `src/lib/booking/createBooking.ts`**, not
in the route, because three routes now need it: the zod parse, derived
`capacity`, the settings read, the delivery-window and service-area re-checks,
catalog-resolved extras and mixers, `computeOrderTotal`, the order minimum, the
write, and the asymmetric oversell recheck with its compensating delete.
`src/lib/booking/notify.ts` is the Twilio + Resend half, with a three-way
paid / clearing / unpaid copy branch. `src/app/api/save-booking/__tests__/route.test.ts` passing
**unchanged** is what proves that extraction was inert — treat any edit it needs
as evidence the behaviour moved, not as a test to fix.

The three PayPal routes, all under `src/app/api/v1/paypal/`:

- **`create-order`** writes the hold as **`status: "pending"`** (see
  **Availability** above) and opens a PayPal order for the server-side total.
  It sends **no notification** — nothing has been paid yet. If PayPal throws
  after the write, it deletes the booking it just inserted; a hold PayPal never
  learned about is unreachable by capture and sits on a unit for two hours.

  **A credential PayPal refuses is a 503, not a 502.** A PayPal `401`/`403`
  fails identically on every retry, so the generic "We could not start the
  payment. Please try again." was advice that could never come true; that
  branch now answers the same 503 and the same "book now and we will invoice
  you" copy as the unconfigured case, which is the same fact found one layer
  later. Both use the `PAYMENT_UNAVAILABLE` constant so they cannot diverge,
  and the auth branch logs a `PAYPAL_AUTH_FAILED` marker.

  Both PayPal routes log a failure through **`payPalErrorDetail()`**
  (`status`, `issue`, `debug_id`, never the response body). `safeErrorSummary`
  alone reduces a `PayPalError` to `{ name: 'PayPalError' }` — which says only
  that PayPal said no, and is the whole of what production recorded when
  checkout first failed there. That is why a real outage had to be chased
  through the credentials instead of read out of the log.

  `warnOnClientIdMismatch()` is the cheap companion check: one PayPal app has
  one client id, but `NEXT_PUBLIC_PAYPAL_CLIENT_ID` is inlined at **build**
  time while the server pair is read per request, so the two can diverge
  across a deploy and fail every call with a 401 while the buttons still
  render. It logs lengths, never values, and is a **warning and never a gate**.

  **`vercel env pull` cannot verify any of this.** A variable flagged
  _Sensitive_ comes back as the literal string `[ENCRYPTED]` — 11 characters,
  identical for every such variable. Six of this project's production
  variables read that way, `ADMIN_PASSWORD_HASH` and `CRON_SECRET` among them.
  Authenticating to PayPal with that placeholder returns a perfectly genuine
  `401 invalid_client`, which is a fact about the placeholder and not about
  the stored credential. A pulled value equal to `[ENCRYPTED]` is **no
  evidence at all**; the only honest check is the error PayPal returns to the
  deployed route.

- **`capture-order`** takes `{ orderId }` and **never an amount**. Before any
  PayPal call it refuses an already-paid booking (idempotent, returns the same
  `bookingId`), a `cancelled` one, and an expired hold whose machine has since
  gone — refusing beforehand is far better than capturing and owing a refund
  against "all sales are final". It then verifies the captured value _and_
  currency against the **stored** `rental.price`, never a recompute, and claims
  the booking with a conditional `findOneAndUpdate` so two concurrent approvals
  send one email. `ORDER_ALREADY_CAPTURED` and a timeout are both resolved by
  reading the order back, never by re-POSTing a capture.

  **A funding source that says no is a 402, not a failure.** PayPal reports a
  decline two ways — a `201` whose capture status is `DECLINED`/`FAILED`, and a
  `422` carrying `INSTRUMENT_DECLINED`, `TRANSACTION_REFUSED` or
  `PAYER_ACTION_REQUIRED`. Only the first was handled, so the second fell to
  the generic 502 and told a buyer whose card had bounced to phone us while
  nothing had been charged and a second card was in their hand. Both shapes are
  handled now, neither writes anything, and the hold stays `pending` so a retry
  reprices it through `reuseBookingId` rather than taking another unit.

  **A capture is not automatically a settled one.** `settled` is
  `COMPLETED && amountMatches`; a `PENDING` capture (eCheck, risk review) or a
  figure that disagrees with the stored price parks the booking at
  `pending_payment`. That branch used to notify **nobody** — no email, no
  operator SMS, only a `console.error` — while the browser read the bare 200 as
  a win, fired the GA4 `purchase` and Ads conversion at the full cart total and
  sent the customer to `/success?paid=1`, which promises "no balance on
  delivery". The route now notifies on **both** branches (`settled` picks the
  copy), stores what PayPal actually took rather than `rental.price`, and
  returns `{ bookingId, settled, amount }`. `ReviewStep` passes those through
  to `buildSuccessUrl`, which flags the third state as `clearing=1`, and
  reports the captured amount as the conversion value. **Nothing promotes a
  `PENDING` capture to `confirmed`** from this route — that is the webhook's
  job, below.

- **`release-hold`** hands the machine back on cancel. Keyed on the unguessable
  `paypalOrderId` and filtered to an unpaid `pending` row, so it can never
  delete someone else's booking.
- **`webhook`** is PayPal's side of the conversation, and the only channel that
  works when the buyer's browser is gone. See **The webhook** below.

**One cart, one hold.** `createOrder` fires on every button click and there are
three buttons, so the browser keeps the `bookingId` and sends it as
`reuseBookingId`; the server reprices that document instead of inserting a
second. The booking id deliberately outlives a successful release, so a release
that did not land still cannot cost the buyer a second unit. Without this, two
abandons lock a customer out of their own date — there are only two triples.

`src/lib/paypal/client.ts` is four endpoints over `fetch`, no SDK
(`@paypal/checkout-server-sdk` is deprecated). `PAYPAL_API_BASE` is **live and
hard-coded**, exported so a developer can point one line at sandbox locally;
there is no env switch that could reach production. Token cached in module
scope with a 60s skew and a clear-and-retry-once on 401. Orders carry
`custom_id` and **not** `invoice_id` — a reused hold would hit
`DUPLICATE_INVOICE_ID` — plus `shipping_preference: "NO_SHIPPING"` and
`user_action: "PAY_NOW"`. Log the `debug_id`, never the response body, which
can echo payer identifiers.

### The webhook

`POST /api/v1/paypal/webhook` closes the two gaps only PayPal can report: an
approval whose capture call never arrived because the browser died, and an
eCheck or risk-reviewed capture that settles days later. Neither has any other
channel.

**The signature check is the entire authentication.** The route is public and
PayPal carries no secret of ours, so `verifyWebhookSignature()` runs before any
read, capture or write — anything claiming a payment settled is hostile until
PayPal confirms it sent the message. `PAYPAL_WEBHOOK_ID` unset ships it dark
(503, so PayPal retries once configured).

**A verification that throws is not a verification that says no**, and
conflating them silently discards real paid-order notifications during a
credential blip. `verifyWebhookSignature` returns `false` only for an explicit
non-`SUCCESS` status; a transport failure throws, and the route answers 503 so
PayPal redelivers. A missing transmission header is a refusal without a round
trip.

Four event types; everything else is logged and answered **200**, because
PayPal retries a non-2xx for days and a type we will never handle is not a
failure:

- **`CHECKOUT.ORDER.APPROVED`** → `capturePayPalBooking()`, the same function
  the customer-facing route calls, so every pre-flight refusal applies. The one
  that matters: an expired hold whose machine has since gone is **not**
  captured, or the webhook takes money for a unit already sold to someone else.
- **`PAYMENT.CAPTURE.COMPLETED`** → the eCheck promotion, via
  `settleCapturedBooking()`. It must **not** capture again — the money was
  taken when the capture was made — which is why that half is separable. The
  **stored price** is still what the amount is checked against.
- **`PAYMENT.CAPTURE.DENIED`** → no money arrived: `payment.status: "failed"`,
  the rental `cancelled` so the unit goes back on sale, an operator SMS, **and
  a customer email**. They are holding an email that says the payment is
  clearing; taking their date away in silence is the worse failure.
- **`PAYMENT.CAPTURE.REFUNDED`** → **recorded, never acted on.**
  `payment.status: "refunded"` and an operator SMS, with `status` deliberately
  untouched: a partial refund, or a goodwill gesture on a rental still going
  ahead, must not put the machine back on sale behind the operator's back.
  Issuing a refund is still dashboard-only.

**Idempotency has no event store, deliberately.** Every path is filtered on the
status it expects to find — the already-paid early return absorbs a repeated
`APPROVED`, and the conditional claim (`"payment.status": { $ne: "completed" }`)
absorbs a repeated `COMPLETED` — so a redelivery matches nothing and notifies
nobody twice. A processed-event collection would be a second source of truth
for a question the claim already answers.

**`src/lib/booking/capturePayPalBooking.ts` owns the whole capture pipeline**,
extracted from the route the same way `createBooking` was extracted from
`/api/save-booking`, because the webhook needs identical answers to "should we
take this money". It returns a discriminated result and never a
`NextResponse`. `capture-order/__tests__/route.test.ts` passing **unchanged**
is what proves that extraction was inert — treat any edit it needs as evidence
the behaviour moved. `PAYPAL_CAPTURE_ORPHANED` is logged inside
`settleCapturedBooking`, the only scope that knows a capture happened.

`/api/save-booking` never trusts the request body for money:

- The body is parsed by `rentalDataSchema` (`src/lib/validation.ts`); unknown fields are stripped.
- `capacity` is **derived** from `machineType`, never read from the request.
- `selectedExtras` is re-resolved through `resolveSelectedExtras()` (`src/lib/extras-catalog.ts`); only `id` and `quantity` are honoured, prices come from the catalog, and unknown ids are a 400.
- `price` and `payment.amount` are both set from the server-side `computeOrderTotal`.
- `isServiceDiscount` is hard-coded `false`.

The admin order routes (`POST /api/admin/orders`, `PUT /api/admin/orders/[id]`) enforce the same invariants: an explicit field whitelist, `capacity` derived from `machineType`, extras re-resolved through the catalog, and `price` recomputed by `computeOrderTotal`. Both re-check `isMachineAvailable` before writing: `POST` on create, and `PUT` (with `excludeRentalId`) whenever an edit moves the machine type or the dates **or revives a cancelled order** — `PUT { status: "confirmed" }` on a cancelled booking put a unit back onto a date that may have filled up in the meantime. Neither route accepts `capacity` or `price` from the body, and both re-resolve `selectedMixers` through `resolveSelectedMixers`.

**`PUT` reprices only when the edit touches a pricing input** (`machineType`, `selectedMixers`, `selectedExtras`, `rentalDate`, `returnDate`). It used to recompute unconditionally, so `PUT { status }` from `OrdersTable`'s status control — or `PUT { payment }` from its payment-status control, which is the same request shape — repriced a months-old order at _today's_ `Settings`. Marking a payment collected was the precise action that rewrote the collected amount, leaving the stored total disagreeing with the confirmation email and the QuickBooks invoice. Historical orders keep the price they were sold at. When it _is_ a pricing edit, `payment.amount` follows the recomputed `price`; when it is not, a `payment` object in the body is pinned to the stored price rather than the client's cached amount. Do not restore the unconditional recompute to "keep things in sync" — that is the bug.

`PUT` also validates `rentalDate`/`returnDate` and their ordering and span, which `POST` always did and it did not. An inverted range made `eachDayInRange` return `[]`, so `isMachineAvailable` skipped both of its loops and reported available regardless of blackouts, and `Math.max(1, negative span)` repriced a multi-day rental as one day — while the stored document could no longer satisfy the overlap query, silently removing its unit from inventory accounting.

Unknown extra/mixer ids are rejected **only when the caller sent them**. `merged` falls back to the stored order, so resolving it against the _current_ catalog used to 400 on an id an admin had since deleted from `Settings` — locking that order out of every edit, cancellation included, while it went on holding its unit.

Model validators that need `machineType` must read it via `machineTypeInContext(this)` (`src/models/rental.ts`). Under `findByIdAndUpdate(..., { runValidators: true })` Mongoose binds `this` to the Query, not the document, so reading `this.machineType` directly is always `undefined` — that is what made every admin order edit fail validation and return a 500.

Server-side "is this date in the past" checks go through `todayLocalIso()` in `src/lib/dates.ts` (re-exported from `validation.ts`), which resolves the date in `America/Chicago`. Vercel functions run UTC; reading the server clock's local date rejected same-day bookings every evening after 19:00 Central.

`src/lib/dates.ts` is the **zod-free** module both the browser and the server import: `todayLocalIso`, `spanInDays`, and the `EMAIL_PATTERN` / `PHONE_PATTERN` / `ZIP_PATTERN` field regexes. Do not import zod into it — that is what would put every request schema into the order-form bundle. The client's `validateEmail` / `validatePhone` / `validateZipCode` in `components/order/utils.ts` and the zod schemas in `validation.ts` share these constants, so a value cannot clear all five wizard steps and then 400 at checkout. It could: the client's old email regex was looser than zod's `.email()`.

`/api/save-booking` also re-runs `validateDeliveryTime` and the service-area gate — `resolveDeliveryFee()`, which replaced `isBexarCountyZipCode` — server-side. Both rules were browser-only, so a direct POST could book a 03:00 delivery to any ZIP in the country.

### Partner Orders (bounce-v3)

Both businesses run out of **one depot, with one truck and one crew**, so a
margarita booking is a real claim on the same day's capacity. Orders are pushed
to bounce-v3, which mirrors them into its own `Order` collection under a new
`source: "partner"` — so its admin list, its calendar and its revenue rollups
cover both businesses with no new UI. The push is **one-way**; nothing comes
back.

`PARTNER_WEBHOOK_URL` + `PARTNER_WEBHOOK_SECRET` unset ships the feature dark:
no outbox rows, no requests, checkout byte-identical. Same contract the PayPal
variables carry. The secret is deliberately **not** bounce-v3's
`WEBHOOK_SHARED_SECRET`, which PartyPad holds — that endpoint writes orders
carrying a caller-supplied total, so sharing the string would hand PartyPad that
capability and couple two partners' key rotations together.

**Emitted on:** submit (`/api/save-booking`), a settled PayPal capture
(`settleCapturedBooking`, so the PayPal webhook's browser-died path is covered
for free), admin create, any admin edit, an admin delete (as a **cancellation** —
their copy is a record of a booking that occupied the truck), and the PayPal
webhook's capture-denied and refunded branches.

**A leg travels as its clock time plus `startTimePreference` /
`endTimePreference`**, the same two facts the order stores. bounce-v3's
receiver stores them as sent. **The receiver deploys first**: one that
predates the fields reads any clock time as specific, so every flexible leg
would reach the shared calendar mislabelled (money is unaffected — totals travel
explicitly). A legacy order still sends its `"ANY"` sentinel, labelled
flexible; bounce-v3 turns that into `*TimePreference: "flexible"` plus
checkout's default clock time and must never store the sentinel: copied
through, it reached PartyPad's export as an unparseable end time, which became
`Date.now()`, and PartyPad refused BB-2026-1050 with "Event end time must be
after start time". The fixture case existed here a release
before bounce-v3's copy of the fixtures was refreshed, which is the gap it
slipped through — **regenerate and copy the fixtures whenever a case is added.**

**`pending` holds are never emitted.** bounce-v3 learns about a booking only
once it is submitted or paid, so an abandoned checkout is invisible to it and
the stale-hold reaper has nothing to report.

**Delivery is durable, because a booking that reaches the customer's inbox but
never reaches the shared calendar is how the crew ends up double-committed on a
Saturday.** `OutboundEvent` (`src/models/outboundEvent.ts`, collection
`outbound_events`) is written in the same request that commits the booking;
delivery is attempted after the response via `after()`, and anything still
`pending` is retried — from `/api/cron/release-holds`, and opportunistically on
the next booking, the same belt-and-braces `createBooking` already applies to
`releaseStaleHolds`. The opportunistic sweep is what makes recovery minutes
rather than a day: this project is on the **Hobby plan**, where no cron may run
more often than daily. The `eventId` is minted once and reused on every
attempt — that is what the receiver dedupes on, and re-minting per attempt is
the defect in bounce-v3's own PartyPad receiver.

A 2xx **and a 409** both count as delivered; 409 is the receiver saying it
already has the event. Any other 4xx is terminal — the payload is frozen, so
retrying it forever would burn the receiver's consecutive-failure budget over a
message it can never accept.

**A status change carries no money at all.** `buildStatusPayload` omits items
and totals, and bounce-v3 leaves the stored envelope alone when both are
absent. Rebuilding totals for a months-old booking would price it at today's
`Settings` — the exact bug the admin `PUT` route's conditional repricing exists
to avoid.

**The money mapping is the part that must be exactly right.** bounce-v3's
`computeOrderTotals` taxes the processing fee the same way we do, so the two
agree — but **its `subtotal` is not ours**: it includes the processing fee and ours does
not. Both include the delivery fee and the specific-time charge. Supplying all nine money fields
is what keeps its money-envelope hook out of its own branch, so it re-prices
nothing.

**Add-on money travels as one aggregate line, not per extra.** This is not
presentation. `computeOrderTotal` prices an extra by looking its **id** up in
the catalog and drops an id the catalog no longer knows, so a line built from
the stored `extra.price` disagrees with the total the moment an admin retires an
add-on between a booking being taken and its payment being captured — and the
receiver rejects the whole event over the difference, so the order never reaches
the shared calendar and nothing says why. Each extra still appears **by name at
zero**, because the crew loading the truck needs to know what the booking
bought. Mixers ride at zero for the mirror-image reason: they are already inside
`perDayRate`. A multi-day machine goes as `quantity: days, unitPrice: per-day
rate` — bounce-v3's item hook silently rewrites `totalPrice` to
`quantity × unitPrice`, and its receiver refuses a payload where the two
disagree.

**The seam between the two apps is tested in exactly one place**, and it has to
be: each side's own tests can only check its own arithmetic.
`src/lib/partner/__tests__/contract-fixtures.test.ts` generates payloads from
the real builder; `bounce-v3/src/services/__tests__/partnerOrderContract.test.ts`
runs them through the real receiver and asserts the stored total is the figure
we quoted. Building that check is what caught the add-on defect above. Its first
version used add-on ids the catalog did not know, so every `extrasTotal` was
zero and it passed while exercising nothing — hence the guard that at least one
case carries a priced add-on.

`lib/mongodb` and the outbox model are imported **lazily** inside
`src/lib/partner/send.ts`. A top-level import would take down the cron route and
`capturePayPalBooking` at load time — in the CI build against an unreachable
database, and in every route test that does not think it is touching Mongo. The
event id uses `crypto.randomUUID` rather than `nanoid` for the same reason:
nanoid is ESM-only and would break those route tests on load.

### Public API Hardening

All four public write routes (`/api/save-booking`, `/api/v1/contacts`, `/api/v1/lease-inquiries`, `/api/v1/analytics/fingerprint`) go through `guardPublicWrite()` in `src/lib/api-guard.ts`, which applies a per-IP fixed-window rate limit and a body-size cap before parsing JSON. The limiter (`src/lib/rate-limit.ts`) uses Upstash Redis when it is configured and falls back to per-instance memory otherwise. It accepts **either** `UPSTASH_REDIS_REST_URL`/`_TOKEN` (Upstash's own names, for a hand-configured deployment) **or** `KV_REST_API_URL`/`_TOKEN` (what the Vercel Marketplace integration injects). Reading only the first meant the integration could be provisioned, connected and billed while every request silently used the memory limiter — invisible, because the fallback works. Do not duplicate the values under both names; rotating the resource's token in Vercel should flow through without a second edit. Each route then parses through a zod schema and builds its Mongo document from an explicit field list — never `Model.create(body)`.

Customer-supplied strings interpolated into notification email must go through `escapeHtml()` from `src/lib/validation.ts`.

### Notifications

Triggered after a booking, contact submission, or lease inquiry: SMS via Twilio (`TWILIO_*` env vars) and email via Resend (`RESEND_API_KEY`). Escape every customer-supplied value with `escapeHtml()` before interpolating it into an email body.

### Admin Settings Override

The `Settings` model (`src/models/settings.ts`) stores **one singleton document keyed `{ key: "global" }`** — always query it with that filter. It holds runtime overrides for:

- `fees` — `deliveryFee` (legacy flat, the answer only when no `deliveryZones` exist), `salesTaxRate`, `processingFeeRate`, `serviceDiscountRate`, `minOrderAmount`, `specificDeliveryTimeFee` / `specificPickupTimeFee` (default $25, must match `DEFAULT_SPECIFIC_TIME_FEE`)
- `machines.{single,double,triple,quad}` — `basePrice` **and** `inventory` (drives availability, see above)
- `mixers` / `extras` / `leaseTiers` — `Schema.Types.Mixed` maps with schema-level defaults
- `operations` — `deliveryWindowStartHour` / `EndHour`, guarded by a `pre("validate")` hook requiring end > start
- `documentation` — lease PDF URL/label
- `deliveryZones` — `customFees`, `insideZips`, `outsideZips`, `tierMinimums`, `baseFee`. **Written only through `PATCH`'s five narrow verbs**, never as a subtree, and excluded from `EDITABLE_SETTINGS_FIELDS` on `PUT` — see **Delivery Zones** above

`GET /api/v1/settings` is public and returns only these whitelisted fields; if no document exists it instantiates a non-persisted `new Settings({})` so callers always get the schema defaults. Both the route and any server component read it through `getPublicSettings()` (`src/lib/public-settings.ts`) — a server component must call that directly rather than HTTP-fetching the app's own route. **A page that calls it must also export `revalidate` (or `dynamic`)**, or Next prerenders it and freezes the settings into the build — `/long-term-lease` shipped that way, so lease-tier edits stayed invisible until the next deploy. `/long-term-lease`, `/pricing`, `/order` and `/service-area/[city]` are all `revalidate = 60` now, and all four read through `getPublicSettingsSafe()` so an unreachable database during prerender degrades to the `rental-data` defaults instead of failing the build. Admin edits go through `/admin/settings` → `PUT /api/admin/settings`, which parses the body with `settingsUpdateSchema` (`src/lib/validation.ts`) and then writes an explicit field whitelist rather than spreading the body.

**The zod schema is not belt-and-braces — it is the only validation on this path.** The write is a `findOneAndUpdate`, and `runValidators` runs _path_ validators only, so the model's `pre("validate")` hook enforcing `deliveryWindowEndHour > deliveryWindowStartHour` never fires here. `src/models/__tests__/settings.test.ts` exercises that hook through `doc.validate()`, which does run it — so the rule was green in CI and absent in production, and an admin could persist an inverted window that made the order form reject every delivery time. The Mixed maps are unvalidated by Mongoose for the same reason; a string where a `price` belongs produced a `NaN` order total. A body that moves only one end of the window is re-checked in the route against the stored document, which the schema cannot see on its own. The order form consumes this through the `SettingsOverrides` type in `src/components/order/utils.ts`.

Because mixers, extras, and lease tiers are `Mixed`, Mongoose does not deep-validate or dirty-track them — reassign the whole object (or `markModified`) when updating.

### Analytics

There are **two independent analytics pipelines**, and they do not share data.

**First-party (MongoDB).** `FingerprintTracker.tsx` uses ThumbmarkJS to generate a browser fingerprint and posts it to `/api/v1/analytics/fingerprint` (stored in `Thumbprint` model). `OrderFormTracker.tsx` posts the same payload per order step, plus a `formContext` and a virtual `/order/${step}` path. `GET /api/admin/analytics` aggregates visitor and funnel data for `/admin/analytics` (Chart.js via `react-chartjs-2`). This pipeline is unaffected by ad blockers and consent.

Both trackers check `getConsent()` and do nothing when the visitor has opted out. The banner says "You can opt out at any time"; before that check it only downgraded Google Consent Mode while the first-party fingerprint kept posting on every page view.

**GA4 (gtag).** `GoogleAnalytics.tsx` loads gtag with `NEXT_PUBLIC_GA_MEASUREMENT_ID` and is the **only** path by which GA4 gets data: the GTM container in `NEXT_PUBLIC_GTM_ID` carries just the Google Ads conversion tags (`AW-16908257875`), no GA4 tag, so the two do not double-count. Both components render in production builds only, and `AnalyticsGate.tsx` additionally keeps them off `/admin/*`.

Every GA4 event goes through `trackEvent()` in `src/lib/analytics.ts` — one typed name union, and an optional `window.gtag?.` call so a missing tag (dev, ad blocker, pre-load) is a no-op rather than a throw. Do not call `gtag` directly.

| Event                             | Emitted from                                          | Notes                                                                                                                                     |
| --------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `purchase`                        | `ReviewStep.tsx`, after either checkout path succeeds | `transaction_id` = `bookingId`, `value` = server-side `finalTotal`; items from `buildAnalyticsItems()`; `method` is `paypal` or `invoice` |
| `order_step`                      | `OrderFormTracker.tsx`                                | The wizard never changes the URL, so this is the only GA4 funnel signal                                                                   |
| `begin_checkout`                  | `OrderFormTracker.tsx`, on reaching `review`          | `value` from `computeOrderTotal`, plus the same `items` array `purchase` sends                                                            |
| `view_item_list`                  | `MachineStep.tsx`, `ViewItemListTracker` (`/pricing`) | `item_list_name` is `machine_types` or `pricing_page`. One impression per mount, latched by a ref                                         |
| `select_item`                     | `MachineStep.tsx`, on choosing a machine              |                                                                                                                                           |
| `add_to_cart`, `remove_from_cart` | `ExtrasStep.tsx`, on toggling an extra                | Priced from the catalog entry the card was built from                                                                                     |
| `generate_lead`                   | `ContactForm.tsx`, `LeaseInquiryForm.tsx`             | Both submit inline with no navigation                                                                                                     |
| `contact_click`, `file_download`  | `ContactLinkTracker.tsx`                              | One delegated `click`+`auxclick` listener matching `tel:` / `mailto:` / `.pdf` / `data-track-download`                                    |

`purchase` and `begin_checkout` must build their `items` from **`buildAnalyticsItems()`** in `utils.ts`. They used to build it separately, which is how the two came to disagree about what was in the cart.

`method` is shared with `contact_click`, whose values are `phone`/`email`. The
dimension is event-scoped, so `paypal`/`invoice` on `purchase` does not collide
with it in reporting.

Event params carry segmentation only (`step_id`, `step_index`, `lead_type`, `machine_type`, `method`) — **never contact details**. Those five are registered as event-scoped custom dimensions in the GA4 property, verified 2026-08-20; an unregistered param is dropped from reporting, and registration is not retroactive. `step_name`, `business_type`, `lease_term` and `file_download`'s `file_extension` are emitted but **not** registered, so they are collected and then discarded — register one before building a report on it.

**`order_step` must not be a key event.** It fires up to five times per visitor and once more on every backwards step. While it was marked as one, wizard steps were 31 of the property's 35 key events over 90 days — the `conversions` metric measured nothing, and importing it into Ads teaches Smart Bidding to optimise for step two of a form. `purchase`, `generate_lead` and `contact_click` are the intended key events.

**This was fixed in the property on 2026-08-12.** `order_step` is unmarked and `contact_click` is marked. Do not re-propose either toggle.

**Which events are key is GA4 property configuration, not code — nothing in this repo enforces it**, so verify rather than trust this paragraph. But verify it _correctly_, because the obvious query gives the wrong answer:

```
# WRONG for "is it marked now" — this reports history, not configuration
run_report(480725072, date_ranges=[{start_date:"28daysAgo", end_date:"today"}],
           dimensions=["eventName"], metrics=["eventCount","keyEvents"])

# RIGHT — break it down by date and find where the count goes flat
run_report(480725072, date_ranges=[{start_date:"28daysAgo", end_date:"today"}],
           dimensions=["date","eventName"], metrics=["eventCount","keyEvents"])
```

**Marking and unmarking are not retroactive**, so every row keeps the flag it was _collected under_ and an aggregate blends both sides of a toggle. The 2026-08-12 change reads unmistakably in the daily series — `order_step` 21/21 on 08-11, **7/4 on 08-12** as the toggle landed mid-day, then 6/0 and 7/0 — while the 28-day total still said 51/35 and looked like nothing had happened. That total misled a reader of this very file into reporting the fix as outstanding eight days after it shipped. The historical key events are permanent; only the shape of the series tells you the current flag.

An event with no traffic since the toggle shows nothing either way — `contact_click` had recorded none since 08-11, so its marking is unreadable from data until the next tap. Absence of key events is not evidence it is unmarked.

Do not use the GA4 UI's event list as the verification either; it shows the toggle, not whether data is landing under it.

### GTM dataLayer events

`pushDataLayer()` and `pushDataLayerThen()` in `analytics.ts` are the only sanctioned paths to `window.dataLayer`, and there are exactly three events. They exist because the Google Ads conversion tags in `GTM-NRQ9HDL9` need to fire on a **confirmed outcome carrying real values**, which is not what they used to fire on:

**Use `pushDataLayerThen` whenever the page is about to navigate.** `gtag` beacons its own hits with `sendBeacon` and survives a navigation; a Google Ads conversion tag fired by the container is a separate request the container issues itself, and assigning `window.location` in the same tick can cut it off before it leaves. It passes GTM's `eventCallback`/`eventTimeout` and runs its callback exactly once — on the callback, or on the 2s timeout when no tag ever answers (no container in development, an ad blocker, a consent denial suppressing every tag on the push). The timeout is not optional: stranding a customer on the review step after their booking is already written is far worse than a lost conversion.

- **`purchase_complete`** (`ReviewStep.tsx`) — carries `transaction_id`, `value`, `currency`. The Ads conversion previously fired on a `/success` pageview, which cannot see the order total, so every booking reported as a valueless conversion; `buildSuccessUrl` deliberately keeps money and PII out of the URL, so the value has to arrive out of band. `transaction_id` is the Ads `orderId` and is what dedupes a resubmission.
- **`lead_submitted`** (`ContactForm.tsx`, `LeaseInquiryForm.tsx`) — carries `lead_type`, `value`, `currency`. It exists to replace GTM's built-in Form Submission trigger, which listens for the browser's submit event and is **not** suppressed by `preventDefault()`, so a submission whose API POST then failed still counted as an Ads lead. **As verified on 2026-08-20, no tag is attached to its trigger (`17`), so this push currently feeds nothing.** Leads reach Ads through the GA4 `generate_lead` conversion import instead (Ads action `7706657699`, ENABLED and primary), which is the deliberate choice — wiring a GTM lead tag _as well_ would double-count every lead. The trigger is kept as a documented switch, not as a live path.
- **`contact_click`** (`ContactLinkTracker.tsx`) — carries `method` (`phone` or `email`). The Google Ads call tag does dynamic number insertion, which only ever converts visitors who arrived from an ad; roughly 77% of sessions are organic (272 of 351 over the 90 days to 2026-08-11), so a `tel:` tap from them reached Ads not at all. A `value` (`LEAD_VALUES.phone_call`) and `currency` ride along on the **phone** branch only; a `mailto:` click carries none, so widening the trigger later cannot silently start counting email clicks at a lead's value. The GTM consumer is the **`Contact Click - phone`** trigger (id `19`), whose `{{DLV - method}} equals phone` condition lives in the _trigger_, not in the tag. **That trigger has no tag attached, and is itself unpublished, as of 2026-08-20** — the push shipped in `e0aa248` on 2026-08-12 with no GTM counterpart, only the trigger was ever added, and the workspace holding it was never published (see the consent note below). A dataLayer push is half of a conversion; a trigger is three quarters. Until a tag hangs off it, and with the GA4 `contact_click` import (`7718716760`) HIDDEN and `contact_click` not marked a GA4 key event, an organic phone tap is measured **nowhere**. Downloads deliberately do **not** push — the GTM filter must not be the only thing between a PDF click and a counted phone lead. The name is intentionally both an `AnalyticsEvent` and a `DataLayerEvent`: one visitor action, two transports.

A partial `jest.mock("@/lib/analytics", ...)` that stubs `trackEvent` but not `pushDataLayerThen` makes the missing export `undefined`, and calling it throws inside the booking submit handler's `try` — which the `catch` turns into "Failed to confirm booking" for the customer. Mock both, and make the `pushDataLayerThen` stub **invoke its callback** — that callback performs the redirect, so a bare `jest.fn()` leaves the handler looking successful while the customer never leaves the review step.

The module now also exports plain constants (`LEAD_VALUES`, `ANALYTICS_CURRENCY`) that components read at call time. Spread `jest.requireActual("@/lib/analytics")` into the mock rather than restating them, or the mock returns `undefined` for a value the component immediately dereferences.

**Lead values live in one place, `LEAD_VALUES`.** Contact $25, lease inquiry $500, phone tap $50, against a measured $206 average order value. Both transports read from it; they previously sent no value at all, which left GA4 reporting every lead at $0 while Ads quietly substituted the conversion action's own default — two numbers for one event, neither chosen on purpose. What matters to Smart Bidding is the ratio between them, not the absolute figures.

**Never put customer data in a URL.** GA4 records the whole query string as `page_location`. The success redirect is built by `buildSuccessUrl()` in `src/components/order/utils.ts`, which emits only the three params `/success` reads; it previously appended `customerName`, which shipped PII to Google and made every booking its own page path.

Consent Mode v2 defaults to `granted` (inlined in `GoogleAnalytics.tsx` ahead of `config`), with `CookieConsent.tsx` offering an opt-out stored under `satx-ritas-consent`. Keep any new Ads tag consent-gated on `ad_storage`, `ad_user_data` and `ad_personalization` — `notSet` is the GTM default, so this is a thing you have to remember to do, not a thing that happens. Texas TDPSA is an opt-out regime; serving EU traffic would mean flipping those defaults to `denied`.

**The per-tag consent gating is written but not live, and this file previously claimed otherwise.** The `consentStatus: needed` settings on the Conversion Linker and the purchase tag exist only in GTM **workspace 9, which has never been published** — the session that made them on 2026-08-12 ended before it got that far. Verified two ways on 2026-08-20: a workspace forked from the live version reports `notSet` on every tag, and the served `gtm.js` for `GTM-NRQ9HDL9` contains **no `"consent":[…]` array on any tag** in 432 KB of payload. Trigger `19` and the `DLV - method` variable are unpublished for the same reason, so the `contact_click` push currently has no consumer in the live container at all.

This is not "the Ads tags fire straight through an opt-out" — Google's own tags honour Consent Mode natively and downgrade to cookieless pings when `ad_storage` is denied. What is missing is the stronger GTM-level check that blocks the tag outright. **A GTM change only counts once a version is published; an unpublished workspace reads exactly like a finished fix to anyone inspecting the container through the API.** Check `list_versions` and the served `gtm.js`, not a workspace, before recording anything here as done.

### Enhanced Conversions

`src/lib/enhanced-conversions.ts` — `hashUserData()`. Google matches an ad click
to a first-party identifier when the conversion cookie is missing, which is most
of Safari and iOS. The identifier must be SHA-256 hashed, and this is the only
place in the app that produces one.

**Hashing happens in the browser, before the value reaches `window.dataLayer`.**
A raw email or phone number therefore never enters the tag layer, is not visible
in a GTM preview session, and cannot be read by any container tag. That keeps
the rule the two lead forms already document — customer contact details do not
go to analytics — intact: a digest is not a contact detail. It rides on
`purchase_complete` only, where a real customer record exists.

Normalisation follows Google's spec _exactly_, and this is the whole risk:
Google hashes its own copy the same way and compares digests, so one stray
capital letter is not a weaker match, it is no match, and nothing reports it.
Email is trimmed and lowercased, nothing else. Phone is E.164 (`+1` + ten
digits); anything that does not resolve to a plausible US number is dropped
rather than guessed at. `src/lib/__tests__/enhanced-conversions.test.ts` asserts
against digests computed independently with `node:crypto` — a helper that
normalised the expectation the same way the implementation does would pass
whatever either of them did.

It returns `undefined` rather than throwing, always. It is called from the
booking submit handler _after_ the booking is written, inside a `try` whose
`catch` tells the customer their booking failed; `crypto.subtle` is simply
absent on an insecure origin. A stored consent denial also returns `undefined`
— Consent Mode would suppress the tag anyway, but not producing the digest is
the honest version of the banner's promise.

**jsdom has neither `TextEncoder` nor `crypto.subtle`**, so that test file
installs Node's own WebCrypto in a `beforeAll`. Keep that local to the file.
Installing it in `jest.setup.js` changes which branch _other_ libraries take:
ThumbmarkJS switches to its WebCrypto path, which cannot complete under jsdom
and returns `""`, breaking `fingerprint-contract.test.ts`. Worth knowing that
that contract test therefore only ever exercises ThumbmarkJS's non-browser
fallback — production was verified separately and is healthy (1,957 stored
thumbprints, all valid 32-char hex).

The GTM side is **not** wired yet: the `DLV - user_data` variable exists in
workspace `10`, but the Ads purchase tag still has no user-provided-data
configuration, so the digests are pushed and currently ignored.

### Reviews

`getReviewSummary()` in `src/lib/reviews.ts` fetches `https://satxbounce.com/api/v1/reviews` with `next: { revalidate: 3600 }` and never throws — a feed outage returns an empty summary rather than taking the homepage down. `SocialProofSection` is a **server** component reading it directly, so the review text is in the HTML Google indexes and the homepage `LocalBusiness` node can carry `aggregateRating`; fetching it from a client effect meant neither. `GET /api/v1/reviews` is the same helper behind a public route, kept so the browser never calls the external host directly (the CSP `connect-src` would block it).

### Security Headers & CSP

`next.config.ts` attaches HSTS, `X-Frame-Options`, `Permissions-Policy`, and a hand-written **Content-Security-Policy** to every route. The allowlists cover Google Analytics/GTM, `doubleclick.net`/`googleadservices.com` (Google Ads conversions and GA4 Google Signals) and `google.com` frames only — **adding any new third-party script, iframe, font, or fetch target requires editing that CSP string**, or it will silently fail in the browser.

Two rules, both learned from outages and both pinned by `__tests__/security-headers.test.ts`:

1. **List the bare host alongside the wildcard.** A `*.example.com` source matches subdomains only, never the registrable domain itself. `connect-src` listed `https://*.analytics.google.com` but not `analytics.google.com`, which is where gtag actually beacons `/g/collect`, so every hit was refused and the property reported "data collection isn't active" with nothing failing server-side. gtag resolves that host from configuration Google serves at runtime, so collection died on 2026-07-14 under a frozen build, with no deploy on either side of the cliff.
2. **Keep the Google origins symmetric across `script-src`, `img-src` and `connect-src`.** Google moves an endpoint between request types without warning — `googleads.g.doubleclick.net/pagead/viewthroughconversion` is fetched as a pixel and, with `fmt=4`, as a script. A host present in three directives and missing from the fourth is the shape of every outage so far, so the test suite requires all four.

3. **List an origin before the campaign needs it, not after.** `googlesyndication.com` was absent from all four directives, because Search-only text ads never touch it. The first Display, remarketing or Performance Max tag loads `pagead2.googlesyndication.com` and would have been refused with no error on our side — the same shape as the two outages above. It is listed now, wildcard and bare, along with wildcard+bare `googleadservices.com` and `google.com`: Ads has already moved `conversion.js` between `www.` and `pagead.` once, and a subdomain we do not enumerate is indistinguishable from a host that does not exist.

4. **PayPal needs `paypal.com` and `paypalobjects.com`, wildcard and bare, in
   all four fetch directives.** `'unsafe-eval'` is **not** among its
   requirements, and the comment in `next.config.ts` that blamed the PayPal SDK
   for wanting it was wrong — the widely-cited reports trace to the WooCommerce
   plugin shipping webpack's `eval-source-map` in a production build. Do not
   re-add it. Venmo is deliberately absent from both the SDK's `components`
   array and the CSP; enabling one without the other is a button that silently
   cannot load.

Violations now report to `/api/v1/csp-report` via both `report-uri` and `Reporting-Endpoints`; before that a refused request was invisible in production, which is how both collection outages above ran unnoticed. `script-src` still needs `'unsafe-inline'` for the GTM/GA bootstrap and JSON-LD blocks; moving those to a nonce is the outstanding hardening step. `compiler.removeConsole` strips `console.*` in production builds. Longer write-ups live in `docs/security.md` and `docs/auth-implementation.md`.

### Types

Global shared types live in `src/types/index.ts` (`MachineType`, `MixerType`, `PaymentStatus`, `RentalStatus`, `MargaritaRental`). Machine-specific types and runtime type guards (`isMachineType`, `isMixerType`) are in `src/types/machine.ts`. Admin-only types are in `src/types/admin.ts`.

### Key Library Exports

- `src/lib/rental-data.ts` — `machinePackages` and `mixerDetails` constants (source of base prices and machine metadata)
- `src/lib/pricing.ts` — `calculatePrice()` (core per-day price logic), `formatPrice()` (currency display), `publicPriceTable()` (effective public prices with `Settings` applied) and `offerPriceValidUntil()`
- `src/lib/inventory.ts` — `isMachineAvailable()`, `getMachineInventory()`, `releaseStaleHolds()` (all availability decisions)
- `src/lib/lease-data.ts` — `leaseTiers`, `mergeLeaseTiers()`, lease form enums
- `src/lib/extras-catalog.ts` — `buildExtrasCatalog()`, `resolveSelectedExtras()` (authoritative add-on pricing)
- `src/lib/validation.ts` — zod request schemas, `MACHINE_CAPACITY`, `escapeHtml()`
- `src/lib/dates.ts` — `todayLocalIso()`, `spanInDays()`, the shared field regexes. **Zod-free on purpose**
- `src/lib/specific-time-charge.ts` — `resolveSpecificTimeCharge()`, `isSpecificTime()`, `formatDeliveryTime()`. The per-leg charge for a pinned delivery/pickup time. **Zod-free** — the order form imports it
- `src/lib/money.ts` — `roundCurrency()`, decimal half-up. The one rounding rule for money; re-exported from `components/order/utils.ts`, which cannot own it without a cycle through `lib/delivery`
- `src/lib/delivery/zones.ts` — `resolveZipFee()`, `customFeeFor()`, `getDeliveryFee()`, `getDeliveryZoneInfo()`. The ZIP → fee ladder
- `src/lib/delivery/deliveryCharge.ts` — `deliveryChargeFor()`, `DEFAULT_BASE_DELIVERY_FEE`. **The only place the base-fee-plus-surcharge rule lives**; nothing downstream would catch the browser and the server disagreeing about it
- `src/lib/delivery/resolveDeliveryFee.ts` — the server-side service-area refusal. An unpriced ZIP is a 400, never free delivery
- `src/lib/delivery/tierMinimums.ts` — `minimumForZip()`, `minimumForFee()`. All zeros by default, deliberately: bounce-v3's ladder refused 30% of its orders
- `src/lib/delivery/defaultZones.ts` / `zone-snapshot.json` — the seeded service area, a dated point-in-time copy of bounce-v3 production. **Nothing syncs**
- `src/lib/admin-list.ts` — `adminListLimit()`, `adminListHeaders()`: bounds the three admin list routes, which returned whole collections with no index behind the sort. The cap is reported in `X-Total-Count` / `X-Result-Truncated` rather than silently dropping rows
- `src/lib/with-timeout.ts` — bounds Twilio and Resend calls, which are awaited inline after the booking is committed
- `src/lib/api-guard.ts` / `src/lib/rate-limit.ts` — `guardPublicWrite()` for public write routes, `guardAdminWrite()` for the body cap on authenticated admin writes. `identifierFromHeaders()` is the single definition of client identity: prefer `x-vercel-forwarded-for` (platform-set), fall back to `x-forwarded-for` only for local/self-hosted. **Never key a limiter on the leftmost `x-forwarded-for` entry** — a proxy appends rather than overwrites, so that value is client-written, and using it dissolved both the public-write caps and the admin login throttle
- `src/lib/safe-error.ts` — `safeErrorSummary()`. Log this, never `error.message`/`error.stack`: Mongoose validation and duplicate-key messages embed the offending customer values, and `removeConsole` deliberately keeps `console.error` in production
- `src/lib/public-settings.ts` — `getPublicSettings()`, and `getPublicSettingsSafe()` for any **prerendered** page. CI builds against an unreachable `MONGODB_URI`, so an uncaught settings read during prerender is a red build the other four gates report green
- `src/lib/blog.ts` — blog statuses, length limits, `SLUG_PATTERN`, `slugify()`, `isSafeCoverImagePath()`, `hasDangerousHtml()`. **Zod-free and mongoose-free on purpose**
- `src/lib/blog-posts.ts` — the blog read side, published-only, all with `…Safe` variants
- `src/lib/blog-seed.ts` — the three launch posts as data. **No runtime imports**, so bare `node` can read it
- `src/lib/landing.ts` — section types, path helpers, `isReservedPath()`, `resolveSections()`, `defaultSection()`. **Zod-free and mongoose-free on purpose**
- `src/lib/landing-page-data.ts` — the landing-page read side, all `…Safe`
- `src/lib/service-area-page.ts` — `serviceAreaPageDoc()` / `serviceAreaFallbackPage()`: one function behind both the seed and the outage fallback
- `src/lib/seo-audit.ts` — `auditPost()`, `summariseChecks()`, and the audit primitives both scorers share. **Zod-free and mongoose-free on purpose**
- `src/lib/landing-audit.ts` — `auditLandingPage()`, `sectionsToHtml()`. Same contract
- `src/lib/landing-jsonld.ts` — `buildServiceJsonLd()`, `buildWebPageJsonLd()`, `buildFaqJsonLd()`
- `src/lib/booking/createBooking.ts` — the whole customer booking pipeline, shared by `/api/save-booking` and the PayPal create-order route. Owns the zod parse; returns a discriminated result and never a `NextResponse`
- `src/lib/booking/notify.ts` — `sendBookingNotifications()`. Twilio + Resend, a three-way paid / clearing / unpaid copy branch. Plus `sendPaymentFailedNotification()` for a capture that never cleared, and `sendOperatorSms()` / `settleOperatorSms()` for events only the operator needs. **Never throws** — the rental is already committed when any of them runs
- `src/lib/booking/capturePayPalBooking.ts` — `capturePayPalBooking()` and `settleCapturedBooking()`. The capture pipeline, shared by the capture route and the webhook. Returns a discriminated result, never a `NextResponse`
- `src/lib/paypal/client.ts` — `createPayPalOrder()`, `capturePayPalOrder()`, `getPayPalOrder()`, `firstCapture()`, `paypalConfigured()`. No SDK; `PAYPAL_API_BASE` is live and hard-coded
- `src/lib/partner/payload.ts` — `buildOrderPayload()`, `buildStatusPayload()`, `buildLineItems()`. The wire contract with bounce-v3. **Zod-free and mongoose-free on purpose**
- `src/lib/partner/send.ts` — `schedulePartnerEvent()`, `schedulePartnerSweep()`, `sweepOutbox()`, `partnerWebhookConfigured()`. HMAC signing, the outbox, and the retry ladder. Imports Mongo lazily
- `src/lib/analytics.ts` — `trackEvent()`, the only sanctioned path to `window.gtag`; `pushDataLayer()` / `pushDataLayerThen()` for GTM, and `LEAD_VALUES` / `ANALYTICS_CURRENCY`
- `src/lib/enhanced-conversions.ts` — `hashUserData()`. Browser-side SHA-256 of email/phone for Google Ads enhanced conversions. Never throws, returns `undefined` on consent denial or an insecure origin
- `src/lib/site.ts` — `SITE_URL`, `BUSINESS_ID`, the business phone constants, and `breadcrumbJsonLd()`
- `src/hooks/useModalFocus.ts` — focus entry, Tab containment, Escape and focus restore for anything carrying `aria-modal="true"`. Its visibility filter reads attributes rather than layout on purpose: `offsetParent`/`getClientRects` are always empty under jsdom, so a layout-based check matches nothing there and the hook looks inert in its own tests while working in a browser
- `src/lib/consent.ts` — `getConsent()`, `setConsent()` (Consent Mode v2 state)

## Date Handling

Date strings throughout the codebase are in `YYYY-MM-DD` format. Always parse them as **local midnight** by appending `T00:00:00` (e.g. `new Date(dateStr + "T00:00:00")`). Omitting the suffix causes the date to be parsed as UTC midnight, which shifts the date by the user's UTC offset.

## Environment Variables

```
MONGODB_URI, MONGODB_DB
ADMIN_USERNAME, ADMIN_PASSWORD_HASH   (no plaintext fallback)
NEXTAUTH_SECRET, NEXTAUTH_URL
TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER, USER_PHONE_NUMBER
RESEND_API_KEY
PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET,
NEXT_PUBLIC_PAYPAL_CLIENT_ID                       (optional online payment. All three
                                                    unset ships the feature dark and
                                                    checkout behaves as it did before.
                                                    The public one is inlined at BUILD
                                                    time, so it needs a redeploy and can
                                                    diverge from the server pair — the
                                                    create-order route 503s readably for
                                                    exactly that case.)
NEXT_PUBLIC_GTM_ID, NEXT_PUBLIC_GA_MEASUREMENT_ID   (production only; unset means no GA4 data)
CRON_SECRET
KV_REST_API_URL, KV_REST_API_TOKEN                 (shared rate-limit store; set by the
                                                    Upstash Marketplace integration. Falls back
                                                    to per-instance memory when absent. The
                                                    UPSTASH_REDIS_REST_* names also work.)
PARTNER_WEBHOOK_URL, PARTNER_WEBHOOK_SECRET        (optional. Pushes orders to
                                                    bounce-v3 so the shared depot has one
                                                    calendar. Both unset ships the feature
                                                    dark. NOT bounce-v3's
                                                    WEBHOOK_SHARED_SECRET, which PartyPad
                                                    holds.)
NEXT_PUBLIC_GOOGLE_REVIEW_URL   (optional; unset hides the review CTA on /success)
```

See `.env.sample` for the full list.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
