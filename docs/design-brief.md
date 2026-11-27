# O/U Live Desk: design brief

A keyboard-driven workspace for experienced bettors who trade Crown's in-play over/under (大小球) market while watching the match. This brief covers the research, what the thscore API can and cannot feed, the ten pages, the four prototype styles, and how to build it for real.

Prototype: `prototype/index.html` (open it, or see the published link). Switch styles with ← →, pages with 1–0, press `N` on any page for its design notes and `?` for all keys. All numbers in the prototype are simulated sample data.

## 1. What was checked, and what still needs you

| Item | Status |
|---|---|
| thscore docs (25+ pages read) | Done. Findings in section 3. |
| Account login (`thscore.info`) | Not done by me. I don't sign in with passwords on third-party sites. Sign in yourself to confirm it works. The password was shared in plain text, so change it afterwards. |
| API key validity and which plans it covers | **Verified 2026-11-27** with `tools/thscore_key_check.py` (run from this Mac). Active: Live Data, Odds, Stats, Odds Pro, Common. Not purchased: Betfair (not needed). Crown in-play O/U history (doc 73) returned 139 Crown rows during live matches. Events (doc 15) were refused for "access frequency" in two early runs but answered normally at 14:39, so every endpoint the tool needs is confirmed working. Those refusals hint that another program may sometimes poll this key; ask thscore whether it is shared with your live site, and use a separate key for this tool. The key was pasted into a chat, so ask for a new one before production. |

## 2. Who this is for and what they need

The users are seasoned in-play O/U bettors on Crown (皇冠). Their working loop during a match:

1. **Scan** many live matches for one worth attention: right game state, price moving, pressure building.
2. **Read the match**: is the pressure real (dangerous attacks, shots on target) or sterile possession? Red cards, substitutions, injuries.
3. **Read the price**: Crown's current line and water, how it moved since kick-off, whether Crown is lagging sharper books (Pinnacle), suspensions (封盘) as a danger signal.
4. **Price it themselves**: how many goals are left versus what Crown implies; which line (including quarter lines) gives value.
5. **Check the homework**: team over rates against Crown's line, when each team scores and concedes, head to head.
6. **Act and manage**: log the bet, know what each final total pays (quarter lines settle in halves), hedge at the live price, respect a stop-loss.

Needs that existing sites miss, found in the research:

- **Price history inside the match.** Line and water with minute, score and suspensions, not just the current number.
- **"Needs X goals in Y minutes"** as the headline, because Crown's in-play O/U counts the whole match including goals already scored.
- **Pressure over time**, not cumulative totals. A 0-0 at 70′ with 12 dangerous attacks in the last 10 minutes is a different bet from one with 3.
- **A fair price**, so "the water looks high" becomes "+4% expected value at 2/2.5".
- **Setups as rules with alerts** across all live matches, instead of watching one match at a time.
- **Quarter-line settlement and hedging maths** done for them.
- **Speed**: keyboard switching, no page loads, critical numbers always on screen.
- **Local conventions**: HK odds by default with Malay, Indo and Euro options; quarter lines shown as `2/2.5`; Chinese red-up colours as an option; GMT+7 clock; Thai baht.

## 3. The thscore API, mapped to this tool

Base: `https://www.thscore.info/football_th/...?api_key=…` (Asian mirror `api2.thscore.info`). The key goes in the query string, so it must only ever be called from your server, never from users' browsers.

**Crown's company ID is 3** in all match odds endpoints. The Outrights doc (138) uses 38 for Crown. Doc 138 is futures (league winner, top scorer) and has no use for in-play O/U.

| Need | Endpoint (doc id) | Plan | Rate limit | Verdict |
|---|---|---|---|---|
| Live scores, minute, cards, corners | Livescores 20, Changes 14 | Live Data | 14: 1 s | Good |
| Technical stats: attacks, dangerous attacks, shots, on target, possession, xG (types 52–56) | Stats 16 | Live Data | 10 s, rec. 60 s | Good, but **cumulative only**. Poll every minute and store snapshots to get per-minute pressure. xG coverage per league needs checking with the key. |
| Goals, cards, subs, VAR, shot events | Events 15, `cmd=shot` | Live Data | 10 s | Good |
| Corners by minute | Corner 63 | Live Data | 10 s | Good |
| Lineups, injuries | 17, 64 | Live Data | 10 s / 60 s | Good |
| Editorial briefing | Match insights 272 | Live Data | 90 s | Text only |
| **Crown O/U, pre-match and live** | Odds main 24 | Odds | 30 s | Good, current values only |
| **Crown O/U changes** | Live odds changes 25 | Odds | 1 s, rec. 5 s | Last 20 seconds only. No minute or score; join with 14. |
| **Crown in-play O/U with minute and score** | In-play odds 73, half-time 75 | Odds | 5 s, rec. 10 s | The key feed. **Only the last 3 minutes are kept**, so the tool must poll from kick-off and store every change itself. Suspension appears as a type-7 record. |
| Crown opening and closing lines, last month | Historical odds 52 | Odds | 5 min | Good for records and backtests |
| O/U records vs Crown line, last 6, last 20, H2H with Crown lines, goal-time bands, HT/FT, goals 0–4+ | Match analysis 109 | Stats | rec. 6 h | Excellent. The whole Records and Timing pages come from this one call. Goal times are 10-minute bands with 41–45 and 46–50 split out. |
| Standings | 43 | Stats | 5 s | Good |
| Crown in-play total-goals bands (0–1, 2–3, 4–6, 7+) | 124 | Odds Pro | 10 s | Good |
| In-play corners O/U | 130 | Odds Pro | 10 s | **Bet365 only**, no Crown |
| 200+ books 1x2 | 44 | Odds Pro | 60 s | Not needed for O/U |
| Betfair volumes | 46 | Betfair | 60 s | O/U **2.5 only** |
| Live animation | 242 | separate | n/a | iFrame widget only, no event data |

