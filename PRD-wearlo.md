# Product Requirements Document
## AI Digital Closet & Outfit Recommendation Platform
**Working title:** [Your App Name] — *(inspired by Alta Daily, built code-first / LLM-free for v1)*

**Version:** 1.0
**Owner:** Pinkesh
**Status:** Draft for build

---

## 1. Overview & Vision

A mobile-first web app that lets users digitize their wardrobe, get daily outfit suggestions based on weather and occasion, track what they wear, and plan travel packing — without needing any paid AI API in the core loop. The system uses classical computer vision (background removal, color extraction) and a deterministic rules engine for outfit matching, keeping marginal cost near-zero and full control over the recommendation logic.

**Positioning vs. Alta Daily:** same user problem (decision fatigue around getting dressed, an underused wardrobe), different approach — rule-based and self-hosted instead of LLM-and-affiliate-network-dependent. This makes it cheaper to run, easier to reason about/debug, and a strong portfolio piece demonstrating both full-stack and applied-CV skills.

---

## 2. Problem Statement

- People own more clothes than they actually wear and forget what's in their closet.
- Deciding what to wear daily is repetitive decision fatigue.
- Packing for trips is manual and error-prone.
- Existing solutions (Stitch Fix, Alta, Gensmo) are either subscription-heavy, LLM-API-cost-heavy, or focused on *new* purchases rather than *using what you own*.

---

## 3. Goals & Success Metrics

| Goal | Metric | V1 Target |
|---|---|---|
| Users digitize their closet | Avg. items per user | 15+ items in first week |
| Daily engagement | DAU/MAU on outfit suggestion screen | 25%+ |
| Retention hook works | 7-day outfit-logging streak completion | 20% of active users |
| Wardrobe utilization insight lands | % users who view "least worn" analytics | 40%+ |
| Cost stays near-zero | Monthly infra + API cost per 100 active users | < $10 |

---

## 4. Target Users

- **Primary persona — "Wardrobe Maximizer":** owns a lot of clothes, wants to rediscover and re-combine what they already have, cares about not repeating outfits.
- **Secondary persona — "Efficient Dresser":** wants the daily decision made for them fast (weather-based, one-tap), low interest in browsing.
- **Tertiary persona — "Trip Packer":** uses the app mainly around travel planning, low daily engagement otherwise.

---

## 5. Scope

### In scope for V1 (fully LLM-free)
- Closet item upload with background removal + color/category tagging
- Manual category correction UI
- Rule-based daily outfit generation (weather + occasion filter buttons)
- Outfit logging, calendar view, wear-count analytics, cost-per-wear
- Basic travel packing list generator
- Auth, profile, image storage

### Out of scope for V1 (explicitly deferred)
- Freeform natural-language prompts ("date night in Paris") — needs an LLM, deferred to Phase 6
- Virtual try-on / AI-rendered outfit images — expensive, deferred indefinitely
- Affiliate shopping / brand partnerships — deferred to Phase 5
- Social features (sharing, following)
- Native mobile apps (V1 is responsive web)

---

## 6. Functional Requirements

### 6.1 Closet Management
- FR1.1: User uploads a photo of a clothing item (camera or gallery).
- FR1.2: System removes background automatically (`rembg`), returns a cropped, transparent-background image.
- FR1.3: System extracts dominant color(s) automatically (`colorthief`/`extcolors`).
- FR1.4: User selects category from a fixed taxonomy (Top, Bottom, Dress, Outerwear, Shoes, Accessory) via dropdown/chips — manual for V1, auto-suggested later.
- FR1.5: User can edit/delete any closet item.
- FR1.6: User can filter/search closet by category, color, "most/least worn."

### 6.2 Outfit Generation Engine (rule-based)
- FR2.1: System fetches current/forecast weather for the user's location.
- FR2.2: System filters closet items by weather-appropriateness (temperature thresholds, rain flag).
- FR2.3: User selects an occasion tag (Casual / Work / Date / Formal / Travel) via buttons — replaces freeform prompts for V1.
- FR2.4: System composes a valid outfit (1 top + 1 bottom OR 1 dress, + shoes, + outerwear if cold) using:
  - Category-slot rules (what combination is "complete")
  - Color-compatibility scoring (complementary/analogous via HSV hue distance)
  - Recency penalty (deprioritize items worn in the last N days, using logged history)
- FR2.5: User can regenerate/shuffle for an alternative combination.
- FR2.6: User can save a generated outfit or mark it "worn today" (auto-logs).

### 6.3 Outfit Logging & Analytics
- FR3.1: Calendar view showing logged outfits per day.
- FR3.2: Wear-count per item, auto-computed.
- FR3.3: Cost-per-wear (requires optional purchase price field on item).
- FR3.4: "Most worn" / "least worn" / "never worn" views.
- FR3.5: Outfit streak counter (consecutive days logged).

