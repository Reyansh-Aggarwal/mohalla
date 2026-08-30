# Mohalla — App Structure

> **Mohalla** is a React Native (Expo) app for reporting and resolving stray-animal welfare cases in a neighbourhood. Users can report incidents on a live map, volunteer to resolve them, follow a community feed, and track their own impact.

---

## Tech Stack

| Concern | Choice |
|---|---|
| Framework | React Native 0.81 + Expo ~54 |
| Routing | Expo Router v6 (file-based) |
| Styling | NativeWind v4 (Tailwind for RN) + design tokens in `src/ui/tokens.ts` |
| Animations | React Native Reanimated v4 |
| Maps | `react-native-maps` |
| Backend | Supabase (Postgres + Storage + Realtime) — injectable; mock used when env vars are absent |
| Fonts | Bricolage Grotesque (display) · Instrument Sans (body) · IBM Plex Mono (mono IDs) |

---

## Directory Tree

```
the_one/
+-- app/                        # Expo Router screens (file = route)
¦   +-- _layout.tsx             # Root layout + provider tree + navigation guard
¦   +-- onboarding.tsx          # Full-screen onboarding flow (phone OTP)
¦   +-- sos.tsx                 # SOS emergency-report modal (slides from bottom)
¦   +-- volunteer.tsx           # Volunteer dashboard (slides from right)
¦   +-- (tabs)/                 # The four-tab shell
¦   ¦   +-- _layout.tsx         # Floating pill tab dock (animated marigold dot)
¦   ¦   +-- index.tsx           # Map tab — live case map (the signature screen)
¦   ¦   +-- my-reports.tsx      # My Reports tab — cases the user filed
¦   ¦   +-- feed.tsx            # Feed tab — community posts
¦   ¦   +-- profile.tsx         # Profile tab — user info + volunteer toggle
¦   +-- case/
¦   ¦   +-- [id].tsx            # Case detail screen (card push from map/feed)
¦   +-- report/
¦       +-- index.tsx           # Report wizard modal (slides from bottom)
¦
+-- src/
¦   +-- data/                   # Data layer — types, Repository interface, providers
¦   ¦   +-- types.ts            # Domain models (Case, User, FeedPost, …)
¦   ¦   +-- repository.ts       # Repository interface (the ONLY data contract for screens)
¦   ¦   +-- RepositoryProvider.tsx  # React context + useRepository() hook
¦   ¦   +-- geo.ts              # distanceMeters / isWithin helpers
¦   ¦   +-- index.ts            # Barrel — public data-layer surface
¦   ¦   +-- mock/
¦   ¦   ¦   +-- MockRepository.ts   # In-memory implementation (used without Supabase)
¦   ¦   ¦   +-- seed.ts             # Seeded fake cases, users, feed posts
¦   ¦   +-- supabase/
¦   ¦       +-- client.ts           # Supabase JS client (reads env vars)
¦   ¦       +-- database.types.ts   # Auto-generated Supabase DB types
¦   ¦       +-- storage.ts          # Upload helpers for media assets
¦   ¦       +-- SupabaseRepository.ts  # Live implementation of Repository
¦   ¦       +-- index.ts            # Barrel (re-exports isSupabaseConfigured)
¦   ¦
¦   +-- features/               # Feature modules — co-locate logic, hooks, components
¦   ¦   +-- case/               # Case detail feature
¦   ¦   ¦   +-- MediaGallery.tsx    # Horizontal photo/video gallery
¦   ¦   ¦   +-- MyReportCard.tsx    # Compact card used in My Reports tab
¦   ¦   ¦   +-- PersonCard.tsx      # Reporter / volunteer identity card
¦   ¦   ¦   +-- StatusTimeline.tsx  # Animated reported?acknowledged?resolved timeline
¦   ¦   ¦   +-- ThankAction.tsx     # "Thank the volunteer" kudos interaction
¦   ¦   ¦   +-- useCaseDetail.ts    # Hook: fetches one case + realtime subscription
¦   ¦   ¦   +-- useMyReports.ts     # Hook: fetches cases filed by the current user
¦   ¦   ¦   +-- index.ts            # Barrel
¦   ¦   ¦
¦   ¦   +-- feed/               # Community feed feature
¦   ¦   ¦   +-- CommentRow.tsx      # Single comment row
¦   ¦   ¦   +-- ComposeSheet.tsx    # Bottom sheet to write a new post
¦   ¦   ¦   +-- PostCard.tsx        # Feed post card (like, comment, expand)
¦   ¦   ¦   +-- icons.tsx           # Feed-specific icon wrappers
¦   ¦   ¦   +-- useFeed.ts          # Hook: feed list + realtime + like/comment actions
¦   ¦   ¦   +-- index.ts            # Barrel
¦   ¦   ¦
¦   ¦   +-- map/                # Live map feature
¦   ¦   ¦   +-- CaseCallout.tsx     # Map callout bubble shown on pin tap
¦   ¦   ¦   +-- CasePin.tsx         # Animated map pin (category + SOS variants)
¦   ¦   ¦   +-- CategoryGlyph.tsx   # SVG category icon inside a pin
¦   ¦   ¦   +-- FilterBar.tsx       # Status + category filter chips above the map
¦   ¦   ¦   +-- FloatingActions.tsx # Floating "Report" and "SOS" buttons
¦   ¦   ¦   +-- mapStyle.ts         # Custom MapView style JSON (muted Mohalla palette)
¦   ¦   ¦   +-- pinVisual.ts        # Pin colour/size helpers per category
¦   ¦   ¦   +-- useMapCases.ts      # Hook: fetches cases for map + realtime + filters
¦   ¦   ¦   +-- index.ts            # Barrel
¦   ¦   ¦
¦   ¦   +-- onboarding/         # First-run onboarding feature
¦   ¦   ¦   +-- OtpInput.tsx        # 6-digit OTP entry field
¦   ¦   ¦   +-- ProgressDots.tsx    # Step indicator dots
¦   ¦   ¦   +-- VerifiedBeat.tsx    # Animated "verified" confirmation beat
¦   ¦   ¦   +-- session.tsx         # OnboardingProvider + useOnboarding() hook
¦   ¦   ¦   +-- index.ts            # Barrel
¦   ¦   ¦
¦   ¦   +-- profile/            # User profile feature
¦   ¦   ¦   +-- EditNameSheet.tsx   # Bottom sheet to edit display name
¦   ¦   ¦   +-- ImpactStat.tsx      # Single impact number tile
¦   ¦   ¦   +-- useProfile.ts       # Hook: current user + update + volunteer toggle
¦   ¦   ¦   +-- index.ts            # Barrel
¦   ¦   ¦
¦   ¦   +-- report/             # Report wizard feature
¦   ¦   ¦   +-- CategoryStep.tsx    # Step 1 — choose animal issue category
¦   ¦   ¦   +-- CenterPin.tsx       # Animated centre-pin for map location picking
¦   ¦   ¦   +-- DedupPanel.tsx      # "Already reported nearby?" duplicate-check panel
¦   ¦   ¦   +-- DetailsStep.tsx     # Step 3 — free-text description
¦   ¦   ¦   +-- LocationStep.tsx    # Step 2 — drag map to pick location
¦   ¦   ¦   +-- MediaStep.tsx       # Step 4 — attach photos/video
¦   ¦   ¦   +-- ReportConfirmation.tsx  # Final confirmation + case-ID reveal
¦   ¦   ¦   +-- StepHeader.tsx      # Wizard step header with back button + progress
¦   ¦   ¦   +-- StepShell.tsx       # Layout wrapper for each wizard step
¦   ¦   ¦   +-- types.ts            # Local wizard state type (ReportDraft)
¦   ¦   ¦   +-- useLocationFetch.ts # Hook: reverse-geocodes the picked map centre
¦   ¦   ¦   +-- useMediaCapture.ts  # Hook: camera/library picker + upload
¦   ¦   ¦   +-- index.ts            # Barrel
¦   ¦   ¦
¦   ¦   +-- volunteer/          # Volunteer dashboard feature
¦   ¦       +-- ManageCaseSheet.tsx     # Bottom sheet: claim / add note / resolve a case
¦   ¦       +-- MineCaseCard.tsx        # Card for a case the volunteer already claimed
¦   ¦       +-- NearbyCaseCard.tsx      # Card for an unclaimed nearby case
¦   ¦       +-- SegmentedToggle.tsx     # "Nearby / Mine" segment control
¦   ¦       +-- VolunteerInvite.tsx     # "Become a volunteer" prompt for non-volunteers
¦   ¦       +-- formatDistance.ts       # Metres ? human distance string ("2.4 km")
¦   ¦       +-- useVolunteerDashboard.ts  # Hook: nearby + claimed cases + actions
¦   ¦       +-- index.ts                # Barrel
¦   ¦
¦   +-- lib/                    # Cross-cutting utilities (no UI, no feature logic)
¦   ¦   +-- strings.ts          # All user-facing copy (English v1, i18n-ready)
¦   ¦   +-- connectivity.tsx    # ConnectivityProvider + useOnline() hook
¦   ¦   +-- time.ts             # Timestamp ? relative / formatted string helpers
¦   ¦
¦   +-- ui/                     # Design system — primitive components + tokens
¦       +-- tokens.ts           # Design tokens: colors, fonts, type scale, spacing, motion, elevation
¦       +-- fonts.ts            # fontMap for useFonts() (Bricolage, InstrumentSans, IBMPlexMono)
¦       +-- tabDock.ts          # Shared geometry constants for the floating tab dock
¦       +-- icons.tsx           # All app icons as typed SVG components
¦       +-- Text.tsx            # Typed text primitive (variant + tone props)
¦       +-- Button.tsx          # Button (primary / secondary / ghost, sm/md/lg)
¦       +-- Card.tsx            # Whitewash card with hairline border
¦       +-- Chip.tsx            # Pill filter chip (selected state)
¦       +-- Toggle.tsx          # Labelled on/off switch
¦       +-- StatusBadge.tsx     # Case status pill (reported/acknowledged/resolved/sos)
¦       +-- CaseIdStamp.tsx     # "MOH-0042" monospace ID badge
¦       +-- Screen.tsx          # Screen wrapper (safe area + offline notice slot)
¦       +-- OfflineNotice.tsx   # Sticky offline banner (reads ConnectivityProvider)
¦       +-- emptyArt.tsx        # SVG empty-state illustrations (dog, chai, clipboard)
¦       +-- index.ts            # Barrel — everything a screen needs from @/ui
¦
+-- supabase/
¦   +-- migrations/             # Ordered SQL migrations for the live backend
¦       +-- 001_enums_and_profiles.sql
¦       +-- 002_cases.sql
¦       +-- 003_feed.sql
¦       +-- 004_rpcs.sql        # Postgres RPC functions (claim, resolve, nearby search)
¦       +-- 005_storage_and_realtime.sql
¦       +-- 006_advisor_fixes.sql
¦
+-- assets/                     # Static image assets (app icon, splash, favicons)
+-- global.css                  # NativeWind base + Tailwind custom tokens
+-- tailwind.config.js          # Tailwind config extending Mohalla tokens
+-- app.json                    # Expo app config
+-- babel.config.js             # Babel (expo preset + NativeWind)
+-- metro.config.js             # Metro bundler config
+-- tsconfig.json               # TypeScript config (path alias @/ ? src/)
+-- .env / .env.example         # Supabase env vars (EXPO_PUBLIC_SUPABASE_URL, ANON_KEY)
+-- CLAUDE.md                   # Branding, coding conventions, design decisions for AI agents
+-- DECISIONS.md                # Log of architectural decisions
+-- prompt.md                   # Original product brief
```

