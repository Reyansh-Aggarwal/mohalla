# Mohalla — Build Prompt

## TL;DR
Build **Mohalla**, a mobile app that turns any local into a first responder for the street animals around them. Someone sees an injured dog, a cat in danger, an abuse situation — instead of walking past because "I don't have time," they open Mohalla, and in three taps the animal is on a map, visible to nearby volunteers who can claim and resolve it. The app's job is to make that report feel *fast, alive, and worth it*. Stack: **React Native + Expo + NativeWind v5 + TypeScript**. Approach: **design-first** on a typed mock-data layer that is **Supabase-ready**.

## Product Vision
*Mohalla* means neighborhood — the few streets you actually walk. The app is built on one belief: most people are not callous, they are just frictionless-path seekers. They would help if helping were easy and if they could see it mattered. So Mohalla removes every gram of friction from reporting, and then shows the reporter that their 20-second act became a resolved case, a healed animal, a volunteer who showed up. The product is not a database of animal complaints; it is a living map of a neighborhood taking care of itself. Every screen should feel warm, immediate, and locally *alive* — not like a government grievance portal. The design is the incentive: it should feel good to open, good to report, and good to come back and see what happened.

---

## YOUR ROLE: ORCHESTRATOR ONLY

You are the **orchestrator**, running as the **Fable** model. **Do not exceed "high" effort** on yourself at any point — you plan, route, and review; you do not grind.

**You write no feature code.** Every piece of implementation — screens, components, animations, data layer, navigation, state, mock data, types — is **delegated to Opus subagents** (Opus 4.8). Your job is to:
1. Decompose the build into well-scoped tasks with crisp acceptance criteria.
2. Route each task to an **Opus subagent**, choosing the effort level that fits the task (higher effort for architecture/animation-heavy work, lower for repetitive wiring) — but the *model* for all implementation is Opus.
3. **Review every deliverable** when a subagent returns: check it against the acceptance criteria, the branding system, the quality floor, and the design mandate below. Send it back if it falls short. Nothing merges unreviewed.
4. Keep the shared contracts (types, design tokens, branding, routing rules) coherent across subagents.

### Before you build anything: write `CLAUDE.md`
Your **first action** is to author a `CLAUDE.md` at the project root. It must contain, at minimum, two sections:

**1. Model-routing section.** A table/policy the whole build follows:
- Orchestrator = Fable, effort ≤ high, no feature code.
- All implementation = Opus subagents. Specify which task classes get which effort (e.g. design system + signature animations + navigation architecture → higher-effort Opus; CRUD screens, list rendering, mock-data authoring, copy → standard-effort Opus).
- Note that design/animation work must invoke the design skills (see Design Mandate) and pass the animation review before you accept it.

**2. Branding system.** The single source of truth for the visual identity, defined *before* screens are built so every subagent derives from it:
- Palette: 4–6 named hex values with usage rules (surface, ink, primary, the emotional accent, status colors for reported/acknowledged/resolved/SOS).
- Typography: a display face and a body face (chosen for Mohalla specifically, not defaults), a type scale, and weight/spacing rules.
- Motion language: durations, easing, and the one signature interaction.
- Iconography, radius, elevation, and spacing scale (NativeWind v5 tokens).
- Voice & tone for copy: warm, local, active-voice, sentence case; errors that direct rather than apologize; empty states that invite action.
Derive the branding from Mohalla's own world (neighborhood streets, the animals, the act of showing up) — **not** from generic AI-design defaults (cream + serif + terracotta, black + acid-green, or broadsheet hairlines). Justify the identity in one short paragraph.

Do not start screens until `CLAUDE.md` exists and its branding + routing sections are complete.

---

## DESIGN MANDATE

Mohalla lives or dies on feeling **attractive, active, and alive** — the subconscious incentive to open and reuse it. Treat this as a first-class requirement, not polish added at the end.

- **Invoke `frontend-design` skill** whenever establishing visual direction or designing a screen.
- **Invoke the skills in `.claude/skills/`** whenever creating an animation or design:
  - `emil-design-eng` — for UI polish, component feel, and the invisible details.
  - `animation-vocabulary` — to name the exact motion you intend before building it.
  - `review-animations` — every animation must pass this review before you (orchestrator) accept the deliverable.
- "Alive" means: a map that breathes with real-time-feeling activity, status changes that animate, a report flow that feels quick and rewarding, resolved-case moments that land emotionally, tasteful micro-interactions on claim/resolve/thank. Restraint still applies — spend boldness on the signature, keep everything else quiet and disciplined. Respect reduced-motion, visible focus, and mobile responsiveness.

---

## PROBLEM STATEMENT
People encounter street animals in distress constantly, but the gap between *noticing* and *acting* is filled with friction and doubt: Who do I call? Will anyone actually come? Is it even worth stopping? So most people walk past. Meanwhile, people who *would* help — local animal lovers, feeders, rescuers, NGO volunteers — have no reliable, low-latency signal of where they're needed nearby. Mohalla closes that loop: near-zero-friction reporting for anyone, and a live, claimable case map for the people ready to help.

