# Game Discovery, Feedback and Sponsor Visibility Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Enrich every game listing with useful decision-making information, collect private anonymous ratings and improvement suggestions, and keep voluntary sponsorship visible regardless of list length.

**Architecture:** Keep the existing React single-page launcher and zero-dependency Node server. Game metadata and an inline feedback form live in the launcher; feedback is submitted as a validated `game_feedback` event to the existing same-origin `/api/e` endpoint. The server stores feedback with existing NDJSON events, while the rollup report aggregates ratings and prints suggestions without visitor hashes.

**Tech Stack:** React 19, TypeScript, CSS, lucide-react, Node.js, Playwright, Vitest-compatible browser verification.

---

### Task 1: Enrich game discovery

**Files:**
- Modify: `src/pages/Home.tsx`
- Modify: `src/index.css`

**Steps:**
1. Extend `GameInfo` with a richer introduction, three concrete highlights, age range, typical session length and controls; use facts already documented in `README.md`.
2. Render five semantic game articles with one unambiguous play link per game and a separate feedback trigger.
3. Move the only sponsor link from the list footer into the sticky site header; use a lime high-contrast treatment and compact mobile copy.
4. Preserve keyboard focus, 44px touch targets, reduced-motion behavior and 320px+ layouts.
5. Run `npm run check` and confirm no type errors.

### Task 2: Add private game feedback

**Files:**
- Create: `src/lib/feedback.ts`
- Create: `src/components/GameFeedback.tsx`
- Modify: `src/pages/Home.tsx`
- Modify: `src/index.css`

**Steps:**
1. Add an accessible inline form per game with required 1–5 star rating, optional improvement topics, optional 500-character suggestion, explicit privacy copy and no public review wall.
2. Disable duplicate submission while pending; keep entered values after network failure; announce success and error through a live region.
3. POST JSON to `/api/e` with `e: "game_feedback"`, game id, rating, topics and message. Await a successful HTTP response before showing confirmation.
4. Remember only the submitted rating and timestamp locally to label the trigger after reload; do not persist comment text.
5. Extend Playwright checks to open the form, validate empty submission, submit feedback, verify the request payload and success state, and reopen without losing the saved rating.

### Task 3: Store and report improvement needs

**Files:**
- Modify: `deploy/server.mjs`
- Modify: `scripts/metrics-rollup.mjs`
- Create: `scripts/verify-feedback.mjs`
- Modify: `scripts/verify-platform.mjs`
- Modify: `deploy/README.md`

**Steps:**
1. Allow `game_feedback`; validate game id, a required numeric integer rating 1–5, up to three known topics and a trimmed Unicode message of at most 500 characters. Reject missing, coercible or out-of-range ratings.
2. Keep the existing 4KB request cap, same-origin check, daily salted visitor hash and rate limiting. Await the NDJSON append so success means the feedback was written.
3. Add feedback totals, per-game count/average rating, topic counts and recent suggestions to the rollup; never print visitor hashes.
4. Make the verification server capture feedback POST bodies and return 204.
5. Test valid feedback, invalid ratings, overlong messages, Unicode preservation, startup/daily retention cleanup, legacy source metrics and report redaction with local server fixtures.

### Task 4: Update privacy and editorial copy

**Files:**
- Modify: `src/pages/Privacy.tsx`
- Modify: `README.md`

**Steps:**
1. Explain that feedback is sent only after explicit submission, contains rating/topics/message, is not public and must not include personal information.
2. Replace the obsolete “no comments” statement and update the privacy date.
3. Document the richer launcher, private feedback workflow and sponsor placement.

### Task 5: Verify the complete platform

**Files:**
- Modify: `scripts/verify-platform.mjs`

**Steps:**
1. Run `npm run check` and `npm run build`; expect successful TypeScript and Vite builds.
2. Run `npm run verify`; expect all five game entries, feedback flow, sticky sponsor entry, game launches and existing offline/PWA checks to pass.
3. Inspect `verification-shots/platform-1440.png`, `platform-768.png` and `platform-375.png` for clipping, contrast, content hierarchy and fixed/sticky sponsor obstruction.
4. Review the final diff and confirm no generated `dist/`, screenshots or local feedback data are committed.
