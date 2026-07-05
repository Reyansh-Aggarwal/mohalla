# Mohalla — Project Constitution

Mobile app: locals report street-animal problems (injured / abuse / hazard / dead); nearby volunteers claim and resolve. Full brief: `prompt.md`. Stack: React Native + Expo (managed), NativeWind v5, TypeScript strict. Design-first on a typed mock layer, Supabase-ready.

---

## Model Routing

The whole build follows this policy. The orchestrator enforces it on every task hand-off and every review.

| Role | Model | Effort | Scope |
|---|---|---|---|
| Orchestrator | Fable | ≤ high (never above) | Decompose, route, review, keep contracts coherent. **Writes no feature code.** |
| Design system, signature animations, navigation architecture, map surface | Opus subagent | medium-high | The work the app is remembered by. |
| Screens (report flow, case detail, dashboard, feed, profile), data contracts, repository layer | Opus subagent | low-medium | Feature work against the branding + contracts. |
| Mock data authoring, copy/strings module, list wiring, settings screens | Opus subagent | low | Repetitive, well-specified work. |

Rules:
- **All implementation is Opus.** No task class routes to any other model.
- Design/animation work must invoke the design skills (`frontend-design`, `emil-design-eng`, `animation-vocabulary`) while building, and every animation must pass `review-animations` before the orchestrator accepts the deliverable.
- Writing Tasks must invoke the /caveman skill 
- Nothing merges unreviewed. The orchestrator checks each deliverable against acceptance criteria, this branding system, and the quality floor in `prompt.md`.

---

## Branding System

**Why this identity:** Mohalla's world is the Indian street at ground level — whitewashed walls, marigold garlands strung over doorways, the indigo-blue doors of old mohallas, neem trees, and the dusk hour when feeders go out and strays are most visible. The palette is taken from that world directly: warm whitewash surfaces, deep indigo ink, marigold as the color of action and celebration, neem green for healing. It reads warm and civic — a neighborhood noticeboard, not a government grievance portal and not a startup landing page.

### Palette

| Token | Hex | Use |
|---|---|---|
| `whitewash` | `#FBF9F4` | App surface. Warm white of a sunlit wall. |
| `ink` | `#1F2437` | Text, icons. Indigo-black, never pure black. |
| `marigold` | `#F0A028` | Primary. CTAs, the Report action, celebration moments. Also **reported** status. |
| `indigo` | `#34518F` | Secondary. Links, volunteer identity, **acknowledged** status. |
| `neem` | `#3E8E5A` | **Resolved** status, healing, success. |
| `sos` | `#D93B3B` | SOS only. Never decorative. |

Usage rules: marigold is spent, not sprayed — one primary action per screen. Status colors appear only as status. Surfaces stay quiet (`whitewash` + soft `ink` opacities); color means something happened.

### Typography

| Role | Face | Notes |
|---|---|---|
| Display | **Bricolage Grotesque** | Headlines, big numbers, confirmation moments. Warm, characterful. Use with restraint. |
| Body | **Instrument Sans** | All UI text. Friendly, neutral, tight. |
| Utility | **IBM Plex Mono** | Case IDs, timestamps, coordinates, distances. Data feels like data. |

Scale (px): 32 display / 24 title / 18 section / 16 body / 14 secondary / 12 caption. Weights: display 700, titles 600, body 400–500. Line height 1.4 body, 1.1 display. Sentence case everywhere, including buttons.

(Hindi/regional later: pair with Noto Sans Devanagari; all copy already lives in the strings module.)

### Motion Language

- Durations: 150ms micro / 250ms standard / 400ms signature moments. Ease-out for entrances, ease-in-out for moves; spring (gentle, no wobble) for the signature.
- **Signature interaction — "the pin drop":** on report submit, the case pin drops onto the live map with a single soft ripple — *your report is now real and visible*. Live pins on the map breathe with a slow subtle pulse (the "alive" feel). This is where the boldness budget goes; everything else stays quiet.
- Status timeline animates on change (fill sweep reported → acknowledged → resolved).
- `prefers-reduced-motion`: pulses stop, pin drop becomes a fade, timelines snap.

### Shape, Space, Elevation

- Radius: 16 cards, 12 inputs, full-pill chips and the SOS button.
- Spacing: 4pt scale (4/8/12/16/24/32).
- Elevation: soft single shadow for floating layer (bottom sheet, SOS button); flat cards with hairline `ink/8%` borders otherwise.
- Icons: rounded, 2px stroke, filled variant only for active states.

### Voice & Tone

Warm, local, active voice, sentence case. The app talks like a helpful neighbor, not a system.

- Buttons say what happens: "Report this animal", "Claim this case", "Mark resolved".
- Errors direct, never apologize: "Couldn't fetch location. Turn on GPS and try again."
- Empty states invite: "Nothing reported near you right now. That's a good day."
- Resolution lands emotionally but plainly: "Resolved. Rocky was picked up by Asha."

---

## Conventions

- TypeScript strict; no `any` across module boundaries.
- All user-facing copy in `src/lib/strings.ts`.
- Data access only through the `Repository` interface (`src/data/`); UI never imports the mock directly.
- NativeWind v5 (preview, Tailwind v4) tokens live in `global.css` `@theme`, mirrored for JS in `src/ui/tokens.ts`. Both stay in sync with this file.
- Every data-backed screen ships its empty / loading / error / offline state.
