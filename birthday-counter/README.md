# Födelsedagsräknare

A small, dependency-free Swedish birthday statistics site served by a Cloudflare Worker.

## Run locally

The Worker imports `site.js`. Deploy with the Cloudflare Workers API or a local Wrangler setup. No build step or third-party runtime dependencies are required.

## Calculation notes

- Swedish statutory public holidays and weekends are calculated from the Swedish Public Holidays Act (SFS 1989:253).
- Local school holidays and employer-specific days off are excluded because they vary by municipality and agreement.
- Pension age is based on Pensionsmyndigheten's current cohort forecast. For people born 2001–2014 the current forecast is 70; it is a forecast, not a fixed entitlement.
- Global birthday rarity uses a uniform calendar-day estimate based on UN 2026 population. Exact global day-by-day birthday distribution is not published; February 29 is treated separately.
- Historical events and notable births are loaded from Wikimedia's On this day feed. The three people are ranked by recent English Wikipedia page views, which is a rough popularity proxy.
- Date-sum rarity is measured against valid Gregorian dates from 1900 through 2100.
- Holiday-conflict scoring includes fixed Christmas/New Year dates, Easter and approximate Islamic and Hebrew calendar collisions via the browser's Intl calendar support. Local observance can vary by country and tradition.
- The weighted birthday index is a playful composite: time off 60%, rarity 20%, holiday conflicts 10%, public figure popularity 5%, date-sum rarity 5%. The score is capped below 10.

No birth date or age is sent to the server. The page calculates locally; only the selected month/day is used to request public Wikimedia information.