### 6.4 Travel Packing
- FR4.1: User inputs destination, trip dates, and a list of planned occasions/activities.
- FR4.2: System fetches destination weather forecast.
- FR4.3: System generates a packing list by pulling weather- and occasion-appropriate items from the closet, using the same rules engine as daily outfits, expanded across multiple days with de-duplication logic (e.g., don't repeat the same top on consecutive days unless the wardrobe is small).

### 6.5 Account & Settings
- FR5.1: Email/password + OAuth signup/login (JWT).
- FR5.2: Profile: home location (for default weather), unit preference (°C/°F).
- FR5.3: Data export/delete (privacy basics).

---

## 7. Non-Functional Requirements

- **Performance:** background removal + tagging pipeline should process a single upload in under ~5 seconds on modest hardware (async job with a "processing…" state acceptable).
- **Scalability:** image-processing jobs must be queued (Celery + Redis), not run inline in the request/response cycle.
- **Security:** signed, expiring S3 URLs for private closet photos; JWT auth; input validation on all uploads (file type/size limits).
- **Reliability:** if the background-removal job fails, fall back to the original uncropped image rather than blocking the upload.
- **Cost:** no per-request paid API calls in the core loop (V1 constraint, by design).
- **Accessibility:** basic WCAG AA compliance on core flows (forms, buttons, contrast).

---

## 8. System Architecture

Built on your existing stack — no new ecosystem to learn.

```
┌─────────────────┐        ┌──────────────────────┐        ┌────────────────┐
│  Next.js/React   │◄─────► │  Django + DRF API    │◄─────► │   PostgreSQL    │
│  (TS, Tailwind,  │  REST  │  (auth, CRUD, rules  │        │  (users, items, │
│  Zustand, Framer)│        │   engine, endpoints) │        │  outfits, logs) │
└─────────────────┘        └──────┬───────────────┘        └────────────────┘
                                   │
                     enqueue job   │
                                   ▼
                         ┌──────────────────┐        ┌────────────────┐
                         │  Celery worker     │──────► │   AWS S3        │
                         │  (rembg, color     │        │  (item images)  │
                         │  extraction, opt.  │        └────────────────┘
                         │  classifier)       │
                         └──────┬────────────┘
                                │
                                ▼
                       ┌──────────────────┐
                       │  Redis (broker +   │
                       │  recency-penalty   │
                       │  cache)            │
                       └──────────────────┘

External: Weather API (OpenWeatherMap free tier)
```

**Backend:** Django + DRF (matches your existing stack)
**Async processing:** Celery + Redis — required so image uploads don't block the request thread
**Database:** PostgreSQL — relational fit for structured closet/outfit data
**Storage:** AWS S3 for images
**CV pipeline (all local, no API cost):**
- `rembg` — background removal
- `colorthief` / `extcolors` — dominant color extraction
- `colorsys` (stdlib) — HSV hue-distance color-matching math
- Optional later: a local Hugging Face fashion classifier for auto-category-tagging (still zero API cost — self-hosted inference)
**Frontend:** Next.js + React + TypeScript + Tailwind + Framer Motion + Zustand (matches your stack)
**Auth:** JWT (matches your existing pattern)
**Weather:** OpenWeatherMap free tier (1,000 calls/day) — cache by location for a few hours to stay well within limits

---

## 9. Data Model (core entities)

```
User
 ├─ id, email, password_hash, location, unit_preference, created_at

ClosetItem
 ├─ id, user_id (FK), image_url, category, dominant_color,
 │  purchase_price (nullable), brand (nullable, optional manual field),
 │  season_tags (e.g. summer/winter/all), created_at

Outfit
 ├─ id, user_id (FK), occasion_tag, generated_at
 ├─ OutfitItem (join table): outfit_id, closet_item_id

OutfitLog
 ├─ id, user_id (FK), outfit_id (FK, nullable if custom), worn_date

WishlistItem  [Phase 5]
 ├─ id, user_id (FK), name, url, target_price, current_price, added_at

TravelPlan
 ├─ id, user_id (FK), destination, start_date, end_date, occasions[]
 ├─ PackingListItem: travel_plan_id, closet_item_id, day_assigned
```

---

## 10. Key API Endpoints (DRF)

```
POST   /api/auth/register/
POST   /api/auth/login/

POST   /api/closet/items/            # upload item → enqueues processing job
GET    /api/closet/items/             # list, filterable by category/color/worn-count
PATCH  /api/closet/items/{id}/        # correct category/color manually
DELETE /api/closet/items/{id}/

GET    /api/outfits/generate/?occasion=work&date=2026-07-27
                                       # returns a rule-based outfit suggestion
POST   /api/outfits/{id}/log/         # mark as worn today
GET    /api/outfits/history/          # calendar/log view

GET    /api/analytics/wear-counts/
GET    /api/analytics/cost-per-wear/
GET    /api/analytics/streak/

POST   /api/travel/plans/
GET    /api/travel/plans/{id}/packing-list/

GET    /api/weather/current/?lat=..&lon=..   # cached wrapper around OpenWeatherMap
```

---

## 11. Phase-by-Phase Build Plan

### Phase 0 — Foundation (~1 week)
- Django project + DRF setup, Postgres, JWT auth
- Next.js project scaffold, Tailwind, basic routing/auth pages
- S3 bucket + signed upload URLs
- Celery + Redis wired up (even with a no-op test task) to validate the async pipeline early

### Phase 1 — Digital Closet MVP (~2 weeks)
- Item upload endpoint → Celery job → `rembg` background removal → save processed image to S3
- `colorthief` color extraction, stored on the item
- Manual category picker on frontend (chips/dropdown)
- Closet grid view with filter by category/color
- **Deliverable:** a user can upload 10+ real clothing photos and see a clean digital closet.

### Phase 2 — Outfit Generation Rules Engine (~2-3 weeks)
- Weather API integration + caching layer
- Category-slot logic (what counts as a "complete" outfit)
- Color-compatibility scoring function (HSV hue distance, unit-tested with known color pairs)
- Occasion filter buttons wired to filtering logic
- Outfit result screen with "regenerate" and "log as worn" actions
- **Deliverable:** tapping "Today's Outfit" reliably returns a sensible, weather-appropriate combination from the user's real closet.

### Phase 3 — Logging & Analytics (~1-2 weeks)
- OutfitLog model + calendar UI
- Wear-count aggregation endpoint
- Cost-per-wear (optional price field)
- Streak counter
- **Deliverable:** the retention loop — this is the feature most likely to bring users back daily.

### Phase 4 — Travel Packing (~1-2 weeks)
- Trip creation form (destination, dates, occasions)
- Multi-day packing list generation reusing the Phase 2 rules engine, with a de-duplication constraint across days
- **Deliverable:** a user can plan a 4-day trip and get a sensible packing list pulled from their own closet.

### Phase 5 — Wishlist & Monetization (~1-2 weeks, optional/parallel)
- Wishlist CRUD
- Manual price-check job (Celery beat, scheduled) or third-party price-tracking API
- Affiliate link wrapping (e.g., via an existing affiliate network) instead of building brand partnerships from scratch
- **Deliverable:** basic monetization hook, without the multi-thousand-brand integration burden Alta carries.

### Phase 6 — Optional LLM Add-On (freeform prompts) (~1 week, deferred)
- Add a single endpoint that takes a freeform prompt ("date night in Paris"), calls a cheap Flash-tier LLM (Gemini Flash-Lite or GPT-5.6 Luna) to extract structured filters (occasion, formality, season), then hands off to the *same* Phase 2 rules engine.
- Keep this isolated — one endpoint, one small function — so the LLM is additive, not load-bearing.

### Phase 7 — Polish & Scale (ongoing)
- Auto-category classification (self-hosted fashion classifier) to remove the manual tagging step
- Performance tuning, caching, monitoring
- Only consider virtual try-on / image generation here, and only if cost/usage data justifies it

---

## 12. Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Background removal quality poor on messy real-world photos | Test `rembg` early against real user-style photos (not studio shots); fall back to manual crop tool if needed |
| Manual category tagging causes drop-off at onboarding | Keep it to one tap via chips, not a multi-field form; auto-suggest a likely category from color/shape heuristics if feasible |
| Rule-based outfit logic feels repetitive/robotic | Add weighted randomness + recency penalty early, not as an afterthought |
| Users have very small closets (few items) → weak recommendations | Set a minimum-items threshold and prompt "add more items" rather than generating a poor outfit |
| Scope creep toward Alta's full feature set | Explicitly time-box V1 to Phases 0-4; treat 5-7 as post-MVP |

---

## 13. Tech Stack Summary

| Layer | Choice |
|---|---|
| Backend | Django + DRF |
| Async jobs | Celery + Redis |
| Database | PostgreSQL |
| Storage | AWS S3 |
| Background removal | `rembg` (local, free) |
| Color extraction | `colorthief` / `extcolors` (local, free) |
| Color-matching logic | Python stdlib `colorsys` |
| Weather | OpenWeatherMap (free tier) |
| Frontend | Next.js, React, TypeScript, Tailwind, Framer Motion, Zustand |
| Auth | JWT |
| Optional Phase 6 LLM | Gemini Flash-Lite or GPT-5.6 Luna (single isolated endpoint only) |

---

## 14. Open Questions

- Fixed occasion taxonomy — is 5 categories (Casual/Work/Date/Formal/Travel) enough, or does your target user need more granularity?
- Should cost-per-wear be a launch feature or a fast-follow (it requires users to enter purchase price, an extra step)?
- Auto-category classification (self-hosted classifier) — worth building for V1, or is manual tagging acceptable through Phase 4?