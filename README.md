# Currentline

Currentline is a reporting tool for comparing two return rankings across the same Solana pools. Run the [local generator](scripts/refresh.mjs) to produce a fresh interactive comparison, test which assets change the finding, then export a chart and a short brief for an editor. The included article is one real example.

**Six beat SOL over 24 hours. Six beat it over one hour. Were they the same six?**

On 12 December 2026 at 13:19 UTC only WBTC and cbBTC made both lists. A reporter can trace those two assets, check their Solana pools and see how a single exclusion changes the story. The comparison covers 15 of 100 sampled pools and 8.6% of sampled turnover.

Powered by [Coingecko API](https://www.coingecko.com/en/api) · On-chain data provided by [GeckoTerminal](https://www.geckoterminal.com/).

## Try it

**Generate a new comparison.** From the extracted repository root with Node.js 22 or later, run `node scripts/refresh.mjs` and open the local address it prints. Allow a few minutes for the public endpoints. No packages or keys are required. The collector keeps its results in memory until you stop it with Ctrl+C. See [reproduction and tests](#reproduce-the-comparison) for access limits and the fixed-pool recheck.

**Explore the dated example immediately.**

Download or clone the full source, extract it and open [index.html](index.html) locally. Keep the directory together. Enable JavaScript. No build, registration, key or wallet is needed. The article, fonts, charts, scenarios and exports work offline. To serve it on your own machine, run `python -m http.server 8000 --bind 127.0.0.1` from the directory containing this README and open [the local page](http://127.0.0.1:8000/). Opening an HTML file inside a ZIP preview can block scripts.

![Two lime curves connect the two common winners across the return rankings](screens/opening.png)

## Follow the evidence

1. Start with **13:19 UTC** and **SOL**. Hover, focus by keyboard or tap the WBTC line. It ranks sixth over 24h and second over 1h. Each line connects one asset over two overlapping windows ending at the same market observation. Line width carries no weight.
2. Select **cbBTC**. Follow the pool and mint citations. Its Solana turnover contributes to both groups. The external pages show current markets, which can differ from the dated findings.
3. Close the panel. Choose **Exclude BTC wrappers**. Four of nine now beat SOL over each window with no names in common. Choose **Restore all 11 assets**, then the **15 of 100 pools** count above the headline. Seventy pools had no base market ID. Close the panel to continue.
4. Below the bars choose **Test the full set**, **Check each asset** and **USDT**. The first share crosses half but still trails the second. Restore the full set, open **See the arithmetic**, then close it and choose **Try this exclusion** to reverse the ordering.

![cbBTC ranks, matched weight and direct market, mint and pool citations](screens/evidence.png)

### Two questions, two thresholds

All scenarios below refer to the same 13:19 UTC observation. Both groups use the same remaining matched 24h turnover.

| Omission | Ahead 24h / 1h | Both | 24h group share | 1h group share | Coverage |
| --- | ---: | ---: | ---: | ---: | ---: |
| None | 6 / 6 | 2 | 45.5% | 87.9% | 8.6% |
| WBTC and cbBTC | 4 / 4 | 0 | 15.3% | 81.2% | 5.5% |
| USDT | 6 / 5 | 2 | 61.0% | 83.8% | 6.4% |
| USDT, PUNCH and CASH | 6 / 3 | 2 | 83.4% | 77.8% | 4.7% |

Powered by [Coingecko API](https://www.coingecko.com/en/api) · On-chain data provided by [GeckoTerminal](https://www.geckoterminal.com/).

Passing 50% is a test of one group. Reversing the lead compares both. No single removal or pair reverses the order. Two of 165 triples do. They remove USDT and PUNCH along with either CASH or JLP. These are deliberately selected omissions. They carry no probability or causal interpretation.

<img src="screens/phone.png" width="360" alt="The same study on a phone after excluding both bitcoin wrappers, with 5.5% coverage">

## How Coingecko API is used

The [collector](scripts/refresh.mjs) requests [coins/markets](https://docs.coingecko.com/reference/coins-markets) by ID with 24h and 1h global USD returns. Both are required for an asset to enter the study. An asset must strictly beat the selected benchmark in the same window. Ties stay in the denominator. A negative return can still beat a more negative one. Global returns can include non-Solana venues.

The second observation at 13:38 UTC rechecked the same addresses. All 15 reported one-hour returns repeated exactly despite different source update times. It cannot independently confirm the first observation’s one-hour returns. See **Methodology** in the article. The sample is ranked and incomplete. The results cannot represent all Solana activity.

## How Solana is used

Five ranked pages of [Solana pools](https://www.geckoterminal.com/solana/pools) define the initial sample. Keep the first reading per distinct pool address. Match the base mint to a CoinGecko ID. Assign each pool’s trailing 24h USD turnover once to its base, then aggregate by ID. The cbBTC / WBTC pool belongs to cbBTC alone. Exclude SOL, wrapped SOL, BTC and ETH as bases for every comparison. Stablecoins and wrappers with distinct IDs can qualify. Reader-facing evidence links go to the relevant market, Solana mint and individual pools.

## Reproduce the comparison

The two dated editions use real observations. [Article graphics](article.js) encode ordinal positions, relative weights, coverage, labels and citations. They contain no underlying market returns, dollar volumes, raw API payloads or full pool census. The small synthetic examples in the tests only exercise error cases and ties. They are never used as findings, in the UI or in the film.

The [projection](scripts/report.mjs) ranks each matched ID and all three benchmarks against a common field. The chart recomputes ranks among the remaining assets and selected benchmark, with equal ranks for ties. Weight is the asset’s percentage of all matched daily turnover, rounded to six decimal places of a percentage point. After any exclusions divide the weights of the winners by the sum of the remaining weights. Multiply the original coverage by the fraction of weight retained. The full-set weights are visible under **Before exclusions** at display precision.

Shared contributions cancel in the difference between group totals. Remove the largest weights exclusive to the leader first. This gives the greatest possible reduction for any fixed number of removals. Stop at a strict reversal. The [comparison logic](compare.js) tests this and the [independent sums](scripts/check.test.mjs) check every nonempty subset of both published editions against all three benchmarks.

With Node.js 22 or later, from the repository root, no dependencies are required.

| Command | Result |
| --- | --- |
| `node --test scripts/check.test.mjs` | Offline tests including 12,282 comparisons, view identity, error handling and a loopback preview test. |
| `node scripts/refresh.mjs` | Make a new keyless observation, then open the printed loopback address in your local browser. Stop with Ctrl+C. |
| `node scripts/refresh.mjs --check` | Print a fresh coverage summary and exit. |
| `node scripts/refresh.mjs --recheck` | Collect an opening and one follow-up on the same addresses in a single run, then preview both locally. |

[Environment example](.env.example) · [Privacy and use](privacy.html) · [Font licenses](fonts/)

The public article never contacts the APIs. Run the separate collector only where permitted. Allow several minutes. It spaces pool requests 30 seconds apart. Public keyless limits vary by IP. HTTP 429, network errors, invalid observations, stale market updates beyond 15 minutes or changed fixed mappings stop collection without replacing the article. Respect any retry interval. Requests run directly from your computer and the results stay in memory. New market observations will differ from the publication. A fresh request cannot reconstruct a past market snapshot.

## Send the exact view

Choose **Share**, then **Save text** or **Save PNG**. On a hosted page choose **Copy link**. For a file or loopback page use **Copy view code**, then **Open a view code** at the bottom of the same edition and **Check and open**. When clipboard access is unavailable use the selected text or the last line of the saved brief. The code identifies the editorial edition, benchmark, windows and exclusions. A missing or changed edition stops with a warning. A private local reading is available only in the same running preview. Its code cannot recreate that reading on the published site.

![Exported chart with ranks, volume shares, date, limits and sources](screens/export.png)

## What was built from 1 December 2026 onward

The earlier study compared counts and weights in one window at a time. The separate December feature pairs two rankings on the same Solana assets, traces the common names, finds the fewest exclusions needed to change the ordering and lets an editor reopen the same comparison. The article, local calculation, charts, share controls and tests were developed with OpenAI Codex for the [Long Tail Analytics, Data & Media track](https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data).

Independent, noncommercial reporting. No trading or financial advice.
