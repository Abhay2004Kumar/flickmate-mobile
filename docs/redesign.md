# FlickMate audit and delivery checklist

## Before implementation

The App Router has home, separate movie and TV indexes and detail pages, Discover, search, watchlist, community, discussion and quiz detail, profile, settings, signup and auth error, help, contact, privacy and terms. The API tree also covers badges, points, polls, replies, payments, email, diagnostics and seeding. There were no route error boundaries or automated route tests.

* Keep Google JWT sessions and the Prisma adapter, TMDB list and search clients, React Query, shadcn controls, review editor and nested community tools, quizzes, donations and email workers. External integrations require runtime verification. No production writes are needed for the audit.
* Device detection delays the navigation and duplicates detail, home, search and watchlist behavior. Desktop home mixes promotion with a small catalog. Mobile and desktop actions diverge. Existing charcoal tokens are a good base. Footer social links go nowhere, scroll effects and star glow compete with artwork.
* TMDB title and person search exists but the UI normalizes away people. Genre filtering on the indexes is page-local. The original TMDB host timed out here. The alternative api.tmdb.org returned real catalog records. Gemini generates titles before lookup, accepts loose matches, defaults confidence and substitutes static recommendations on errors. It can also fail during module import.
* MongoDB stores watchlist, watched and favorites as separate per-user arrays of internal ObjectIds. The watchlist PUT only logs, and browser watched flags are device-local. Counting documents understates profile totals. Reviews reference internal IDs, with application duplicate checks, likes, comments and partial spoiler protection. Follow and preference models exist. Public profiles, verdicts, collections, release reminders, subscription filters and moderation need working surfaces.
* Settings retain privacy in JSON but have hardcoded region defaults. Account deletion only signs out. Some diagnostic, seed and mail routes lack access controls. Avoid exposing credentials, emails, private lists or raw service errors. Nullable unique IMDb IDs on MongoDB need care for titles without external IDs. Keep existing indexes and records intact.

## Design direction