## TARGET AUDIENCE
- **Reporters (everyone):** ordinary locals, commuters, shopkeepers, students — anyone who sees something. India-first; the name and tone assume neighborhood familiarity. Must be usable with zero training and, optionally, zero signup (anonymous report).
- **Volunteers / rescuers:** animal lovers, feeders, independent rescuers, and NGO/shelter volunteers who want a nearby, trustworthy queue of real cases. A single account can be both a reporter and a volunteer via a toggle.

---

## APPROACH (follow exactly)
**Design-first on a typed, Supabase-ready mock layer.**
1. Orchestrator writes `CLAUDE.md` (routing + branding).
2. Opus subagent(s) build the design system + navigation shell from the branding.
3. Define the **typed data contracts** (Case, User, StatusEvent, FeedPost, etc.) and a **repository interface** with a **mock implementation** — so the UI is fully navigable on realistic mock data now, and a Supabase implementation drops in behind the same interface later.
4. Build screens against mocks, screen by screen, each meeting the design mandate and quality floor.
5. Backend (Supabase: auth, Postgres, storage, realtime, push) is a later phase behind the existing repository interface — do **not** block the UI on it.

## TECH STACK (required)
- **React Native + Expo** (managed workflow).
- **NativeWind v5** for styling (design tokens defined in the branding system).
- **TypeScript** throughout, strict.
- Maps: `react-native-maps` (Google provider). Media: `expo-camera` / `expo-image-picker` (compress before "upload"). Navigation: Expo Router or React Navigation. Notifications: `expo-notifications` (wired in the backend phase).
- Backend target (later): **Supabase** — auth (phone OTP), Postgres, storage, realtime, edge functions, push.

---

## FEATURE SET
1. **Report an animal issue** — photo/video + auto location + category (injured / abuse / stray hazard / dead) + description. Anonymous option.
2. **Duplicate/nearby-report dedup** — before submit, surface "this animal may already be reported nearby" with a tap-to-view, to prevent 5 reports for 1 dog.
3. **Live status tracker** — reported → acknowledged → resolved, as an animated timeline.
4. **SOS / emergency flag** — one red button; quick photo + location; instant alert to nearby volunteers.
5. **Map view** — active reports as pins, category/status filters, hotspot density.
6. **Volunteer dashboard** — nearby case list, claim a case, update status, mark resolved.
7. **Resolution proof** — volunteer attaches an "after" photo when resolving.
8. **Thanks / kudos loop** — reporter is notified on resolution and can thank the volunteer who showed up.
9. **Community feed** — updates + awareness posts; like / comment / share; post an update.
10. **Push notifications** — case updates, nearby SOS alerts (backend phase).
11. **Anonymous reporting** + **basic volunteer verification** (reduce fraud/misuse).
12. **Light impact stats** — on the profile: reports made, animals helped, cases resolved. (No streaks, badges, or gamification — keep it honest and quiet.)

## SCREENS
- **Onboarding / Auth** — phone OTP; role framing (report now / also volunteer); permission priming (location, camera). Anonymous quick-report entry.
- **Home / Map** — the live map (signature surface), filters, SOS button, "report" CTA.
- **Report flow** — camera → category → auto-location (editable) → description → dedup check → submit → confirmation.
- **Case detail** — media, category, status timeline, who claimed it, location, resolution proof, thank action.
- **My reports** — list + status; tap into case detail.
- **Volunteer dashboard** — incoming/nearby cases, claim, update status, resolve (with proof).
- **Community feed** — scroll, like/comment/share, compose post.
- **Profile** — report/claim history, light impact stats, role toggle, settings, notification preferences.
- **System states** — empty, loading, error, and offline states designed as first-class, in-voice screens.

## UX FLOWS (keep distinct from screens)
- **Onboarding:** phone OTP (or continue anonymously) → optional volunteer opt-in → grant location + camera → land on live map.
- **Report an incident:** tap Report → capture photo → pick category → auto-fetch location (editable) → add description → dedup prompt → submit → animated confirmation → case appears on map.
- **Track report:** My reports → animated status timeline → push/notification on each update → thank volunteer on resolve.
- **SOS:** tap red button → quick photo + location → instant alert fan-out to nearby volunteers → live acknowledgement.
- **Volunteer:** dashboard → nearby case list → open case → claim → update status → mark resolved with proof photo.
- **Map explore:** filter by category/status → tap pin → case detail.
- **Community feed:** scroll posts → like/comment/share → compose an update.
- **Profile:** view history → light impact stats → toggle volunteer role → settings → notification preferences.

---

## DATA / ARCHITECTURE NOTES
- Define typed models (`Case`, `CaseStatusEvent`, `User`, `Volunteer`, `FeedPost`, `Category`, `Location`) and a `Repository` interface with a `MockRepository` seeded with realistic, neighborhood-flavored data (varied categories, statuses, timestamps, locations, a few in-flight SOS). The Supabase implementation later satisfies the same interface.
- Keep all user-facing copy in a strings module (English v1, ready for Hindi/regional).
- "Nearby" is radius-based (3–5 km) around the user's location.

## QUALITY FLOOR (orchestrator enforces on review)
- TypeScript strict, no `any` leaks across module boundaries.
- Every animation passes `review-animations`; reduced-motion respected.
- Responsive down to small phones; visible keyboard focus; accessible labels.
- Empty/error/offline states present for every data-backed screen.
- Copy in the branded voice: active, sentence case, directs rather than apologizes.
- Nothing is "done" until the orchestrator has reviewed it against these and the branding system.