---

## Screens (Routes)

| Route | File | Presentation | Purpose |
|---|---|---|---|
| `/onboarding` | `app/onboarding.tsx` | Full screen (fade) | Phone-number OTP login + first-run welcome |
| `/(tabs)/` ? `index` | `app/(tabs)/index.tsx` | Tab | Live map — all cases as pins, filters, floating actions |
| `/(tabs)/my-reports` | `app/(tabs)/my-reports.tsx` | Tab | Cases the current user has filed |
| `/(tabs)/feed` | `app/(tabs)/feed.tsx` | Tab | Community posts, likes, comments |
| `/(tabs)/profile` | `app/(tabs)/profile.tsx` | Tab | User info, impact stats, volunteer toggle |
| `/case/[id]` | `app/case/[id].tsx` | Card push (right) | Full case detail: media, timeline, volunteer info, thanks |
| `/report` | `app/report/index.tsx` | Modal (bottom) | 4-step report wizard: category ? location ? details ? media |
| `/sos` | `app/sos.tsx` | Modal (bottom) | Streamlined emergency report (no wizard steps) |
| `/volunteer` | `app/volunteer.tsx` | Card push (right) | Volunteer dashboard: nearby unclaimed + my claimed cases |

---

## Provider Tree (app/_layout.tsx)

