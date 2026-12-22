# DataCompare.lk

[**Open the live website**](https://net-pick-lk.vercel.app/) · [Browse packages](https://net-pick-lk.vercel.app/packages) · [Compare plans](https://net-pick-lk.vercel.app/compare) · [Build checks](https://github.com/Produlx/NetPick.lk/actions)

DataCompare.lk helps people in Sri Lanka compare internet packages from Dialog, SLT-Mobitel, Hutch, Airtel and Starlink. Anyone can browse plans, check restrictions and follow a provider’s official link without creating an account.

## What you can do

- Search by provider or package and filter by price, allowance, connection type and validity.
- Sort by price, data volume or cost per GB. Compare up to four plans side by side.
- Check taxes, nighttime allowances, speed limits, setup fees and verification dates where available.
- Pause the rotating globe. The site also respects system preferences for reduced motion and, in supported browsers, reduced transparency.

## Run locally

Use Node.js 24 and npm. The app runs without a database, API keys or provider credentials.

```sh
git clone https://github.com/Produlx/NetPick.lk.git
cd NetPick.lk
npm install
npm run dev
```

Open [localhost on port 3000](http://localhost:3000). The app uses the Next.js App Router, TypeScript, Tailwind CSS and Lucide React.

## How fresh is the data?

The browser checks [the catalogue endpoint](https://net-pick-lk.vercel.app/api/catalog) every 60 seconds while the page is visible, when you return to the page and when you select **Refresh**. Each server instance can reuse a request for up to 15 seconds.

**Last updated** reflects successful source checks. **Verified** records the last manual review of an individual plan. Refresh reads the [TRCSL system](https://www.trc.gov.lk/licensing/pages_e.php?id=13) and [provider](https://www.trc.gov.lk/licensing/pages_e.php?id=150) registers. The Providers page includes five connectivity categories and flags additions relative to `app/register.json`. Review new operators and their official retail tariff pages before updating this baseline. Check expired licence entries directly with TRCSL. A licence alone does not establish local availability.

Refresh checks the configured official URLs for Dialog, Airtel, Hutch, SLT, Mobitel and Starlink, plus the enterprise and institutional directory. It recognises selected prepaid, rollover, home broadband and residential satellite formats. Manual checks use Playwright with Chromium for the two JavaScript-only sites. On Windows, install Microsoft Edge for local testing. Production uses bundled Linux Chromium. Results may be shared for 30 seconds and rendered results retained for five minutes. Starlink still requires an address for prices.

New operators require a current TRCSL entry with a website link. The server checks the linked HTTPS site and up to four same-site plan pages for tables with a package name, LKR price, anytime GB and days. Missing websites, unsupported formats, address quotes and inaccessible sites are reported under Providers. No login, private API keys or paid data service is used. Live offers appear in search, filtering and comparison while the source can be verified. Add them to data.json after review for permanent offline availability.

| Provider | Official sources |
| --- | --- |
| Dialog | [Mobile](https://dialog.lk/mobile-broadband/prepaid/plan) · [Home broadband](https://dialog.lk/home-broadband/prepaid/plan?language=en) |
| SLT-Mobitel | [Fibre](https://slt.lk/en/broadband/packages) |
| Mobitel | [Anytime Data Rollover](https://www.sltmobitel.lk/personal/mobile_broadband_prepaid-data_anytime-data-rollover?lan=en) |
| Hutch | [Anytime plans](https://hutch.lk/any-time-plans/) |
| Airtel | [New prepaid connections](https://www.airtel.lk/get-prepaid-connection/) |
| Starlink | [Residential service and address quotes](https://starlink.com/en-lk/residential) |

Coverage, eligibility and final charges depend on the provider. Confirm the total and service availability before ordering.

## Maintain the catalogue

Edit [data.json](data.json) and rebuild to publish curated changes.

1. Check the official offer page and confirm that the plan is available. Record restrictions, fair usage limits and upfront costs.
2. For a new provider, add a unique URL-safe lowercase `id`, name, summary and logo path to `providers`. Store the logo in `public/`.
3. Copy a similar entry in `plans`. Give new plans unique IDs and preserve existing IDs so saved comparisons still work. Match `provider` to the provider ID.
4. Update the fields below. Remove discontinued plans before removing their provider.
5. For new plan families, update [the matching logic](app/offers.ts) and add tests using official page text. Run the checks below and review the affected pages.

| Field | Meaning |
| --- | --- |
| `name`, `type` | Advertised plan name and connection type |
| `price`, `tax` | Price in LKR and tax treatment. A null price requires an address quote. |
| `gb`, `night` | Unrestricted GB and separate nighttime benefits. Use null GB only for confirmed unlimited data. |
| `days`, `speed` | Validity and advertised speed. Null means monthly billing or unspecified speed, respectively. |
| `terms` | Eligibility, throttling, restrictions, installation and equipment costs |
| `source`, `verified` | Official HTTPS link and manual review date in YYYY-MM-DD format |
| `pick` | Zero for regular listings or a unique positive number for homepage ordering |

### Ranking and value

Advertised price divided by unrestricted GB determines unit cost. Taxes follow each listing and are not normalized. The lowest unit cost within a connection type with two or more capped offers gets the good-value badge. Unknown prices are excluded from budget filters. Unlimited sorts first for volume and last for unit cost. Popular picks are editorial, with no usage tracking.

## Project map

- app/[[...path]]/page.tsx generates the home, directory, compare, provider and information routes and their metadata. Unknown paths return 404.
- app/site.tsx handles rendering, search, filters, sorting and comparison. The comparison stores up to four stable IDs in localStorage. The animation preference is stored separately. Clearing browser data clears both.
- app/particle-scene.tsx projects a rotating Earth behind the site. app/coastlines.json contains public-domain [Natural Earth land](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/) sampled as longitude intervals at one-degree latitude spacing. The canvas respects reduced motion.
- app/style.css contains the responsive theme and Tailwind import. Artwork lives in public. Provider marks are simplified SVG recreations. Review brand guidelines before release.
- app/sitemap.ts builds the route inventory. Set SITE_URL to your canonical HTTPS origin without a trailing slash. Otherwise it uses VERCEL_PROJECT_PRODUCTION_URL and then datacompare.lk.
- data.json is the sole catalogue. Changes take effect on rebuild. A future server-side loader can validate and return the same structure from a database.

## Checks and release

```sh
npm test
npm run lint
npm run typecheck
npm run build
npm start
```

The catalogue tests use the Node test runner. GitHub Actions runs checks on pushes and pull requests. Run the production server after building and verify these flows on both phone and desktop.

- Search for Hutch from home, reset results, combine all filters and test the empty state.
- Check ascending price and unit cost, descending volume, tax labels and the address-only price state.
- Select four offers across providers, verify the fifth is disabled, reload Compare and remove an item.
- Open each provider page, expand details, check the official order links and navigate with the keyboard.
- Check the rotating globe and pause control, the collapsed menu, the horizontally scrolling comparison table, /about and /sitemap.xml.

### Production deployment

Vercel automatically deploys pushes to [main](https://github.com/Produlx/NetPick.lk/tree/main). After pushing, check the GitHub Actions result and Vercel deployment for the same commit, then verify the [live site](https://net-pick-lk.vercel.app/) and [sitemap](https://net-pick-lk.vercel.app/sitemap.xml).

To roll back a release, revert the relevant commit and push the revert to main.