Gaps to plan around:

- **No Crown alternative lines.** Only Crown's main O/U line per match. The prototype derives the neighbouring lines from it and shows them in italics.
- **No referee data.** Needs a second source if wanted.
- **In-play history is not retrievable later.** Anything not recorded live is gone after 3 minutes. Start recording on day one; backtests need months of stored data or the separate Historical Database product.
- Docs are dated 2020–2026 and some may be stale. The response format looks like JSON but is not stated; the key checker confirms it.

Cost from thscore's product page (USD per month): Live Data 599, Odds 599, Odds Pro 999 (includes Odds), Stats 399. Minimum useful set: **Live Data + Odds + Stats = 1,597**. With goal bands and corners: **Live Data + Odds Pro + Stats = 1,997**. They offer a 7-day free trial through their LINE customer service.

## 4. The ten pages

Each page answers one question. A strip with the focused match's score, minute, Crown line and water, goals needed, edge and pressure is repeated on every page; nothing else is meant to repeat.

| Key | Page | Question it answers | Main contents | Sources |
|---|---|---|---|---|
| 1 | Radar 雷达 | Which match deserves my attention now? | All matches: Crown KO and live line, water, goals needed, Crown-implied vs model remaining goals, edge, 24′ pressure sparkline, DA in last 10′, flags (red card, suspended, signal, goal). Sort by minute, edge or pressure; filter all, live or watchlist. | 20, 14, 25, 73, 16 |
| 2 | Cockpit 主控 | What is happening, and what is Crown offering? | Score, events, stat comparison, Crown O/U ladder with fair prices and EV, first-half O/U, goal bands, corners, plain-language read. | 14, 15, 16, 73, 75, 124, 130 |
| 3 | Pressure 压力 | Is a goal coming, and is the pressure real? | Minute-by-minute momentum, rolling DA/min vs pre-match expectation, pressure index and tempo, 5/10/15′ windows, shot timeline sized by xG, xG race. | 16 per minute, 15 shot, 63 |
| 4 | Line 盘口 | How has Crown moved, and is it ahead of or behind the play? | Line and water through the match with goals and suspensions, change log with reasons, opening → kick-off movement (升盘/降盘), first-half log, Crown vs Macau, Bet365, Pinnacle, SBOBET, 188bet in implied goals, Betfair 2.5. | 73, 75, 25, 24, 46 |
| 5 | Pricing 定价 | What should the price be, and where is the edge? | Remaining-goals distribution (model vs Crown), model derivation step by step, fair price, win/push/lose chances and EV for each line, Kelly/4 stake, what-if scenarios. | derived |
| 6 | Timing 时段 | When do these teams score and concede, and what's left? | 10-minute goal bands for both sides with played bands faded, share of goals still to come, goals per match, 1H/2H split, HT/FT grids. | 109 |
| 7 | Records 盘路 | How do these teams do against Crown's line? | Over/push/under by total, home, away, full time and first half; last six; last ten with lines and scores; head to head with Crown lines; table. | 109, 43 |
| 8 | Intel 情报 | Who is on the pitch, who is missing, what changed? | Formation diagram with subbed-off players marked, absences with key-player flags, substitutions tagged attacking/defensive, venue, weather, rest days, next match, briefing. | 17, 64, 15, 20, 272 |
| 9 | Signals 信号 | Which of my setups are firing across all matches? | Rules as checklists (late goal over, first-half over, model edge, Crown lags Pinnacle, red card chase, dead-game under) with on/off, trigger feed, matches one condition away. | derived |
| 0 | Ledger 注单 | What do I hold, and how do I hedge? | Open bets with live status, settlement table by final total with model chances and EV, hedge at Crown's live price, bet ticket with Kelly/4, today's P&L, ROI, closing-line value, stop-loss bar, quarter-line settlement guide. | local + 73 |

Keyboard: `1`–`0` pages, `↑↓`/`J K` select on the radar, `Enter` focus, `[ ]` step through the watchlist, `W` watch, `F` filter, `S` sort, `B` bet ticket, `L` language, `O` odds format, `M` mute, `Space` pause, `N` page notes, `?` help.

## 5. The four styles

All four show the same ten pages and data, so the comparison is about presentation only.