Use the artwork hierarchy and ranked discovery on [Netflix](https://www.netflix.com/), the regional release and tracking focus of [MocTale](https://www.moctale.in/about-us) and the diary, spoiler and privacy patterns on [Letterboxd](https://letterboxd.com/). Give FlickMate a distinct play mark, crimson actions, aligned poster rails, and one responsive layout.

## Implementation checklist

Checks here describe the code in the workspace. Live rollout and outstanding checks are tracked separately below.

- [x] **1. Audit and design system.** Shared shell, typography, play mark, color and spacing rules, posters, title facts, loading and retry states, route error handling and reduced motion support. See `app/browse.css`, `app/cinema.css` and `components/cinema.tsx`.
- [x] **2. Navigation, home and search.** Sticky responsive navigation, search overlay with keyboard controls, recent searches and filters, person pages, genre browsing, public collections, anime and paged catalog routes. Spotlight combines an editorial TMDB movie ID with up to four current weekly titles. Set `NEXT_PUBLIC_FEATURED_MOVIE_ID` before building to replace the opening selection, *Dune: Part Two*. Lazy rails support scrolling, quick saves and larger result pages.
- [x] **3. Discover.** Nine selectable moods, combined filters, natural language and up to eight requests of follow-up context. Gemini proposes filters validated with Zod. A local parser handles common requests if Gemini fails. TMDB supplies the title records, availability and metadata. Reasons use the match criteria. No percentage score is assigned.
- [x] **4. Title pages.** Shared movie and TV layout with trailer, credits, seasons where applicable, regional viewing options, related titles, library controls, feedback and reviews. AI insights use restricted tone, pace and focus values with a metadata fallback. Spoiler-marked reviews require deliberate reveal. Warnings and ratings depend on source coverage. A US fallback certificate is labeled.
- [x] **5. Community.** Member pages, privacy rules, following, reviews from followed accounts, comments, likes, helpful votes, reports and a moderator queue. Trending discussions rank the latest 100 threads from the last 30 days by replies and likes. A deterministic MongoDB key allows one editable verdict per user and title. Aggregates use submitted votes.
- [x] **6. Watchlist and collections.** Preserve existing saved, watched and favorite IDs. Add watching and dropped states, filters, preference-aware Random Pick, and optional import of old browser watched flags. Private-by-default collections support renaming, ordering, removing titles, publishing, sharing and deletion. A collection holds up to 250 ordered title keys.
- [x] **7. Streaming and releases.** Region and subscription preferences, movie and TV browsing, recent digital releases on subscription services, a monthly release calendar and private in-app reminders. Future provider dates depend on confirmed records as described below.
- [x] **8. Personalization and polish.** Home uses watched titles, watch history, favorites, saved items, verdicts, genres, streaming preferences and recent discovery genres. The latter stay in browser session storage. Related rails appear when there is a seed and enough metadata. New users get general recommendations. Existing discussions, polls, quizzes, profiles and settings remain accessible.

## How to interpret the data

- India is the default region. Popular in India uses TMDB popularity for Indian-origin titles. Trending suggestions use weekly catalog trends. Neither measure comes from FlickMate traffic. Typo matching is limited to supported suggestions.
- Moods and requests such as “less violent” use genre and metadata heuristics. They cannot guarantee content suitability. Review spoiler protection depends on the author's flag.
- Current streaming results depend on regional TMDB provider data powered by JustWatch. New This Week uses recent digital release dates plus current subscription availability. A digital date can include rental or purchase. TV premieres use worldwide first-air dates.
- Upcoming OTT reads confirmed regional `StreamingAvailability.availableFrom` entries for the subscription platforms represented in the existing database enum. The section can be empty. The catalog does not supply a complete future subscription schedule.
- Notifications are in-app and use the saved UTC release date. There is no push or email delivery for reminders. Public reviews and explicitly published collections remain public. Watch history and watchlist sharing require the applicable settings. Friends access requires mutual following.

## FlickMate Meter and review redesign

- [x] Replace visible numeric scores and star controls with Masterpiece, Worth Watching, Casual Watch and Skip. Catalog ordering can still use TMDB metadata. No catalog score is used as a FlickMate vote.
- [x] The semicircle and legend show each choice’s share of actual votes. The center displays the most common choice, “Mixed” for a tie, or “No votes yet”. Percentages are rounded independently. Poster badges use the same rule and stay hidden until the first vote.
- [x] Selecting a verdict on a detail page saves it immediately. Selecting one in a review saves it with the text on submission. Writing a review without voting is allowed. A later vote change updates the author’s badge across title reviews and community feeds. Deleting a review leaves its verdict intact.
- [x] Keep older numeric data and older API clients compatible. Editing a review through the new composer preserves any prior numeric value. Historical scores are never converted to verdicts. This update reuses the existing Verdict model from phase 5.
- [x] Replace the old rating breakdown, review form and browser prompts with a responsive editor, spoiler controls, bylines, comment threads, helpful votes, reports and deletion confirmation. The review list loads reaction counts and current-user flags with each page. Poster grids request vote totals in batches of up to 60 titles.

## Verification

- [x] Production Next.js build, TypeScript, ESLint, Prisma schema validation and Git whitespace checks.
- [x] Eight local tests cover anonymous access, invalid criteria, title identity, anime searches and filters, runtime filtering, agreement between individual and batched verdict totals, public reviewer fields, retirement of the example feed and invalid checkout requests. Run `npm run test:catalog` against a running local server, defaulting to `http://127.0.0.1:3000`. Override the local origin with `FLICKMATE_TEST_URL`. Catalog checks require TMDB connectivity.
- [x] Separate isolated MongoDB replica set with test accounts and signed NextAuth sessions. Exercised verdict updates, follows, review moderation, helpful votes, watchlist transitions, favorites, private collection access, public ordering, subscriptions, release reminders and personalized results. This regression suite only writes to its local replica. The separate sample data operation is documented below.
- [x] Live TMDB and Gemini requests for a short comedy, titles similar to Interstellar, an underrated Indian movie and a follow-up to refine a thriller.
- [x] Chrome checks at 390, 850 and 1440 pixels on home, movie detail, watchlist, collections, member profile, own profile and settings. Checked spoiler masking, exact-name keyboard search, multi-mood discovery, the trailer dialog, Escape and carousel navigation. The same run verified live AI insights, profile privacy and review deletion.
- [x] Chrome checks at 320, 390, 850 and 1440 pixels for the meter, review editor, cards and feed. Verified vote changes, legacy rating preservation, review creation and editing, spoiler reveal, comments, likes, helpful votes, reporting, review deletion, and a TV review. Checked that links from the feed reach the review section.

## Anime

- The home shelf links to `/anime`. The old `/browse/anime` address forwards filters and search terms.
- Search by title and combine format, genre and release year. The year for a series is the year it first aired. The filters and page are kept in the URL.
- Results use Japanese-language animation from TMDB. Its TV genres group action with adventure and science fiction with fantasy. Movies have separate genre tags. Each search page checks up to two source pages per format, so narrow searches may have sparse pages.

## Production community, menus and donations

- [x] The main database now holds 12 fictional profiles and 450 example verdicts on 60 released catalog titles in the separate `DemoMember` collection. The profiles cannot sign in. Existing account, review, rating and verdict counts were verified unchanged. This addition required no index sync or reset.
- [x] Community → Reviewers shows up to 12 public members with visible reviews, ordered by their most recent review. Signed-in members can follow or unfollow them. Only member verdicts contribute to the FlickMate Meter. The example feed and switch have been removed. The DemoMember collection remains in the main database with no public API.
- [x] Production blocks diagnostic, test, mock webhook and community seed routes. The health check returns an overall status and no longer accepts test mail requests.
- [x] The desktop and mobile menus share charcoal styling, icons, destinations, account actions and active states. Mobile includes the primary navigation and scrolls on short screens. The menu and footer offer Support Us when donations are configured. Production requires live keys and an HTTPS return URL. When donations are unavailable, direct links to `/support` lead to community and contact options.
- [x] Support Us opens [Stripe-hosted Checkout](https://docs.stripe.com/payments/checkout/how-checkout-works) for one-time INR donations. The API checks the email and whole-rupee amount. Return pages verify payment state server-side. The previous card endpoint remains available for existing clients. Only signed live FlickMate donation events trigger the thank-you email flow.
- [x] Verified a ₹125 test checkout, currency, redirect to Stripe, cancellation page and unconfirmed payment handling. Expired both QA checkout sessions unpaid. No payment or receipt was sent.
- [ ] Before live donations, configure matching live Stripe keys and the webhook signing secret, set `NEXTAUTH_URL` to the canonical HTTPS origin, then rebuild and check receipt delivery. The local configuration uses test keys. The checkout burst limit is process-local.

## Pending rollout and live checks

- [ ] Back up the target MongoDB database and rehearse against a staging replica set with representative existing records. Run `npx prisma generate` and `npx prisma validate`. Review existing indexes, especially nullable unique IMDb IDs on records without IMDb metadata. Resolve conflicts before syncing. Use `npx prisma db push` on staging first. Stop on data-loss warnings. No reset, bulk import or forced index removal is required by this change.
- [ ] Verify the deployed Google OAuth callback, sign-out, real account history, and existing external mail and payment flows in the appropriate test environments. Local test sessions bypassed Google. Email workers were disabled for the production build checks.
- [ ] Check upcoming subscription releases against a maintained source of confirmed regional dates and verify reminders on a real release day. Verify third-party trailer playback under deployed embed rules.
- [ ] Apply the reviewed MongoDB changes in the target environment, deploy and smoke-test the live URLs. Production deployment was outside this workspace run.
