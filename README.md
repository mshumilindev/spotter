# Spotter

Adaptive training MVP built with React, TypeScript, Vite, Firebase Auth, Firestore, TanStack Query, and TanStack Router.

## Firestore Model

All user data is scoped under `users/{uid}`:

- `profile/core`
- `profile/preferences`
- `gym/setup`
- `gym/patterns`
- `habits/today`
- `habits/logs/{dateKey}`
- `program/current`
- `program/meta`
- `body/status`
- `memory/preferences`
- `sessions/{sessionId}`
- `sessions/{sessionId}/sets/{setId}`
- `insights/today`

The app does not store a whole-app state blob. Pages use route-scoped queries and explicit narrow writes. Derived engine outputs are recomputed locally; only saved programs, logs, stable user inputs, and optional daily insight summaries are persisted.

## State Ownership

- Firestore owns persisted product data.
- Zustand owns page-level hydrated snapshots, unsaved drafts, and transient UI.
- Deterministic engines own training decisions.
- AI is only an analysis/parsing layer. Body analysis uses `VITE_BODY_ANALYSIS_ENDPOINT`; the OpenAI key lives only in Firebase Functions secrets.
- Program architecture is a persisted profile preference: system choice, full body, upper/lower, push-pull-legs, classic split, or specialization. The deterministic engine can resolve system choice from frequency, recovery, adherence, gym density, plateau, and body signals.
- Preference memory stores repeated substitutions, lighter-load bias, and override patterns as narrow behavior signals. The engine uses those signals for future exercise selection and program fit.
- Wizard screens use D3-driven infographics for profile, gym, and program signal maps. These are presentation of deterministic signals, not training decision logic.
- `useResolvedTrainingState` is the central runtime aggregation hook. It combines profile, gym, habits, body analysis, current program, recent sessions, and preference memory into one resolved decision state for dashboard and recommendations.

Pages fetch only the documents they need. React Query keeps those reads fresh for 10 minutes and cached for 30 minutes, so returning to a page in the same app session does not trigger another Firestore read while data is fresh. Writes are explicit and narrow: save section, generate program, start session, log set, complete session.

Stores are intentionally small and page-scoped: profile, gym, habits, program, workout, and UI. They are not a Firestore mirror and they are not a whole-app state blob.

## Cost Efficiency

- No global Firestore listener.
- No autosave of the full app state.
- No route-level refetch on normal page revisit while React Query data is fresh.
- Form pages keep local drafts and save explicitly by section.
- Workout sets are written as narrow set documents.
- Recent session reads are limited. Session summaries store volume, adherence, failures, and exercise summaries so the engine can adapt from history without reading every old set.
- Workout execution supports explicit set logs, actual load, RPE, manual override reasons, and quick exercise substitution. These are stored as behavior/performance signals for future decisions.
- Completed sessions include post-session feedback (`too-hard`, `ok`, `too-easy`). That feedback updates preference memory and changes future load bias, fatigue handling, and program fit.
- Daily habits use date-keyed log docs.

## Local Setup

Firebase config is read from Vite env vars. Copy `.env.example` if needed and set the `VITE_FIREBASE_*` values.

Body analysis runs through Firebase Functions. Store the OpenAI key as a Firebase secret, not in Vite envs or client code:

```bash
firebase functions:secrets:set OPENAI_API_KEY
```

Then deploy functions and hosting:

```bash
npm install
npm --prefix functions install
npm run dev
```

## Deploy

```bash
npm run build
npx firebase-tools deploy --only functions,firestore:rules,hosting
```