Providers wrap from outermost to innermost:

```
GestureHandlerRootView
+-- SafeAreaProvider
    +-- RepositoryProvider          (injects MockRepository or SupabaseRepository)
        +-- ConnectivityProvider    (defaults online=true; real NetInfo wires here later)
            +-- OnboardingProvider  (in-memory gate: onboarded flag)
                +-- RootNavigator   (Stack + onboarding redirect guard)
                    +-- (tabs) / onboarding / report / sos / case/[id] / volunteer
```

---

## Data Layer

### Domain Models (`src/data/types.ts`)

| Type | Description |
|---|---|
| `Case` | Core entity — an animal welfare report. Has `id` (e.g. `MOH-0042`), `category`, `sos` flag, `media`, `location`, `status`, `statusEvents`, `claimedBy`, `resolutionProofUri`, `thanked`. |
| `CaseStatus` | `"reported"` ? `"acknowledged"` ? `"resolved"` |
| `Category` | `"injured"` \| `"abuse"` \| `"stray_hazard"` \| `"dead"` |
| `CaseStatusEvent` | One entry in the status history timeline. |
| `User` | App user. Has `isVolunteer` toggle and `impact` stats. ID: `USR-XXXX`. |
| `ImpactStats` | `reportsMade`, `casesResolved`, `animalsHelped` — no gamification, just a quiet tally. |
| `FeedPost` | Community post with text, optional media, `likes` (array of user IDs), and `comments`. |
| `FeedComment` | One comment on a feed post. |
| `GeoLocation` | `{ lat, lng, address? }` |
| `MediaAsset` | `{ kind: "photo" \| "video", uri }` |

