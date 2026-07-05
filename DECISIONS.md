# Mohalla — Design & Build Decisions

Running log of decisions **not already pinned by `CLAUDE.md`**, so later
subagents stay consistent. CLAUDE.md branding remains the source of truth; this
file only records the gaps it left open. Add to it; don't rewrite history.

---

## Phase 1 — Scaffold, design system, navigation shell

### Stack versions (pinned by scaffold)
- Expo SDK **57** (`expo ~57.0.2`), React Native **0.86.0**, React **19.2.3**.
- NativeWind **v5 preview** (`5.0.0-preview.4`) — the brief mandates v5; v5 is
  still on the `preview` dist-tag. It pairs with **Tailwind v4** (`tailwindcss ^4.3.2`)
  and `react-native-css`. Tokens live in `global.css` `@theme` (Tailwind v4 style),
  mirrored in `src/ui/tokens.ts` for JS-side values.
- Reanimated **4.5.0** + `react-native-worklets` (required by Reanimated 4).
- `react-native-svg` for the rounded icon set.
- New Architecture enabled (`newArchEnabled: true`) — default for SDK 57.
- Installs use `--legacy-peer-deps`: a transitive `react-dom` peer range from
  Expo's devtools chain conflicts with the pinned `react` under strict npm v10
  resolution. It's a dev-only transitive and does not affect the app bundle.

### Fonts
- One registered family **per weight actually used** (see `src/ui/fonts.ts`)
  rather than relying on synthetic bolding — RN synthetic bold is inconsistent
  across platforms and muddies Bricolage's character.
- Display face (Bricolage Grotesque) shipped in **700 Bold** (headlines/big
  numbers) and **500 Medium** (softer `title` role) only — "use with restraint".
- Splash is held via `expo-splash-screen` until fonts resolve, so the first
  frame is already branded (never a flash of system font). If font load *fails*,
  we proceed anyway rather than trap the user behind a download.

### Type roles (fills the scale in CLAUDE.md with concrete faces)
| Role | Face | Size/LH |
|---|---|---|
| display | Bricolage Bold | 32 / 1.1 |
| title | Bricolage Medium | 24 / 1.15 |
| section | Instrument Semibold | 18 / 1.3 |
| body | Instrument Regular | 16 / 1.4 |
| secondary | Instrument Regular | 14 / 1.4 |
| caption | Instrument Medium | 12 / 1.35 |
| mono | IBM Plex Mono | 14 / 1.4 |

`mono` role added for case IDs / coords / distances (CLAUDE.md names IBM Plex
Mono for exactly this but the scale table omitted a role for it).

### Components (`src/ui/`)
- **Button** press feedback = `scale(0.97)` over 150ms ease-out via Reanimated,
  reduced-motion aware (per emil-design-eng: buttons must feel heard; custom
  ease-out curve `cubic-bezier(0.23,1,0.32,1)`, not the weak built-in). Only
  `primary` is marigold; "one primary per screen" is enforced by convention.
- **StatusBadge**: reported/acknowledged/resolved render as **soft tonal fills**
  (color/12%) with a colored dot + colored label; **sos renders solid** because
  it must read as urgent, not quiet. Colors appear only as status.
- **Card**: flat, hairline `ink/8%` border, radius 16, **no shadow** — shadow is
  reserved for the floating layer (SOS button, bottom sheet) per CLAUDE.md.
- **Screen**: shared frame — whitewash surface, safe-area aware, header with the
  screen title in the **display** face. Every placeholder uses it so the shell
  reads as one branded surface.

