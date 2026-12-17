# Analytics and cookies

How measurement works on disha.hikaya.io, and what to set up in Google Tag Manager (GTM) and Google Analytics 4 (GA4). Follows hikaya.io (`website-2.0/docs/ANALYTICS.md`) and the analytics-consent skill. Not legal advice.

**Current state (temporary):** `REQUIRE_CONSENT` in `src/lib/analytics.ts` is `false`, so GTM loads on every page load and events are sent by default. The banner is hidden. The footer "Manage cookies" link stays, and unticking Analytics there turns it off (cookies deleted, page reloads). The privacy page's consent text no longer matches. Set it to `true` to restore the gate described below, and check the privacy page.

## What runs, and when

| Part | Runs | Stores | Controlled by |
|---|---|---|---|
| Strictly necessary | Always | The cookie choice and theme (`localStorage`); the waitlist's Turnstile bot check | Not optional |
| Google Analytics via GTM | Only after "Accept all" | Google cookies (`_ga`, `_ga_<id>`) | The visitor |

- Off unless `NEXT_PUBLIC_GTM_ID` is set (repo variable in GitHub Actions). Then the banner shows and GTM loads only after "Accept all". Nothing reaches Google before consent.
- Choice: `disha-consent` in `localStorage`, expires after 12 months. Raise `CONSENT_VERSION` in `src/lib/consent.ts` to ask everyone again, and do so before adding any ad or marketing tag.
- Withdrawing deletes the Google cookies and reloads the page.
- There is no cookieless counter on this site (hikaya.io has one on its Worker). Visits by people who decline are not counted.
- Code: `src/lib/consent.ts`, `src/lib/analytics.ts`, `src/components/consent/`.

## Events sent to GTM

All go through `track()`, and only when analytics is accepted.

| Event | When | Parameters |
|---|---|---|
| `page_meta` | Each page and route change | `page_type`: `home`, `trails`, `trail`, `map`, `docs`, `legal`, `other` |
| `sign_up` | Waitlist form sent successfully | `method` = `waitlist` |
| `cta_click` | Any link click, or a button with `data-cta` | `cta_name`, `link_text`, `link_destination`, `cta_area` |
| `scroll_depth` | 25, 50, 75, 100 percent, once each per page | `percent` |
| `engaged_time` | 15, 30, 60, 120, 180 seconds of visible time | `seconds` |

`page_type` is not on the automatic `page_view`, because `page_meta` arrives after it. The Worker drops spam silently and still answers OK, so `sign_up` can count more than reach Slack.

## Setup

Property: GA4 account `Disha`, property `Disha Trails`, web stream `https://disha.hikaya.io`. Container: `GTM-TFDSM9GD`.

1. In `research/gtm/generate-events.py` `MEASUREMENT_ID` is `G-341FXQSCXW` (Disha Trails), then `python3 research/gtm/generate-events.py > research/gtm/disha-trails-events.json`. It writes a merge-only file: a `DLV - …` variable per parameter, and a trigger and GA4 event tag per event.
1b. A GTM container made from GA4 already has a Google tag for the `G-…` ID on All Pages. Check Tags. Set `INCLUDE_GOOGLE_TAG = True` only if there is none, or page views are counted twice.
2. GTM, Admin, Import Container: the file, workspace **New**, **Merge**, **Rename conflicting**. The preview must read added only. Open one tag to check the ID, preview against the site, then Submit and Publish.
3. GA4 data stream, Enhanced measurement: **Page changes based on browser history events** on, **Scrolls** off.
4. GA4 custom definitions, event-scoped: `page_type`, `cta_name`, `link_destination`, `cta_area`, `percent`, `seconds`. Type names by hand.
5. Data retention 14 months. Google signals off. Add internal traffic exclusion.
6. Key event: `sign_up`, by its star under Admin, Events, Recent events once it has arrived. Don't use "Create event".

## Verify

- `curl "https://www.googletagmanager.com/gtm.js?id=GTM-TFDSM9GD"` contains the `G-…` ID and each event name.
- Clean Incognito window: no Google request before consent. After Accept all, `g/collect` requests with `tid=<G-…>` return 204, then GA4 Realtime shows events.