### Repository Pattern

All screens talk **only** to the `Repository` interface (`src/data/repository.ts`).  
The concrete implementation is injected via `RepositoryProvider` in `app/_layout.tsx`.

```
Repository (interface)
    +-- MockRepository      ? used when EXPO_PUBLIC_SUPABASE_URL is absent
    +-- SupabaseRepository  ? used when env vars are present
```

Key Repository methods by group:

**Cases:** `listCases`, `getCase`, `createCase`, `findNearbyCases`, `claimCase`,
`updateCaseStatus`, `resolveCase`, `thankVolunteer`, `listMyReports`, `listClaimedCases`, `subscribeCases`

**User:** `getCurrentUser`, `updateCurrentUser`, `getUser`, `subscribeCurrentUser`

**Feed:** `listFeed`, `createPost`, `toggleLike`, `addComment`, `subscribeFeed`

All methods are `async`. `subscribe*` methods return an `Unsubscribe` function and push full-collection snapshots to listeners on every write.

---

## Design System (`src/ui/`)

### Colour Palette (`tokens.ts`)

| Token | Hex | Use |
|---|---|---|
| `whitewash` | `#FBF9F4` | Background (warm off-white) |
| `ink` | `#1F2437` | Primary text + icons |
| `marigold` | `#F0A028` | The ONE brand accent (used sparingly) |
| `indigo` | `#34518F` | Onboarding door, links |
| `neem` | `#3E8E5A` | Resolved / success states |
| `sos` | `#D93B3B` | SOS emergency indicators |