| | Style | Best for | Structure |
|---|---|---|---|
| A | Terminal 终端 | Keyboard-only pros, big monitors | Function-key bar, context line, 12-column tiled panes, status line. Densest. |
| B | Desk 交易台 | Pros who click as much as type | Icon rail, chart-led cards, and a right dock that always holds Crown's price, the edge and the bet ticket. |
| C | Analyst 分析报告 | Daytime prep, newer players, explaining to others | Light report: page question, one-line verdict, plain-language reads beside numbered figures. |
| D | Second screen 第二屏 | Next to the TV or on a tablet | Ticker on top, one giant hero per page, big tiles, details below, big number dock. |

**Chosen direction (2026-11-27): E · Hybrid 混合**, now the default view (Chinese UI by default, `L` switches to English). It combines:

- **From A Terminal:** dense 12-column panes, the 1–0 key bar and the status line.
- **From B Desk:** the right dock that never changes, with Crown's live line and water, goals needed, Crown-implied vs model goals, the edge, the bet ticket and the latest triggers.
- **From C Analyst:** a verdict bar on every page with the page's question, a one-line verdict and up to three plain-language reads.
- **From D Second screen:** the ticker of other live matches under the key bar, one click to switch focus.

Styles A–D stay in the prototype for comparison (← →).

## 6. The pricing model (prototype version)

1. Pre-match total = the goal expectation that makes Crown's kick-off line and water fair after removing the margin (Poisson).
2. × share of goals still to come. Goals get more frequent as the match goes on, so time left is weighted towards the end.
3. × tempo: the last 15 minutes of dangerous attacks, shots, shots on target and corners against what the pre-match line implied, shrunk towards 1.
4. × red cards (+8% each) × score state (one-goal game after 60′ +6%, 0-0 after 60′ −3%, three-goal margin −10%).
5. Price every line with Asian settlement (quarter lines split in halves), compare with Crown's water, show EV per ฿1 and Kelly/4 capped at 2% of bankroll.

These weights are placeholders. Before anyone stakes money on the edge column, calibrate them on stored in-play data (section 7) and track closing-line value.

## 7. How to build it for real

- **Backend poller** on your server polling within thscore's limits: 14 every 2 s, 25 every 5 s, 73 every 10 s, 75 every 15 s, 16 and 15 every 60 s, 63 every 30 s, 17 every 90 s, 109 every 6 h per match. One poller serves every user, so cost and rate limits don't grow with users.
- **Store everything** (a time-series table per feed): every Crown change, a stats snapshot per minute, events. This is what makes pages 3–5 and 9 possible and builds the backtest set.
- **Compute** pressure, tempo, implied goals and fair prices on the server; **push** updates to browsers over a WebSocket.
- **Frontend**: the chosen style, with the same ten pages, keyboard map and settings as the prototype.
- **Hosting**: per your infra rules, bind the service to `127.0.0.1` and publish it through Nginx Proxy Manager; don't take ports 80/443 directly.

## 8. Decisions for you

1. ~~Which style, or which mix?~~ Decided: E · Hybrid (section 5).
2. ~~UI language default~~ Decided: Chinese, with English on `L`. Thai can be added later.
3. Plans to buy: with or without Odds Pro (goal bands, corners)?
4. Do bets stay manual logs (as in the prototype), or should the ledger import from somewhere?
5. Which leagues matter? Restricting coverage cuts noise, and some thscore fields (xG) may only exist for top leagues.
6. Legal check for the Thai market. Thailand's gambling law restricts most betting. A data and analysis tool is not a bookmaker, but get local advice before promoting it.

## Sources

- thscore docs: [Getting started](https://www.thscore.info/doc/docs.shtml), [Outrights 138](https://www.thscore.info/doc/docs_id=138.shtml), [Odds main 24](https://www.thscore.info/doc/docs_id=24.shtml), [Odds changes 25](https://www.thscore.info/doc/docs_id=25.shtml), [In-play odds 73](https://www.thscore.info/doc/docs_id=73.shtml), [Stats 16](https://www.thscore.info/doc/docs_id=16.shtml), [Events 15](https://www.thscore.info/doc/docs_id=15.shtml), [Match analysis 109](https://www.thscore.info/doc/docs_id=109.shtml), [Goals in-play 124](https://www.thscore.info/doc/docs_id=124.shtml), [Corners in-play 130](https://www.thscore.info/doc/docs_id=130.shtml), [Betfair 46](https://www.thscore.info/doc/docs_id=46.shtml), [Products and prices](https://www.thscore.info/products/football.shtml)
- Reference sites: [titan007 analysis page](https://zq.titan007.com/analysis/3000543cn.htm), [jihai8 live scores](https://www.jihai8.com/zq/)
- In-play tools reviewed: [InPlayGuru scanner stats](https://inplayguru.com/guide/in-play-scanner/stats-and-data-explained), [Overlyzer](https://apps.apple.com/app/id1570868586), [BetMines tools](https://betmines.com/vip/football-betting-tools), [SSTrader models](https://sstrader.gitbook.io/sstrader-tutorials/how-to-build-a-sports-betting-models-with-sstrader.com), [Stats Perform on xG in betting](https://www.statsperform.com/resource/expected-goals-in-sports-betting/)
