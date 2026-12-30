# Födelsedagsräknare

A small, dependency-free Swedish birthday statistics site served by a Cloudflare Worker.

## Run locally
The Worker imports `site.js`. Deploy with the Cloudflare Workers API or a local Wrangler setup. No build step or third-party runtime dependencies are required.

## Calculation model
- The analysis covers 101 birthdays, from birth year through age 100.
- Swedish statutory public holidays, weekends and approximate school holidays are counted as free days. The leave subscore is the observed number of free birthdays divided by the theoretical maximum of 101.
- Birthday rarity uses BirthdayRank's complete 366-date dataset, based on average U.S. daily births from CDC/NCHS and SSA records (1994–2014), republished by FiveThirtyEight. The estimated share of world population is calculated from each date's average daily birth count divided by the annualized total; February 29 is adjusted for its one-in-four-year occurrence. This is a U.S.-based proxy, not a measured global distribution.
- Rarity subscore is the empirical rank percentile: rank 1 (most common) = 0; rank 366 (rarest) = 100.
- Historical events and notable births are loaded from Swedish Wikipedia's On this day feed. Violent or disaster-related events are filtered. Notable people are ranked using recent Swedish Wikipedia page views.
- Holiday conflicts use fixed-date holidays and recurring calendar calculations for Easter, Eid and major Jewish holidays. The collision score decreases exponentially with the average weighted conflict burden.
- Date-sum rarity is measured against valid Gregorian dates from 1900 through 2100 and normalized between the most and least frequent sums.
- The five subscores are combined using a weighted geometric mean (leave 45%, rarity 20%, holiday conflicts 20%, notable people 10%, digit sum 5%). The weights are intentionally not displayed in the UI; each component's own normalized score is shown as a percentage. The geometric mean makes weak components pull down the final result more strongly than an arithmetic average.

No birth date or age is sent to the server. The page calculates locally; only the selected month/day is used to request public Wikimedia information and the BirthdayRank dataset.