### Typography

| Token | Font Family | Role |
|---|---|---|
| `display` / `displayMedium` | Bricolage Grotesque | Headlines |
| `body` / Medium / Semibold / Bold | Instrument Sans | All body copy |
| `mono` / `monoMedium` | IBM Plex Mono | Case IDs (`MOH-0042`) |

### Motion Language (`tokens.ts ? motion`)

| Name | Duration | Use |
|---|---|---|
| `micro` | 150 ms | Subtle state changes |
| `standard` | 250 ms | On-screen movement (e.g. tab dock sliding dot) |
| `signature` | 400 ms | Entrance animations |
| `spring` | `{mass:1, damping:18, stiffness:180}` | Pin drop feel |

### UI Primitives

| Component | What it does |
|---|---|
| `Text` | Typed text with `variant` (display/title/section/body/secondary/caption) and `tone` |
| `Button` | `primary` / `secondary` / `ghost` × `sm` / `md` / `lg` |
| `Card` | Whitewash card with hairline ink/8% border |
| `Chip` | Filter pill chip with selected state |
| `Toggle` | Labelled on/off switch |
| `StatusBadge` | Coloured pill for case status |
| `CaseIdStamp` | Monospace `MOH-XXXX` ID badge |
| `Screen` | Safe-area scroll wrapper with optional offline notice |
| `OfflineNotice` | Sticky banner, reads `useOnline()` |
| `emptyArt.tsx` | SVG illustrations: `SleepingDogArt`, `ChaiGlassArt`, `ClipboardPawArt` |

---

## Lib Utilities (`src/lib/`)

| File | What it does |
|---|---|
| `strings.ts` | **All** user-facing English copy, keyed by feature. No inline strings in components. |
| `connectivity.tsx` | `ConnectivityProvider` + `useOnline()`. Defaults to `true`; real NetInfo wires in here. |
| `time.ts` | Timestamp ? relative ("2 hours ago") and formatted strings. |

---

## Tab Dock (`app/(tabs)/_layout.tsx`)

A custom floating pill dock (not the default React Navigation tab bar):
- **Four tabs:** Map · My reports · Feed · Profile.
- Floats above the bottom safe-area inset (`DOCK_BOTTOM_GAP` from `src/ui/tabDock.ts`).
- Active icon: switches to filled variant, stays ink colour.
- **One marigold dot** slides under the active item via a Reanimated `translateX` shared value (250 ms strong ease-in-out; snaps instantly under `prefers-reduced-motion`).
- All geometry constants (`DOCK_HEIGHT`, `DOCK_BOTTOM_GAP`, `DOCK_HORIZONTAL_MARGIN`) live in `src/ui/tabDock.ts` so screens can pad themselves correctly.

---

## Supabase Backend (`supabase/migrations/`)

| Migration | Content |
|---|---|
| `001_enums_and_profiles.sql` | `category` / `case_status` enums, `profiles` table |
| `002_cases.sql` | `cases` + `case_status_events` tables |
| `003_feed.sql` | `feed_posts` + `feed_comments` tables |
| `004_rpcs.sql` | Postgres RPC functions: `claim_case`, `resolve_case`, `find_nearby_cases`, … |
| `005_storage_and_realtime.sql` | Storage buckets (media) + Realtime channel policies |
| `006_advisor_fixes.sql` | Index / performance advisor recommendations |

---

## Path Aliases

`tsconfig.json` maps `@/` ? `src/`, so imports read cleanly:

```ts
import { useRepository } from "@/data";
import { Button, Text } from "@/ui";
import { strings } from "@/lib/strings";
import { useMapCases } from "@/features/map";
```
