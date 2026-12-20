# DataCompare.lk

A free, account-free Sri Lankan internet plan directory for Next.js App Router, TypeScript, Tailwind CSS and Lucide React. No database, provider credentials, analytics or paid API is required.

## Local setup

The separately supplied preview.html opens directly in a browser. It is a standalone snapshot with hash navigation and bundled styles, excluded from Git and deployment. It does not update when data.json changes. Use Next.js for development and deployment.

Use Node.js 24 and npm. Open the directory containing package.json in a writable development folder. If Windows protects Documents, copy the project to a writable development folder first.

```sh
npm install
npm run dev
```

Open http://localhost:3000. Commit the generated package-lock.json after a successful installation and use npm ci on subsequent clean checkouts.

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

## Project map

- app/[[...path]]/page.tsx generates the home, directory, compare, provider and information routes and their metadata. Unknown paths return 404.
- app/site.tsx handles rendering, search, filters, sorting and comparison. The comparison stores up to four stable IDs in localStorage. The animation preference is stored separately. Clearing browser data clears both.
- app/particle-scene.tsx projects a rotating Earth behind the site. app/coastlines.json contains public-domain [Natural Earth land](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/) sampled as longitude intervals at one-degree latitude spacing. The canvas respects reduced motion.
- app/style.css contains the responsive theme and Tailwind import. Artwork lives in public. Provider marks are simplified SVG recreations. Review brand guidelines before release.
- app/sitemap.ts builds the route inventory. Set SITE_URL to your canonical HTTPS origin without a trailing slash. Otherwise it uses VERCEL_PROJECT_PRODUCTION_URL and then datacompare.lk.
- data.json is the sole catalogue. Changes take effect on rebuild. A future server-side loader can validate and return the same structure from a database.

## Update a package

1. Open the provider's official offer and check current availability, eligibility, taxes, duration, general-use quota, excess usage, speed, throttling and all upfront charges. Use the advertised currency in LKR. Skip unconfirmed offers.
2. Edit data.json. For a new network append a providers entry with a unique lowercase URL-safe id, name, summary and logo path. Place its SVG under public. The provider directory, route and sitemap are generated automatically.
3. Copy a plans entry. Give it a unique permanent id and set provider to the provider id. Keep existing ids stable for saved comparisons. Set name, type, price, gb, days, speed, tax, terms, source, verified and pick. Supply a public HTTPS source where customers can continue to order. Use the actual check date in YYYY-MM-DD.
4. Use numeric prices and anytime GB. A null price means an address quote, null gb means unlimited general data, null days means monthly billing and null speed means unspecified. Never represent unknown quotas as unlimited. Use night for separate nighttime benefits and their hours, or null when none are listed. Include restrictions and any equipment or setup charges in terms. Set pick to zero for ordinary listings or a unique positive number to order the home selections.
5. Remove discontinued plans from the array. Remove a provider only after removing its plans. Run all checks, review the affected pages and commit the changes.

Advertised price divided by unrestricted GB determines unit cost. Taxes follow each listing and are not normalized. The lowest unit cost within a connection type with two or more capped offers gets the good-value badge. Unknown prices are excluded from budget filters. Unlimited sorts first for volume and last for unit cost. Popular picks are editorial, with no usage tracking.

## Sources and limits

The curated catalogue is the fallback. The browser checks /api/catalog every 60 seconds while visible, on return and on manual refresh. The server shares requests for up to 15 seconds per instance. It reads public listings and updates unambiguous existing offers only. Price-named plans are matched by name or price, quota-named plans by quota, and fibre plans by name. Changed identities, new plans, taxes and conditions require editorial review. The displayed update time refers to successful source checks. Individual review dates remain manual. Starlink uses address quotes. For new plan families, update app/offers.ts and test against official page text. Verify local serviceability directly. Sources include [Dialog mobile](https://dialog.lk/mobile-broadband/prepaid/plan), [Dialog home](https://dialog.lk/home-broadband/prepaid/plan?language=en), [SLT fibre](https://slt.lk/en/broadband/packages), [Hutch](https://hutch.lk/any-time-plans/), [Airtel](https://www.airtel.lk/get-prepaid-connection/) and [Starlink](https://starlink.com/en-lk/residential). Starlink quotes depend on address. Airtel entries refer to its new-connection page. Review source links and checkout totals before publishing updates.

## GitHub and Vercel

The target repository is https://github.com/Produlx/NetPick.lk. For a fresh source copy without Git metadata, initialize only if the remote is still empty and you have write access.

```sh
git init -b main
git add .
git commit -m "Build DataCompare.lk"
git remote add origin https://github.com/Produlx/NetPick.lk.git
git push -u origin main
```

If the repository already contains commits, clone it and integrate changes on a branch. Never force-push over existing work.

After approval, import the repository into Vercel with the Next.js preset, Node 24 and the repository root. Authorize access to this repository. Keep production on main and Git auto-deploy enabled. Check plan eligibility and pricing before enabling any paid feature. Set SITE_URL if using a custom domain. Deploy, check the assigned HTTPS URL and run the smoke checks above. Confirm a subsequent main commit produces a production deployment with the matching SHA. Revert an offending commit on main to roll back the source.
