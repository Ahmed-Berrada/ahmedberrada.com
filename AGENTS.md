# AGENTS.md

## Project snapshot
- Portfolio for ahmedberrada.com. Goal: a recruiter knows within 10 seconds who he is, what job he wants, his proof
  and how to reach him. Headline: "Software & AI engineer" (AI is his ESIEA major), open to a permanent role (a CDI) in Paris from
  September 2027 or a role abroad with visa sponsorship (he needs one everywhere outside France; not Morocco). No phone
  number anywhere public, site or CV PDFs. Targets the
  best-paid roles (finance first, then AI and maths). Siemens Mobility is the flagship story; the slogan
  "Right first. Then fast." is a subtitle.
- Home page, in this order: Hero (name largest, role with trading and market systems first, permanent-role line,
  proof in plain words, Email / CV / a 15-minute call; Crosstown graph beside it; it must fit 1280x720, checked by the
  smoke test) -> Proof strip (three figures, each linked to its section) -> Work (Order Book, VolArena, Monte Carlo
  pricer, then a "More work" list) -> Siemens (project + dated path) -> Writing (title, hook, date) -> About (intro,
  two-line metro map, education with the AWS certification, tools, languages; `#background` still lands there) ->
  Contact (email, copy, then one row: call, LinkedIn, GitHub, CV). No scroll rail: the nav marks the section being
  read (`src/lib/useActiveSection.ts`). Three interactive pieces (owner's choice, 11 Dec 2026): the hero graph, the order-book demo and the
  Monte Carlo simulation in the pricer card (both demos behind a button on phones, both start only when asked); the
  VolArena figure and the pricer speed-up chart are static. Every number appears once per depth: a
  figure in the proof strip leaves its card (a card's figure may carry the numbers its facts summarise in words).
  Length with three cards (owner's choice, 9 Dec 2026): about 6,200 px on desktop, about 11 phone screens (the hero graph is 440px tall below xl so its 21 stations stay readable); do not
  let it grow.
- Stack: Next.js 16 App Router, React 19, TypeScript strict, Tailwind v4, vitest. Deployed on Vercel.
- Two languages: English at `/`, French under `/fr`. Route groups `(en)` and `(fr)/fr` each have their own root layout
  (`<html lang>`), both using `components/RootShell.tsx`. Pages are thin: they call `components/*Page.tsx` with a `lang`.
- No contact form (removed on purpose): email, a booking link (`LINKS.booking`, a plain cal.com link, never an embed),
  LinkedIn, GitHub and the CV PDF of the page's language (`public/cv`).

## Content rules (the site's credibility depends on them)
- All copy lives in `src/content`: `en.ts` is the source, `fr.ts` is typed against it (`Dict`), case studies in
  `work.en.ts` / `work.fr.ts`, notes in `writing.en.ts` / `writing.fr.ts`. `content.test.ts` checks that both languages
  have the same shape, placeholders, figures and valid internal links. Change both languages together.
- Typography is applied at load by `src/content/index.ts`: a no-break space between a number and its unit in both
  languages ("996 ns"), and in French also before `? ! : ;` and inside thousands ("26 749 413"). Write plain spaces.
  English uses "90%", French "90 %".
- Every number must trace to the CV (v3), a repository README or CI, or `src/content/bench` (measured with
  `scripts/bench-lob-engine.sh`). Do not round up, merge projects or quote a figure under a project it does not belong to:
  Order Book is one project built twice: **lob-engine** (C++17, archived) is its prototype and owns the laptop
  latency figures (149 ns median); the Java engine (Order_Book repo) owns the correctness work and its own figures from
  the repo's `docs/performance.md` (shared 4 vCPU cloud machine, JMH error bars 10 to 40%, closed loops). Always say
  which version a number belongs to, and never compare the two machines' numbers. `/work/lob-engine` redirects to `/work/order-book`.
- Quote the first published lob-engine figures next to the reproduced ones, and say which is which. The README did not
  record the hardware of the first run; the reproductions are from an HP ProBook 450 G7 (i7-10510U, powersave governor, no pinning).
- Siemens work is internal: only what the CV says. Illustrative frames are labelled as such. No real frames or code.
  On Crosstown, Hitachi Rail is the CBTC contractor (public); Siemens Mobility supplies the radio gateway (the CRG), the
  onboard radio equipment and the ATS. Say only Siemens' part, never describe a partner's scope. The home page presents
  it as "a Siemens Mobility project in 5G technology, first deployed on New York's subway" (owner's decision,
  10 Dec 2026). Never "Siemens' first 5G project": that claim is not publicly sourced. The acronym CRG stays out of the hero, the proof strip and the
  Siemens section of the home page; it lives in the case study. The tool's 9 users are the validation team in
  Châtillon and the software team in Pune (5 developers, 4 trained non-developers): never "9 engineers".
  Say plainly what was his (the simulator, the test bench) and what was the team's; he does not write the safety code.
- The C++ prototype pools its orders but is not allocation-free (id map, new levels, trade vectors): never claim
  "no allocation" for it. Name the benchmark's limits rather than hide them.
- No invented testimonials, logos or client claims. The AWS Certified AI Practitioner line sits in About (owner's choice, 9 Dec 2026); the `/consulting` page stays off the site.
- Projects shown: Order Book (Java engine leads, the archived C++ prototype in one line), then VolArena (live,
  pre-registered volatility-forecasting benchmark). VolArena's figures come from `src/content/bench/volarena-v1.json`, a
  copy of the repo's frozen `docs/findings.json` (commit in `volarena.ts`): always call them backtest, descriptive; never
  "beats" without "in backtest"; the confirmatory test is the live one (first look 2027-02-27). Third card: the Monte Carlo GPU pricer,
  linking to its note (no case study). Its figures come from `src/content/bench/pricer.ts`, a copy of the repo's
  `results/gpu-rtx4050-laptop.json`: every timing names its card (RTX 4050 Laptop GPU, shared, float64) and its date.
  A run on another card (for example a Tesla T4) goes on the site only once its result file is in the repository.
  "More work" lists Mizan (nutrition and training app), hikaya and the market data pipeline (code public, service not hosted:
  say so; its old URLs still redirect (307) to `#work`): a name, a sentence, a repository link, no figures. Never list the Risk Monitoring Dashboard: the owner did not build it. Any other
  project gets a place only once it ships, after a GitHub audit; no placeholder.
- Case studies and notes end with `PageEnd` (next page, email, CV). Errors render `ErrorPage` per language; the 404 sits
  inside `SiteShell`.

## Design direction (keep it)
- Whiteprint greys + true ink + one safety yellow, in a light and a dark theme (tokens in `src/app/globals.css`;
  `src/lib/contrast.test.ts` holds the contrast floors for both). Yellow means "here and now" only: the availability
  mark, the section being read in the nav, the current step and the next stop, the train under the pointer, a
  message in flight in the diagrams. Always a fill beside ink; `--accent-ink` for a stroke or text; never a hover
  colour. `--ui` is the grey for strokes that carry information (button borders, the Siemens line of the metro map);
  `--line` / `--line-2` are decorative. `--bid` / `--ask` only inside market-data instruments, with the letters B / A
  and prices in ink over the depth bars: never colour alone. Instruments sit on `--sheet` with a 1px border, no shadow.
  No hard-coded hex in components: canvases read the CSS variables and redraw on `themechange`. The theme follows the
  system unless the reader uses the nav toggle (`components/ThemeToggle.tsx`, remembered; applied before paint by the
  script in `RootShell`). Share images stay light. Type: Bricolage Grotesque (display), Instrument Sans (body),
  Martian Mono inside instruments.
- The hero is the one bold moment: `TrainGraphCanvas` (New York's Crosstown line, 21 real station names in
  `src/content/crosstown.ts`, an illustrative timetable, labelled as such) and `ProximityText` on the name.
- One type scale, in `@theme` of `globals.css`: `text-micro` (12px, single-line data in instruments only), `text-label`
  (13), `text-small` (14), body (17, the default), `text-prose` (18, articles), `text-lead`, `text-kpi`, `text-h3`,
  `text-h2`. No `text-xs`, `text-sm` or `text-[..px]` in components. One layout grid: sections that split use
  `lg:grid-cols-12 lg:gap-x-6` (text on 5 columns, the instrument from column 7; Writing 4 + 7; About 4 / 5 / 3), never
  a one-off `lg:grid-cols-[...]`. `src/lib/design-system.test.ts` enforces all three (type, grid, no hex colour).
- Page titles use `text-h1` (case studies, notes, /writing, 404); the hero name alone is larger (`text-display`).
  Titles inside sections use `text-title`. Case studies and notes sit on the same 12-column grid: header on 8 columns,
  the facts rail on the last 4, the body across the width. One button: `.btn` (solid, the main action) and
  `.btn-quiet`, sizes default (48px) and `.btn-sm` / `.demo-button` (36px); defined in the components layer so
  utilities win. Work-card figures sit in `components/FigureFrame.tsx`, like the live instruments.
- Avoid template tells: no uppercase eyebrows, no 01/02 numbering unless the content is a sequence, no `A · B · C`
  meta strings, no arrow glyphs on links, no icon set, no fade-up on every section. Links use `.link`.
- Demos start only when asked (order book, Monte Carlo). The Monte Carlo simulation runs in a Web Worker
  (`src/lib/montecarlo.worker.ts`) and is paced by time (about 3 s), not by CPU. Everything animated pauses off-screen
  and, under `prefers-reduced-motion`, runs no animation loop at all. Demo buttons use `.demo-button`.
- The radio demo takes input from its own field, never from a window-wide key listener. Hover state must survive a
  frame getting shorter (guard indexes against the current frame).
- Large statistics never animate through wrong values.
- English pages say "permanent role", never "CDI" (French jargon); French pages keep "CDI".
- Scrollable regions use `.scroll-x` with `tabIndex={0}` and a label; `components/ScrollStops.tsx` drops the tab stop
  once the page runs if the region does not overflow. Table columns whose cells all start with a digit are
  right-aligned (`components/Blocks.tsx`).
- The hero carries a plain-words proof line; the Siemens section on the home page avoids acronyms beyond CBTC (they
  live in the case study). The radio demo shows a two-car New York subway train and labels every device in plain
  words; typing `sl` in its field sends an original ASCII steam locomotive across (a wink, never the main visual).
- The radio demo is a figure in the Siemens case study (`radio-link`); the Monte Carlo lab and speed-up chart are
  figures in their note (`mc-lab`, `mc-speedup`) and sit in the pricer card. The lab draws two panels from the worker's
  frames: the paths as a fan (90% and 50% bands, median, strike, terminal histogram) and the estimate converging on
  Black-Scholes with its 95% interval on a log scale; yellow marks only the latest estimate. `components/figures/Figure.tsx` maps the ids.

## Code map
- `src/lib/traingraph.ts`: Marey train graph model. `src/lib/orderbook/*`: price-time priority book and seeded flow.
- `src/lib/montecarlo.ts` + `mcsim.ts` + `montecarlo.worker.ts`: estimator, demo simulation, worker.
- `src/lib/crc.ts`: CRC-32/MPEG-2 (checked against `0x0376E6E7`); `src/lib/radioframe.ts`: the illustrative frame.
  `src/lib/seo.ts`: canonical host, hreflang, JSON-LD. `src/lib/format.ts`: cached number formatters, `fill`.
- `src/content/bench/*.json`: measured benchmark runs (source of the results table and histogram), checked by
  `bench.test.ts`; `src/content/bench/pricer.ts`: the GPU pricer's recorded benchmark (machine named), checked by `pricer.test.ts`.
- `components/figures/*`: figures referenced by id from case-study blocks (`Figure.tsx` maps ids).
- Share images are generated per page (`opengraph-image.tsx` next to each route; `src/lib/og.tsx`).
- `src/lib/feed.ts`: RSS feed of the notes, served at `/writing/feed.xml` in each language.

## SEO and hosting
- Canonical host is `https://www.ahmedberrada.com`; the apex redirects to it (`next.config.ts`). Every page has a canonical
  tag and hreflang (en, fr, x-default); the sitemap lists all pages in both languages with dates from the content.
- A not-found file sits inside each dynamic segment (`[...slug]`, `work/[slug]`, `writing/[slug]`) so 404s render in the
  language's layout.

## Security and quality gates
- `next.config.ts` sends a CSP and the usual security headers. Pages are static, so inline scripts stay allowed; anything
  new from another origin (a font, a script, an API) must be added to the CSP or it will be blocked.
- `content.test.ts` keeps titles (≤ 70, home ≤ 60) and descriptions (≤ 160) short enough for search results.
- `scripts/smoke.mjs` (run in CI) fails on a non-200 page, not exactly one h1, overflow, console errors, a failed asset
  or any axe violation, and checks the feeds, redirects, localised 404s, both demos and the mobile menu. Standalone links use `link link-tap` for a 24px hit area; links inside sentences use `link` only.

## Workflows
- `npm run dev`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run smoke`. Do not read `node_modules`.
- Commit and push every small change. Work on a branch, check the Vercel preview, then merge to `main`.