### Icons
- Custom minimal SVG set (`src/ui/icons.tsx`): **2px stroke, round joins**.
  Active state adds a soft fill behind the stroke (CLAUDE.md: "filled variant
  only for active states") rather than swapping to a separate filled glyph —
  keeps the set small and the active transition legible.

### Navigation
- **Expo Router** (file-based), typed routes on. Tabs live in `app/(tabs)/`;
  the **Volunteer dashboard is a pushed route** (`app/volunteer.tsx`), not a 5th
  tab — it's role-gated in a later phase, so it stays off the primary tab bar and
  is reached from Map and Profile for now.
- Tab bar: whitewash surface, **ink** inactive / **marigold** active tint,
  hairline top border, flat (no elevation), safe-area padded. Labels in
  Instrument Medium 11px.
- The Map "Report an animal" primary CTA is a **no-op placeholder** (the report
  flow is a later phase). The volunteer entry is a separate quiet ghost button so
  the primary-action budget on the Map screen isn't spent on navigation.

### Conventions established
- Path alias `@/*` → `src/*`.
- All shell copy in `src/lib/strings.ts`; no inline user-facing literals.
- `tsconfig` adds `noUncheckedIndexedAccess`, `noImplicitOverride`,
  `noFallthroughCasesInSwitch` on top of `strict`.

---

## Phase 2 — Data contracts, Repository interface, MockRepository

### Domain / status modelling
- **`CaseStatus` domain type is `reported | acknowledged | resolved` only.**
  **SOS is a boolean flag (`Case.sos`), not a status** — an emergency still
  moves through the same lifecycle while fanning out to volunteers. Note the
  name clash: the UI-layer `StatusBadge` (`src/ui`) keeps its own display union
  that *adds* `"sos"` as a badge tone. Kept separate on purpose: one is a domain
  state machine, the other a rendering concern. Screens map `Case.sos` +
  `Case.status` → the badge tone. Left the UI primitive untouched (constraint).
- **`Category` = `injured | abuse | stray_hazard | dead`.** `dead` is a
  first-class category; its user-facing label is worded with dignity
  ("Passed away", "Needs a respectful pickup"), not clinically.
- **`null` means "known absent"** (anonymous reporter, unclaimed case);
  `undefined` reserved for genuinely optional fields (`address`, `note`,
  post `media`). Keeps the mock and a future Supabase row shape aligned.
- **IDs are human-readable, mono-friendly**: `MOH-0042` (cases), `USR-0007`
  (users), `FED-0006` (posts), `CMT-0001` (comments). Minted by padding the
  next numeric suffix; `MockRepository` seeds its counters from the max existing
  suffix so new writes never collide with seed ids.
- **Timestamps are ISO 8601 strings** everywhere (sortable via string compare,
  serialisable, Supabase-ready).

### Repository interface (`src/data/repository.ts`)
- **Async everything** (Promises) so the mock and Supabase are
  interface-identical to callers.
- **Realtime via per-collection `subscribe*`** returning an `Unsubscribe`.
  Listeners receive the **fresh full snapshot** on every write (not a diff), so
  screens re-render off the payload without a refetch. Maps to Supabase realtime
  channels later. Three streams: cases, current-user, feed.
- **Dedup is its own method** (`findNearbyCases`, default **200 m**) distinct
  from the general `listCases({ near, radiusMeters })` used by map/dashboard at
  3–5 km. Dedup only returns *open* (unresolved) cases.
- Input types (`NewCaseInput`, `UserUpdate`, `CaseQuery`) are exported so
  screens type their forms against the contract.

### MockRepository (`src/data/mock/`)
- In-memory, **notifies listeners with cloned snapshots on every write**;
  reads/writes return deep clones so callers can't mutate the store.
- **~220 ms artificial latency** on every call so loading states are real
  during design work (single `LATENCY_MS` constant — trivial to zero out).
- **Impact stats auto-bump**: `createCase` → reporter `reportsMade +1`;
  `resolveCase` → volunteer `casesResolved +1`, `animalsHelped +1`.
- **`RepositoryError`** class for messages already in the branded voice
  (e.g. "Someone just claimed this case.") so screens can surface `err.message`.
- Geo maths in `src/data/geo.ts` (haversine); the Supabase impl will use
  PostGIS instead but the interface is identical.

### Seed data
- Clustered on **Kalyani Nagar / Koregaon Park, Pune** (~18.54N, 73.90E), lanes
  hand-placed so the map has a believable hotspot near the market end.
  **14 cases** across all four categories and all three statuses — 2 in-flight
  SOS (one unclaimed, one acknowledged), several resolved with proof + thanks,
  a couple anonymous. **6 users** (Indian names, mix of verified/unverified
  volunteers and pure reporters). **6 feed posts** with likes + comments, warm
  voice. Media = deterministic picsum placeholders. `USR-0001` (Rhea Kulkarni)
  is the seeded current user — a reporter who also volunteers, with both
  reported and claimed cases so every "mine" view has content.

### Access pattern
- **`RepositoryProvider` + `useRepository()`** (`src/data/RepositoryProvider.tsx`),
  wired in `app/_layout.tsx` inside `SafeAreaProvider`. Screens never import the
  mock; `src/data/index.ts` deliberately does **not** re-export `MockRepository`.
  Swapping to Supabase = pass a `repository` prop to the provider.
- Public data surface is `@/data` (types + interface + provider/hook + geo
  helpers only).

### Verification
- `npx tsc --noEmit` clean (exit 0) under strict + the extra flags.
- `npx expo export --platform ios` succeeds (exit 0). `--platform web` fails in
  the current scaffold (no `react-dom` / `react-native-web` installed) — a
  pre-existing state, unrelated to this phase; native export is the check.

---

## Phase 3 — Home / Map screen (the signature surface)

### Maps library & providers
- **`react-native-maps` 1.27.2** (installed via `npx expo install`; SDK-57
  compatible). **iOS → `PROVIDER_DEFAULT`** (Apple Maps, already clean),
  **Android → `PROVIDER_GOOGLE`** (per brief). Provider is picked once by
  `Platform.OS` in `app/(tabs)/index.tsx`.
- **Android Google Maps needs an API key** (`expo.android.config.googleMaps.apiKey`)
  and the `react-native-maps` config plugin registered in `app.json` before a
  native Android build — a **deployment step deferred to the native/build
  phase**. Not added now: an empty key can break prebuild, and the brief says
  don't attempt a full native build. iOS renders without a key.
- Expo Go can't render the native map (expected). `tsc` + `expo export --platform
  ios` are the compile checks; both pass.

### Quiet map style (`src/features/map/mapStyle.ts`)
- A **whitewash map style JSON** (Google `customMapStyle`): warm off-white land,
  quiet grey roads, soft desaturated-indigo water, POIs/labels dimmed, transit
  off. Enacts CLAUDE.md's rule literally — **the surface stays quiet so the
  branded pins carry all the colour**. Parks kept as a faint neem wash (green
  space still reads). iOS ignores the array; its default map is clean enough.
- `NEIGHBORHOOD_REGION` frames Kalyani Nagar / Koregaon Park (~18.5418, 73.9005,
  ~2.5 km window) so the seed hotspot opens in view. `MOCK_USER_LOCATION` is the
  market end — callout distances are measured from it (Supabase phase swaps in
  the device location).

### Pin visual language (`pinVisual.ts`, `CasePin.tsx`, `CategoryGlyph.tsx`)
- **Domain → display mapping lives in `pinVisual.ts`** (not the UI primitive):
  an *unresolved* `sos` case shows the urgent **sos** tone; once resolved it
  rejoins calm **neem**. Otherwise pin colour = status colour
  (reported=marigold, acknowledged=indigo, resolved=neem). This is the
  `Case.sos + Case.status → badge tone` map DECISIONS Phase-2 anticipated;
  `StatusBadge` was left untouched (constraint).
- **Pins are custom teardrop markers**, not default RN pins: a coloured disc +
  whitewash ring + a **category glyph** (injured=cross, abuse=raised hand,
  stray_hazard=warning triangle, dead=leaf — dignified, not clinical) + a small
  stem. Glyphs live in the map feature (`CategoryGlyph`) because they encode a
  domain *category*, distinct from the nav icon set in `src/ui/icons.tsx`.
- **SOS pins are larger (38 vs 30 px)** and red — more presence, per brief.
- **`tracksViewChanges` is `true` only on Android** (off on iOS). Android has to
  keep re-rasterising the marker bitmap for the continuous pulse to show; iOS
  composites the RN view directly, so it stays off there. Accepted per-pin cost
  for the "alive" feel; a later perf pass can gate it to on-screen pins.

### Signature animations (named before built, per animation-vocabulary)
- **Pulse** (`CasePin` halo): live/unresolved pins breathe — a halo ring
  loops scale 1→2.2 + opacity→0, slow (2.3 s; SOS 1.5 s, stronger), ease-out
  expansion. Resolved pins are static (no halo). This is the boldness budget
  (CLAUDE.md) — kept low-opacity so it's a breath, not a beacon.
- **Pin drop** (the signature): a new case's head **slides in from above
  (−26→0) + scales in (0.6→1)** on the token spring `{mass1, damping18,
  stiffness180}` (gentle, no wobble), trailed by a **single ripple** (a hairline
  ring, scale 0.2→2.6 + fade, fired once at +120 ms, never repeats). Never from
  `scale(0)`. Reusable: `<CasePin justDropped>` — the report-flow phase passes it
  on the case it just created.
- **Detecting "new"**: `useMapCases` does one `listCases()` for first paint, then
  `subscribeCases` for the live full-snapshot stream; it diffs snapshot ids vs a
  `knownIds` ref and exposes `droppedIds` so the drop fires on exactly the new
  pins, once. First paint animates nothing (those cases were always there).
- **Callout** (`CaseCallout`): rises with `FadeInDown` (250 ms, translate+fade)
  and leaves snappier with `FadeOutDown` (150 ms) — **asymmetric** enter/exit.
  Uses Reanimated layout animators (which honour OS reduced motion) rather than
  a native map callout bubble (those can't carry the `StatusBadge`/type cleanly).
- **Reduced motion** (`useReducedMotion`) everywhere: pulse stops (halo hidden),
  drop becomes a plain fade-in (ripple suppressed), callout/press motion drop
  their travel/scale. All motion is transform+opacity only (GPU).

### Filters (`FilterBar.tsx`)
- **Uses the neutral `Chip` primitive** (ink fill when selected) — chips are
  chrome; the *pins* keep the colour. Status chips carry a small status-coloured
  **dot** as a legibility cue, not a fill. One status + one category at a time,
  **AND-combined** (`matchesFilters`, exported so a future dashboard filters
  identically). An **"All" chip** clears everything; `status: "sos"` filters to
  active emergencies. Filtering is client-side off the live snapshot — changing
  a filter never refetches.

### Floating actions (`FloatingActions.tsx`)
- **Report** is the screen's **one marigold** action (full-width pill, a plus
  mark, above the tab bar). **SOS** is a compact **sos-red circular pill**
  beside it — deliberately a different shape so the two never blur together.
  Both share the Button's press-feedback (scale 0.97, 150 ms, reduced-motion
  aware); nothing showier, since they're tapped often (frequency-appropriate).

### Routing & stubs
- Map routes to **stub screens** (branded voice, `Screen` primitive only):
  `app/report/index.tsx`, `app/sos.tsx`, `app/case/[id].tsx`. Registered in the
  root `Stack`: **report & SOS present as modals** (slide-from-bottom — a quick
  focused task), **case detail pushes as a card** (going deeper into one thing).
  Report/SOS/case flows are later phases — not built here.
- A **dev-only pin-drop trigger** was added to prove the signature, verified to
  compile, then **removed** before finishing (per the task).

### Verification
- `npx tsc --noEmit` clean (exit 0). `npx expo export --platform ios` exits 0
  (bundles react-native-maps + all Reanimated motion).
- Self-ran the `review-animations` checklist over all motion code — **Approve**
  (no feel-breaking regressions; pulse is the justified, reduced-motion-gated
  boldness budget; drop/ripple never start from `scale(0)`; all GPU; asymmetric
  callout timing; no motion on keyboard/high-frequency actions).

---

## Phase 4 — Report flow, animated confirmation, SOS quick flow

### Packages
- Added `expo-camera`, `expo-image-picker`, `expo-location` (all `~57.0.x`, via
  `npx expo install`). The install hit the **same pre-existing ERESOLVE
  conflict** documented in Phase 1 (`react-dom` peer chain vs pinned `react`);
  resolved by setting `npm config set legacy-peer-deps true` (the Phase-1
  precedent), then re-running. Dev-only transitive; app bundle unaffected.
- iOS permission strings + Android runtime perms are declared via the three
  config plugins in `app.json` (camera/photos/location usage descriptions in the
  branded voice). Applied on the next prebuild — not needed for `expo export`.

### Flow architecture (chosen pattern)
- **Report is one modal route with internal step state** (`app/report/index.tsx`),
  not nested routes. Steps `media → category → location → details` live in a
  `stepIndex` + `direction` state; a `StepShell` re-keyed on the step id fires the
  **direction-aware transition** (slide-in from the travel direction + fade,
  250ms ease-out; snappier fade-out). Kept as one route so the flow reads as one
  continuous gesture and the primary CTA / progress header stay put across steps.
- **Draft is local screen state** (`ReportDraft`), assembled into a single
  `NewCaseInput` at submit. UI only ever touches `useRepository()` — `createCase`,
  `findNearbyCases`, `getCurrentUser`. Anonymous → `reporterId: null`.
- **New reusable primitive: `src/ui/Toggle.tsx`** (switch; knob translateX +
  track opacity, micro, interruptible, reduced-motion snap). Exported from the UI
  barrel — used for the anonymous toggle, reusable for settings later.
- **Report-flow components live in `src/features/report/`** with a barrel
  (`StepHeader`, `StepShell`, the four steps, `DedupPanel`, `ReportConfirmation`,
  `CenterPin`, `useMediaCapture`, `useLocationFetch`, draft types).

### Location-pick pattern
- **"Move map under a fixed centre pin"** (`LocationStep` + `CenterPin`), not a
  draggable marker — more forgiving on touch, always yields a coordinate. The
  preview reuses `quietMapStyle`; `onRegionChangeComplete` commits the centre to
  the draft. `useLocationFetch` auto-fetches on mount (foreground perm), reverse-
  geocodes best-effort for the editable address, and **falls back to
  `NEIGHBORHOOD_REGION` centre on denial/failure** so the flow never dead-ends —
  the user pans to the spot manually (with the in-voice retry + manual hint).

### Media + dedup
- `useMediaCapture` wraps `expo-image-picker` (compress `quality 0.6`, no base64)
  and `expo-camera`'s permission check; **denials surface as an in-voice card +
  "Open settings"** (`Linking.openSettings`), never an OS alert. Normal flow
  requires ≥1 photo; 1–4 allowed.
- **Dedup runs on the details step's primary action**, before submit:
  `findNearbyCases(location)` (default 200 m). Matches → `DedupPanel` (rises over
  the flow, nearby cards with thumb + mono id + metres via the shared
  `distanceMeters`); "Report anyway" proceeds, "View that report" abandons /
  routes to `/case/[id]`. A dedup *error* doesn't trap the report — it proceeds
  to submit.

### The confirmation → pin-drop handoff (signature)
- On `createCase`, the modal swaps to **`ReportConfirmation`**: a one-shot
  marigold **bloom** (sanctioned celebration marigold), a **scale-in checkmark**
  on the token spring, and a **typewriter** reveal of the minted `MOH-####` id
  ("… is now on the map."). After a 1400ms hold it calls `router.back()`.
- **No touch to `useMapCases`/`CasePin` was needed.** The tabs screen stays
  mounted under the modal, so its `subscribeCases` listener already received the
  new case in the snapshot and added its id to `droppedIds`; dismissing lands the
  user on the map exactly as that pin drops — one continuous event, timed by the
  confirmation hold. No route param, no map-file diff.
- Reduced motion: bloom + travel become calm fades, the id shows whole, the
  handoff still fires. Transform + opacity only.

### SOS quick flow (`app/sos.tsx`)
- **One screen**: required 4-way category chips (fast to tap; volunteers must
  know what they're coming to), optional quick photo, optional note, background
  location fetch (never blocks — sends what it has), one giant **sos-red** pill.
  `createCase({ sos: true, ... })`, no dedup. Confirmation is **plain** — a calm
  fade, no celebration bloom (an emergency isn't a win) — then dismiss to the map
  where the SOS pin drops with its stronger pulse (already built). Red is used
  only here.

### Animations named + review verdict
- Named before building (animation-vocabulary): step = **direction-aware
  transition**; confirmation = one-shot **bloom** (Pulse) + **scale-in** checkmark
  + **typewriter** id + **continuity transition** handoff to the pin-drop.
- Self-ran **`review-animations`** over every animation added (step transitions,
  progress rail, category/press feedback, locating pulse, Toggle, dedup panel,
  confirmation, SOS send button + sent state) — **Approve**. No `scale(0)`, no
  `ease-in`, all GPU (transform/opacity), asymmetric enter/exit on the two
  overlays, reduced-motion gated throughout; the 400ms bloom is the exempted
  rare/celebration budget, the locating pulse is justified + reduced-motion-gated.

### Verification
- `npx tsc --noEmit` clean (exit 0) under strict + `noUncheckedIndexedAccess`.
- `npx expo export --platform ios` exits 0 (bundles camera/picker/location +
  all new Reanimated motion). Web export remains pre-existing-broken — ignored.

---

## Phase 5 — Case detail, My reports tab, animated status timeline

### Feature layout (`src/features/case/`)
- New feature folder + barrel mirroring `map` / `report`: `StatusTimeline`,
  `MediaGallery`, `ThankAction`, `PersonCard`, `MyReportCard`, and two data hooks
  (`useCaseDetail`, `useMyReports`). Screens (`app/case/[id].tsx`,
  `app/(tabs)/my-reports.tsx`) compose from the barrel and touch data only via
  `useRepository()`.
- **New shared lib `src/lib/time.ts`** — `relativeTime` (warm: "just now / N min
  / N hrs / yesterday / N days", falls back to absolute past a week),
  `absoluteDateTime` ("4 Jul 2026 · 08:12", mono), `absoluteDate`, `formatCoords`
  ("18.5461, 73.9012"). Pure, `now`-injectable, copy in strings.ts. Relative time
  is computed off `Date.now()`; the always-correct absolute mono stamp is the
  primary timestamp shown on the detail timeline so it never drifts with the seed.

### Data pattern (reused from `useMapCases`)
- Both hooks do one fetch for first paint (`getCase` / `listMyReports`) then live
  off `subscribeCases` (full snapshot on every write; does NOT fire on subscribe).
  `useCaseDetail` re-plucks its case from each snapshot so the timeline re-sweeps
  on a live status change; `useMyReports` re-filters the snapshot to the user's
  reports (so a volunteer acknowledging/resolving your report updates the chip
  with no refresh). Reporter/volunteer names resolved via `getUser`, re-run only
  when the relevant id changes.
- `useCaseDetail` separates **notFound** (id resolved to null — deleted/bad link)
  from **error** (a real fetch failure, retryable) — two distinct in-voice states.
- `applyLocal` lets the detail screen optimistically flip `thanked` after the
  thank write, before the snapshot echoes back.

### Status timeline (the centerpiece)
- **Vertical rail**, three stops reported → acknowledged → resolved. Status colours
  appear ONLY as status (marigold / indigo / neem); the rail base is a quiet
  ink/10% hairline. Each reached node shows a filled coloured disc (the current
  stop carries a whitewash core = "you are here"; earlier reached stops carry a
  check). Unreached stops are a hollow ink/16% ring, label + caption in muted ink.
  Each event's note (or a warm default caption) + its **absolute mono timestamp**
  sit in the content column.
- **Vertical over horizontal**: three stops with per-step notes + timestamps need
  a content column that a horizontal rail can't give without truncation; vertical
  also reads as "how far this has come" top-to-bottom, matching the reading order.
- **Fill sweep via `scaleY`, not height** (the constraint's GPU ask): each
  connector is an `overflow:hidden` track with an absolutely-positioned coloured
  overlay at `transformOrigin:top`, animated `scaleY 0→1`. A transform only — no
  layout-thrashing width/height animation. The fill colour is the *current* status
  colour so the whole reached rail reads in one status hue.
- **Node pop**: reached dots scale `0.6→1` (never 0) + fade on the token spring,
  **staggered** so each pop lands as the sweep reaches it (delay = index ×
  0.55·standard). Re-runs on a live status advance (effect deps `isReached`,
  `fillTargetForRow`) so a new stop sweeps + pops in.
- **Location**: shown as address (when present) + a **mono coordinate line** rather
  than an embedded static map — no map dependency on a detail page, coords-as-data
  fits the IBM Plex Mono "data feels like data" rule, and it stays cheap. The live
  map remains the place you explore spatially.

### Media gallery
- One photo → single framed image; >1 → native **paged horizontal scroll** with a
  quiet dot indicator (active dot widens to a pill). No bespoke swipe animation —
  a gallery swipe is a frequent gesture, so it rides the platform's own scroll
  physics (review-animations: frequent gestures use native physics). Empty media
  (quick SOS) falls back to a tinted category-glyph tile. Reused (single-item) to
  frame the resolution proof photo.

### Thank action (the micro-moment, NOT a celebration)
- One marigold `Button` ("Thank Asha"), shown only when **resolved + current user
  is the reporter + not yet thanked + a volunteer exists**. On press → `thankVolunteer`,
  then a **Settle**: button cross-dissolves out (micro) while a confirmation line
  fades + rises 6px in (standard, ease-out) with a small neem check scaling `0.7→1`
  on the spring. Deliberately quiet — the boldness budget is spent on the map pin
  drop (CLAUDE.md), so thanking lands warm but plain, not a bloom. The settled line
  mirrors the resolution voice ("Thanks sent to Asha. It means a lot."). A case that
  loads already-thanked renders the settled line directly with **no** animation
  (it was always that way). One primary action per screen: the thank button is the
  only marigold on the page.

### My reports tab
- Custom header (display title + mono count, matching the map). `FlatList` of
  `MyReportCard` rows: thumbnail, category, mono `id · relative time`, status chip
  (status colour), one-line description; tap → `/case/[id]`. Row press feedback =
  scale 0.98 (reused Button feel). **Staggered fade-up entrance** (FadeInDown,
  30ms apart, capped at 8 rows so a long list doesn't cascade) — restrained, since
  a list is a tens/day surface. Empty state is inviting + in-voice ("You haven't
  reported anything yet / … you'll track it here — from reported to resolved.").
  Loading + retryable error states present. `USR-0001` (seeded current user) has
  several seeded reports so the list is populated; empty handled regardless.

### Animations named (animation-vocabulary) + review verdict
- Named before building: timeline = **Fill sweep** (scaleY track reveal) +
  **Node pop** (spring scale-in, staggered); thank = **Settle** (quiet
  cross-dissolve, no bloom); list = **staggered fade-up**; card/back = press
  scale feedback.
- Self-ran **review-animations** STANDARDS by hand over every animation added —
  **Approve**. No `scale(0)` (dots start 0.6, check 0.7), no `ease-in`, all
  transform/opacity (fill uses `scaleY` not height), asymmetric on the Settle
  (button out micro / confirm in standard), stagger present + capped,
  reduced-motion gated everywhere (timeline snaps, thank straight-fades, list
  degrades to fade via layout animators), gallery swipe left to native physics.

### Strings added
- `caseDetail.*` (headings, states, gallery a11y), `myReports.*` (count, empty,
  states), `thanks.thankPerson` / `thanks.thankedLine`, `time.*` (relative
  phrasing). All sentence case; errors direct; empty state invites.

### Verification
- `npx tsc --noEmit` clean (exit 0) under strict + `noUncheckedIndexedAccess`.
- `npx expo export --platform ios` exits 0 (bundles all new screens + Reanimated
  motion). Web export remains pre-existing-broken — ignored.

---

## Phase 6 — Volunteer dashboard, claim / update / resolve flow

### Feature layout (`src/features/volunteer/`)
- New feature folder + barrel mirroring `map` / `report` / `case`:
  `useVolunteerDashboard`, `SegmentedToggle`, `VolunteerInvite`,
  `NearbyCaseCard`, `MineCaseCard`, `ManageCaseSheet`, and a `formatDistance`
  helper. The screen (`app/volunteer.tsx`, replacing the placeholder) composes
  from the barrel; case detail reuses `ManageCaseSheet` for the assigned
  volunteer. Data only via `useRepository()` — no direct mock imports (grep-clean
  across `app/` + `src/features/`).

### Dashboard shape (design call)
- **Segmented toggle "Nearby / Mine"** over a full list, not two tabs — this is a
  pushed route already, so a nested tab bar would fight the app's real tab bar.
  The toggle is deliberately **chrome, not status**: soft ink-wash track,
  **whitewash** sliding indicator (no status colour — colour still only means
  state). Active label carries a **mono count**.
- **"You" = `MOCK_USER_LOCATION`** (the map's mock device location, reused via the
  map barrel) — the Supabase phase swaps in the real device location behind the
  same `GeoLocation` shape. Distance computed with the existing
  `distanceMeters` haversine (`src/data/geo.ts`) — no new distance helper written.
- **Nearby = open (unresolved) cases within 5 km, active SOS first then nearest
  first.** 5 km is the map/dashboard "nearby" band (DECISIONS Phase-2 named 3–5
  km, distinct from the 200 m dedup radius). SOS surfacing uses the existing
  `isUrgent()` from `pinVisual` (`sos && !resolved`); an SOS row wears sos
  styling (red hairline edge + red distance + red glyph) — **red marks a real
  emergency, never decoration** (CLAUDE.md).
- **One live stream, two derived lists.** `useVolunteerDashboard` does one
  `getCurrentUser` + `listCases` for first paint, then `subscribeCases` (full
  snapshot, doesn't fire on subscribe — Phase-2/3 pattern) and
  `subscribeCurrentUser`. Nearby + Mine are `useMemo`'d off the snapshot, so a
  **claim moves a case out of Nearby and into Mine on the next snapshot with no
  refetch**, and the role toggle re-renders the gate immediately.

### Role gating
- If `getCurrentUser().isVolunteer` is false, `VolunteerInvite` replaces the whole
  surface: an in-voice invitation (warm neighbour, not a permission wall) with a
  **single marigold opt-in** → `updateCurrentUser({ isVolunteer: true })`. (Note:
  the repository method is `updateCurrentUser`, not the `updateUser` the task
  brief named — used the real interface.) The seeded current user `USR-0001` is
  already a volunteer, so the gate is exercised by toggling the role off; the live
  user stream swaps the invite out on opt-in.
- **Marigold budget per screen:** gated state → the opt-in is the one marigold.
  Ungated dashboard → **no marigold at all**; claim/manage are indigo (the
  volunteer-identity colour), so the primary-action budget is spent only where a
  real primary exists. On the ManageCaseSheet the **one marigold is "Mark
  resolved"** (the sheet's single primary); post-update is indigo. On case detail
  the assigned-volunteer "Manage" button and the reporter "Thank" button are
  **mutually exclusive** (volunteer vs reporter), so only ever one marigold
  renders.

### Claim flow
- Claim is **inline on the Nearby card** ("Claim this case", indigo). On success
  the card cross-dissolves to a "You've got this one." line; the live snapshot
  then drops the (now-acknowledged, claimed) case from Nearby via the list's
  exiting animator. The **already-claimed rejection** (`RepositoryError`
  "Someone just claimed this case.") is handled two ways: the card clears its
  claiming state, and the screen shows a **direct, non-apologetic banner** ("…
  Here's what's still open.") — the snapshot has already refreshed the list.

### Update status / note
- On a claimed case, `ManageCaseSheet` posts a short on-the-way note via
  `updateCaseStatus(id, "acknowledged", volunteerId, note)` — **status stays
  acknowledged**, the note is appended and shows up in the case-detail timeline
  caption (which already renders `event.note`, Phase 5). **Quick-note chips**
  ("On my way", "Five minutes out", …) fill the field fast — a volunteer in the
  field types little.

### Resolve with proof
- Resolve requires an **"after" photo**, captured/picked via the **reused
  report-flow `useMediaCapture`** (same compress `quality 0.6`, same in-voice
  permission-denial copy) — no new packages. Optional closing note, then
  `resolveCase(id, volunteerId, proofUri, note?)`. Missing photo → a direct
  "Add an 'after' photo…" line, never a silent no-op.

### Sheet vs inline
- Post-update + resolve live in a **bottom sheet** (the floating layer: soft
  single shadow, top-rounded 24, scrim) rather than inline on the row — resolving
  is a focused, multi-field task (photo + note) that deserves its own surface, and
  a sheet keeps the list quiet. Reachable from both the Mine card **and** the case
  detail (assigned volunteer, open case) so the action is where the volunteer
  naturally is.

### Animations named (animation-vocabulary) + review verdict
- Named before building: dashboard = **list stagger** (FadeInDown, 30ms, capped 8)
  + claimed row **fade-out** (exiting); `SegmentedToggle` = **segment slide**
  (interruptible translateX retarget); `NearbyCaseCard` = **press feedback** +
  **claim settle** (cross-dissolve, neem check spring 0.6→1); `ManageCaseSheet` =
  **sheet rise / fall** (asymmetric SlideInDown standard / SlideOutDown micro +
  scrim fade), **note settle** (Settle), and the **resolution neem bloom** (one-
  shot neem radial glow + neem check spring 0.6→1 + title/line rise — the healing
  colour, explicitly NOT the marigold report bloom).
- **House pattern honoured:** signature scale-ins start at **0.6** (claim check,
  resolve check, resolve bloom mark) per the Phase 3/4/5 precedent — not the
  generic 0.9–0.97 floor. Consistency with the established pin-drop/checkmark/node-
  pop pattern is the correct call here.
- Self-ran **review-animations** STANDARDS by hand over every animation added —
  **Approve**. No `scale(0)` (all starts 0.6 per house pattern), no `ease-in`, all
  transform/opacity (segment indicator width is set per-render, never animated —
  only translateX moves), asymmetric enter/exit on the sheet + the settles,
  stagger present + capped, reduced-motion gated on every one (sheet fades, bloom/
  settle straight-fade, segment snaps, presses no-op), press feedback within the
  100–160ms budget, the 400ms neem bloom is the sanctioned rare/celebration budget.

### Strings added
- New top-level **`volunteer.*`** section (canonical) — dashboard header, the two
  view labels + counts + headings, the role-gate invitation, distance formatters,
  claim/note/resolve copy + their in-progress/settled/error lines, quick-note
  suggestions, and loading/error. Supersedes the `screens.volunteer` placeholders
  and the `volunteerFlow` stub (both **left in place**, as prior phases did). All
  sentence case; buttons say what happens; errors direct not apologetic; empty
  states invite ("Nothing reported near you right now / That's a good day.").

### Verification
- `npx tsc --noEmit` clean (**exit 0**) under strict + `noUncheckedIndexedAccess`.
- `npx expo export --platform ios` **exit 0** (bundles the new screen + feature +
  all Reanimated motion). Web export remains pre-existing-broken — ignored.
- No direct mock imports in `app/` or `src/features/` (grep-clean; the one hit is
  a comment reference in `mapStyle.ts`, not an import).

## Phase 7 — Community feed + compose

### Scope
The real feed tab (replaces the placeholder): a live post list with like /
comment / share, in-place comment threads, and a compose bottom sheet. New
feature folder `src/features/feed/` (useFeed, PostCard, CommentRow,
ComposeSheet, icons); frozen contracts (`FeedPost`, `FeedComment`, repository
feed methods) untouched.

### Choices + why
- **Live data = the house subscribe + re-pluck pattern.** `useFeed` mirrors
  useVolunteerDashboard: one initial `listFeed()` + `getCurrentUser()` for first
  paint, then `subscribeFeed` / `subscribeCurrentUser` snapshots. Likes,
  comments, and new posts land from the next snapshot — the "optimistic feel"
  without local mutation, because the mock notifies synchronously on write.
- **Author names batched + cached in the hook.** A ref-backed id→name map,
  fetched once per unseen id (posts + comments), version-bumped to re-render.
  `authorName(id)` is a pure lookup at render time — no `getUser` per render.
  Unresolvable ids read "A neighbour" (in voice, never a raw id in body text).
- **Comments expand in place**, no route: the brief offered both and in-place is
  simpler + keeps the feed one screen. Thread + comment input cross-fade under
  the card; submit via `addComment`, the new row arrives from the snapshot.
- **Share = RN's built-in `Share.share`** with `"<post text> — shared from
  Mohalla"`. No new deps.
- **Colour discipline.** Feed screen's ONE marigold is the compose pill
  (floating above the tab bar, the map's Report-CTA idiom: pill, elevation.
  float, ink plus). Like/comment/share stay quiet — ink glyphs; a liked heart
  fills **indigo** (community identity — social warmth is not a status, so no
  marigold/neem/sos). Status colours never appear on the feed. The compose
  sheet's one marigold is the Post button (screen behind is scrimmed, budget
  holds). The posted confirmation is the quiet neem-check settle (NoteSettled
  pattern), NOT a bloom — posting an update is not a resolution.
- **Seed left as-is.** 6 posts already ship varied timestamps, 0–2 comments
  each, likes including the current user, and one media post — meets the
  enrichment bar without touching types.

### Motion (named first — animation-vocabulary; all transform+opacity, token
### durations, useReducedMotion-gated)
- **List stagger (fade-up)** — cards FadeInDown 250ms, 30ms apart, capped at 8
  (matches app/volunteer.tsx).
- **Like pop** — heart springs 0.85→1 on like (token spring, transform only);
  reduced motion → the filled state just swaps. Fires on like, not unlike.
- **Comment expand (fade/reveal)** — thread FadeIn standard / FadeOut micro,
  asymmetric; a pure fade is already the reduced-motion form.
- **Sheet rise / sheet fall** — ComposeSheet reuses the exact ManageCaseSheet
  pattern (SlideInDown standard / SlideOutDown micro, scrim fade, reduced
  motion → fades).
- **Post settle (cross-dissolve)** — neem check springs 0.6→1 (house pattern:
  signature scale-ins never start at 0) + "Update posted." fades/rises 6px;
  reduced motion → straight fade. Holds ~1.1s, sheet closes.
- **Press feedback** — 0.97 scale, micro, on the compose pill, action row,
  comment send, and sheet buttons.
- review-animations self-review: **Approve** — every animation purposeful
  (feedback/state), under 300ms except none, ease-out entrances, asymmetric
  enter/exit, springs subtle (house token, no wobble), stagger 30ms + capped +
  non-blocking, reduced-motion on all six, GPU-only properties.

### Strings added
Extended the top-level **`feed.*`** section (kept its existing keys' spirit;
`screens.feed` placeholders left in place per convention): screen header
(title/subtitle), compose entry, like/liked/comment/share labels + counts,
"A neighbour" fallback, comments heading / empty line / placeholder / send +
error, share suffix, the full compose-sheet copy (title, prompt, placeholder,
photo actions, remove, mono `charsLeft` counter, post/posting/error/posted),
and loading / error / retry / empty for the feed data.

### Verification
- `npx tsc --noEmit` clean (**exit 0**) under strict + `noUncheckedIndexedAccess`.
- `npx expo export --platform ios` **exit 0** (web export remains
  pre-existing-broken — ignored per the phase gate).

---

## Phase 8 — Onboarding + mock auth + Profile

### Onboarding gating (the gap CLAUDE.md left open)
- **In-memory session, no persistence.** `src/features/onboarding/session.tsx`
  is a tiny context (`OnboardingProvider` / `useOnboarding`) holding one boolean.
  Honest for a mock and required by the phase brief: **no AsyncStorage, no new
  dependency.** Cold start of the JS bundle is always un-onboarded, so the flow
  is easy to demo; finishing or "continue without an account" flips the flag for
  the session.
- **Redirect gate in the root layout.** `app/_layout.tsx` gains an inner
  `RootNavigator` (mounted under the provider so `useSegments` is available):
  when not onboarded and not already on `/onboarding`, it renders
  `<Redirect href="/onboarding" />`. The onboarding screen calls `complete()`
  then `router.replace('/(tabs)')` so Back never returns into the flow.
- **Replay affordance.** Profile's "Replay onboarding" row calls `replay()` +
  `router.replace('/onboarding')` — a labelled dev/demo affordance, in voice.

### Onboarding nav shape
- **One route, internal step state** (`app/onboarding.tsx`) — not nested routes,
  mirroring `app/report/index.tsx`, so the five steps read as one gesture. Steps:
  welcome/role-framing → phone → mock OTP → optional volunteer opt-in →
  permission priming → map. The `/onboarding` Stack screen uses `animation:
  "fade"` (a first-run surface, not a card push).
- **Mock auth.** Phone step gates on a plausible 10-digit number (+91 prefix
  shown, not stored). OTP accepts **any 6 digits** after a brief fake verify
  delay; a caption states "Demo: any 6 digits will do." No real auth call. The
  volunteer opt-in genuinely calls `updateCurrentUser({ isVolunteer: true })`.
- **Permission priming is copy-only** (mock) — explains location + camera in
  voice, requests nothing (the real requests already live in the report flow's
  `useMediaCapture` / `useLocationFetch`). No new packages, per spec.

### Onboarding motion (named — animation-vocabulary)
- **Step slide (direction-aware transition)** — reused `StepShell` from the
  report feature: slides in from the right forward, left going back (250ms,
  ease-out entrance, micro fade exit). Reduced motion → plain fade (layout
  animators honour the OS setting).
- **Verify settle (scale-in)** — `VerifiedBeat`: an **indigo** disc scales
  0.6→1 on the token spring (never from 0), fades, holds ~0.9s, then advances.
  Indigo not marigold: verification is identity/trust; the step's marigold was
  the Verify CTA. Reduced motion → fade, no scale.
- **Progress dots (continuity transition)** — the active marker widens into a
  marigold pill and travels via `LinearTransition` (reduced-motion → snap).
- **Press feedback** — the shared Button 0.97 tap on every CTA.

### Profile tab
- **`app/(tabs)/profile.tsx`** replaces the placeholder. Live off
  `src/features/profile/useProfile.ts` (getCurrentUser → subscribeCurrentUser),
  so resolving a case elsewhere bumps impact here and a role flip reflects at
  once. Sections separated by hairline `ink/8%` top dividers (flat, no cards) —
  a quiet ledger.
- **Identity**: name (display) + mono phone, inline edit via `EditNameSheet`
  (same floating-sheet pattern as ManageCaseSheet → `updateCurrentUser({name})`).
  A **neem** "Verified volunteer" dot shows only when verified.
- **Impact**: `ImpactStat` renders numbers in Bricolage display, labels quiet;
  a restrained **number ticker** counts up once on mount, reduced-motion gated
  (else static). No badges/streaks.
- **Volunteer role**: the `Toggle` primitive drives
  `updateCurrentUser({isVolunteer})`; turning ON reveals one warm neem line
  ("You're on the volunteer list. Thank you.") via a **fade**; a dashboard link
  appears once volunteer.
- **Settings**: three mock notification `Toggle`s (local state only) with an
  honest "Preview — notifications switch on in a later update." note.

### Marigold budget (per screen)
- Onboarding: **one marigold CTA per step** (welcome CTA / send code / verify /
  opt-in / take-me-to-the-map) + the active progress-dot pill. Skip paths and
  Back are quiet indigo/ink.
- Profile: **zero marigold** — a deliberately quiet surface. Volunteer toggle +
  links are indigo; the verified badge + opt-in confirmation are neem (status,
  not decoration).

### review-animations self-review
**Approve.** Named: step slide, verify settle, progress-dot travel, name-sheet
rise/fall, impact number ticker, volunteer-confirm fade, toggle slide, press
feedback. All purposeful (orient / feedback / state), entrances ease-out,
on-screen moves ease-in-out, springs use the house token (damping 18, no
wobble), scale-ins start ≥0.6 (never 0), enter/exit asymmetric (standard in /
micro out), only transform + opacity animate, and **every** animation is
reduced-motion gated (VerifiedBeat, ImpactStat, ProgressDots, EditNameSheet, the
confirm fade is already its own reduced form, Toggle + Button primitives handle
their own).

### Strings added
New top-level **`onboarding.*`** (skip/next/back; `welcome`, `phone`, `otp` —
with `body(phone)` + `demoHint` + `verified`, `volunteer`, `permissions`
sub-objects) and **`profile.*`** (identity/edit-name sheet copy, volunteer role
lines + `volunteerTurnedOn`, links, mock notification settings + `settingsNote`,
`replayOnboarding` + hint, loading/error/retry). The `screens.profile`
placeholders are left in place per prior-phase convention.

### Verification
- `npx tsc --noEmit` clean (**exit 0**) under strict + `noUncheckedIndexedAccess`.
  Note: adding the `/onboarding` route required regenerating expo-router's typed
  routes (`.expo/types`) via the dev server before tsc recognised the href.
- `npx expo export --platform ios` **exit 0** (web export remains
  pre-existing-broken — ignored per the phase gate).

---

## Phase 9 — Whole-app polish + audit (FINAL)

### 1. System-states audit + the offline gap
- Audited every data-backed screen for empty / loading / error / **offline**.
  Every screen already shipped empty + loading + error in voice; **offline was
  the one universal gap** — `strings.system.offlineTitle/offlineBody` existed but
  was rendered nowhere.
- **Shared offline component, wired consistently.** New `src/ui/OfflineNotice.tsx`
  — a quiet hairline banner (muted ink dot + the direct "You're offline" line +
  the reassuring "We'll sync… the moment you're back"), reused on every
  data-backed screen. It sits *above* live content so stale-but-usable data stays
  visible (good offline UIs degrade, they don't blank out). Motion: a soft
  FadeInDown settle in (standard) / FadeOut (micro) — asymmetric, transform+
  opacity, reduced-motion honoured by the layout animators.
- **Connectivity signal via a lib context, not the Repository.** New
  `src/lib/connectivity.tsx` (`ConnectivityProvider` + `useOnline()`), wired in
  `app/_layout.tsx` under the RepositoryProvider. Kept in the lib layer because
  connectivity is a *device* concern, not a *data* one — so the frozen Repository
  interface stays untouched. It defaults **online** (this design-first mock build
  has no live network and NO new dep is allowed — NetInfo isn't installed) and
  takes an injectable `online` prop, exactly mirroring how RepositoryProvider
  takes an injectable repository. The native/backend phase drops a real
  `@react-native-community/netinfo` listener in behind `useOnline()` and every
  screen's offline state lights up with zero screen changes. The state is
  designed, wired, reachable, and Supabase/native-ready — not dead code, just
  awaiting the one real signal the mock layer can't provide.
- **Where each notice renders:** map (top overlay, under the filters, over the
  live pins); my-reports (under the header); feed (under the header in
  loading/error/content); profile (under the header in every state + top of the
  ledger); volunteer (in the shared header, so it shows in every branch —
  loading/error/gate/dashboard); case detail (top of the loaded content, below
  the media). **Report + SOS are create-only modal task flows** — they carry
  loading (submitting) + a direct error state already; empty/offline don't apply
  to a focused one-shot flow the way they do to a browse surface, and a banner on
  a modal would fight the task. Their submit paths already surface a direct,
  non-apologetic error, so they're complete for their shape. Documented rather
  than force-fitting a banner.

**System-states audit table** (E=exists, ✔=built this phase, —=n/a for shape):

| Screen | empty | loading | error | offline |
|---|---|---|---|---|
| Home/Map | E | E | E | ✔ |
| My reports | E | E | E | ✔ |
| Feed | E | E | E | ✔ |
| Profile | — | E | E | ✔ |
| Volunteer dashboard | E | E | E | ✔ |
| Case detail | — (notFound) | E | E | ✔ |
| Report flow | — | E (submitting) | E (submitError) | — (modal task) |
| SOS flow | — | E (sending) | E (sendError) | — (modal task) |
| Onboarding | — | E (send/verify) | E (opt-in error) | — (pre-auth first-run) |

Loading states are all branded (indigo `ActivityIndicator` + in-voice line, or
the map's quiet floating card) — no bare spinners on white.

### 2. Marigold sweep
Grepped every `marigold` across `app/` + `src/`. Verdicts:
- **Onboarding welcome kicker → demoted to indigo** (`app/onboarding.tsx`
  WelcomeStep). Fresh-eyes call at high effort: the welcome step carried three
  marigolds at once — the kicker caption, the active progress-dot pill, and the
  "Get started" CTA. The CTA is the correct single primary *action*; the pill is
  tiny cross-step wayfinding chrome (a 12px dot, consistent across all 5 steps —
  demoting only its welcome instance would make the progress indicator
  inconsistent, so it stays). The **kicker was the spray**: a decorative brand
  label with no action, competing with the CTA for the eye on the first-
  impression surface. Demoted to **indigo** (not ink/60%) — indigo is the app's
  secondary brand colour and reads as a warm wayfinding label, keeping brand
  warmth without spending marigold. Result: one marigold action + one tiny
  marigold wayfinding marker.
- **Report-flow marigold thread — KEPT, adjudicated.** The category step shows
  marigold in three spots at once (progress rail in StepHeader, the selected
  card's hairline+glyph, the Next CTA). This is intentional and coherent, not
  spray: the *entire* report flow is themed marigold because marigold IS the
  Report action's own identity colour (CLAUDE.md). The rail + CTA are the flow's
  continuous marigold thread; the card selection is a *selection state* in that
  same thread ("chosen"), not a competing action. One semantic, one colour.
- **All status marigold** (StatusBadge/StatusTimeline `reported`, FilterBar,
  pinVisual) — exempt, status use only.
- **Every screen's primary confirmed singular:** map=Report, feed=compose pill
  (ComposeSheet is a separate scrimmed surface → Post), volunteer dashboard=0
  (opt-in when gated), ManageCaseSheet=resolve, profile=0, case=thank XOR manage
  (mutually exclusive), report=Next/Submit, sos=Send (red, not marigold),
  onboarding=one CTA/step. No screen carries two marigold actions.

### 3. Orphaned strings deleted
Verified unreferenced across `app/` + `src/` (grep-clean), then removed from
`src/lib/strings.ts`:
- The **entire `screens.*` object** — `screens.map`, `screens.myReports`,
  `screens.feed`, `screens.profile`, `screens.volunteer`, `screens.reportStub`,
  `screens.sosStub`, `screens.caseStub`. Every feature phase replaced these with
  canonical top-level keys (`map.*`, `myReports.*`, `feed.*`, `profile.*`,
  `volunteer.*`) but left the placeholders in place; all are now dead and gone.
- The **`volunteerFlow` object** — superseded by the canonical `volunteer.*`
  section in Phase 6.
- Also cleaned the now-stale "left in place per convention" comments in the
  `feed.*` / `profile.*` / `volunteer.*` doc-comments that referenced the deleted
  placeholders. Nothing still-referenced was touched (`actions.*`, `empty.*`,
  `system.*` retained — `system.*` is now live via OfflineNotice).

### 4. Typewriter timing fix (report confirmation)
`src/features/report/ReportConfirmation.tsx`. The bug: type-on starts after a
`standard` (250ms) delay, then types the id line at `TYPE_STEP_MS` (45ms)/char.
"MOH-0042 is now on the map." = 27 chars → 250 + 27×45 = **1465ms**, against a
fixed `HOLD_MS = 1400` — the hold ended **65ms before** the last character
landed, cutting the line off mid-type. Fix: **derive the hold from the actual
type-on length** instead of a magic constant — `holdFor(len) = TYPE_START_MS
(250) + len×TYPE_STEP_MS (45) + SETTLE_MS (500)`. For the 27-char id that's
**1965ms**, so the hold now outlasts the 1465ms type-on by a comfortable 500ms
settle beat, and it's robust to any future id length. Reduced motion (id shown
whole) → `standard + settle`. Feel is identical: same 250ms start, same 45ms
cadence, same bloom/check — only the hold got longer and safe. Shared the start
delay as `TYPE_START_MS` so the effect and `TypedId` can't drift.

### 5. review-animations — final full pass
Ran the skill's Ten Standards over **every** animation in the app (self-review,
the skill is `disable-model-invocation`). Per-animation verdict:

| Animation (file) | Named | Verdict |
|---|---|---|
| Pin drop + ripple (CasePin) | scale-in 0.6→1 + slide-in + single ripple, token spring | Pass |
| Pin breathing pulse (CasePin) | Pulse, looped ease-out, reduced-motion off | Pass |
| Status timeline fill sweep (StatusTimeline) | Fill sweep, scaleY origin-top | Pass |
| Timeline node pop (StatusTimeline) | Node pop, spring 0.6→1, staggered | Pass |
| Confirmation bloom (ReportConfirmation) | one-shot Pulse, 400ms celebration budget | Pass |
| Confirmation check + typewriter (ReportConfirmation) | scale-in 0.6→1 + typewriter | Pass (timing fixed, #4) |
| Confirmation → map handoff | Continuity transition | Pass |
| Report step transitions (StepShell) | direction-aware transition | Pass |
| Report progress rail (StepHeader) | scaleX, ease-in-out, reduced snaps | Pass |
| Category card press (CategoryStep) | press feedback 0.98 micro | Pass |
| SOS send button press (sos) | press 0.97 micro | Pass |
| SOS sent confirmation (sos) | plain FadeIn, no bloom (not a win) | Pass |
| Claim settle / resolve neem bloom (ManageCaseSheet) | Settle + neem bloom 0.6→1 | Pass |
| Sheet rise/fall (ManageCaseSheet, ComposeSheet) | asymmetric SlideInDown/SlideOutDown + scrim | Pass |
| Feed like pop (PostCard) | Like pop spring 0.85→1 | Pass |
| Feed comment expand | asymmetric FadeIn/FadeOut | Pass |
| List staggers (my-reports, feed, volunteer) | FadeInDown 30ms, capped 8 | Pass |
| Onboarding step slides (StepShell) | direction-aware transition | Pass |
| Onboarding verify beat (VerifiedBeat) | scale-in 0.6→1 indigo | Pass |
| Onboarding progress dots (ProgressDots) | Continuity transition, LinearTransition | Pass |
| Impact count-up (ImpactStat) | number ticker, reduced-motion static | Pass |
| Segmented toggle (SegmentedToggle) | segment slide, interruptible translateX | Pass |
| Toggle knob (Toggle) | micro knob slide | Pass |
| Button press (Button) | 0.97 micro, custom ease-out | Pass |
| Map callout (CaseCallout) | asymmetric FadeInDown/FadeOutDown | Pass |
| Gallery swipe (MediaGallery) | native scroll physics (frequent gesture) | Pass |
| **Offline notice (OfflineNotice, NEW)** | fade+settle in / fade out, asymmetric | Pass |

Checks applied to all: justified purpose; frequency-appropriate (high-frequency
gestures left to native physics, no motion on keyboard actions); ease-out
entrances / ease-in-out moves / no `ease-in`; sub-300ms UI (the 400ms blooms are
the sanctioned rare-celebration budget); **no `scale(0)`** (house floor is 0.6
for signature scale-ins, 0.85–0.98 for micro); interruptible where gesture-driven
(springs/transitions, not restart-from-zero keyframes); **transform+opacity only**
(fills use scaleY/scaleX, never height/width); **reduced-motion gated on every
one**; asymmetric enter/exit on all overlays/settles; staggers 30ms + capped +
non-blocking. **Overall: APPROVE** — 27 animations, zero feel-breaking
regressions, zero blocks.

### 6. General polish
- Added `accessibilityRole="alert"` + a combined label to OfflineNotice so the
  screen reader announces it. Verified the existing a11y coverage held up
  (ImpactStat groups value+label; pins, buttons, toggles, links all labelled).
- Kept every change surgical — no refactors, no new features, no redesigns. The
  only visual change is the onboarding kicker colour and the added offline
  banners; both are within the branding system.

### Verification
- **Zero direct mock imports** in `app/` or `src/features/` (grep-clean).
- Orphaned string keys grep-clean (`strings.screens` / `volunteerFlow` gone).
- `npx tsc --noEmit` → **exit 0** (strict + `noUncheckedIndexedAccess`).
- `npx expo export --platform ios` → **exit 0** (web export remains
  pre-existing-broken — ignored per the phase gate).
