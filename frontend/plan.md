# Scam Shield implementation plan

## Product scope
Scam Shield is a dark-first fintech security frontend for explainable transaction risk intelligence. It integrates with the existing FastAPI service at `VITE_API_BASE_URL` (default `http://127.0.0.1:8000`) and never modifies or replaces the backend model.

## Implementation approach
- React + Vite + TypeScript single-page application with route-aware page state and browser history.
- Centralized typed API client for `/api/health`, `/api/score`, and optional endpoints. Optional endpoints are probed and represented as unavailable when missing; responses are never fabricated as real backend data.
- Reusable shell, cards, status badges, data tables, charts, empty/error states, and scoring components.
- Recharts for grounded analytics and Framer Motion for restrained transitions and the score gauge.
- Mobile-first responsive layout with a collapsible sidebar and accessible controls.
- A clearly labelled local simulation feed is used only when `/api/stream` is unavailable.

## Project structure
- `src/App.tsx`: route state, shared app state, and page composition.
- `src/services/api.ts`: typed HTTP client, timeout handling, health checks, and optional endpoint probes.
- `src/types.ts`: API and UI contracts.
- `src/components/`: shell, reusable UI, charts, scoring, and transaction components.
- `src/pages/`: Overview, Score a Payment, Transaction Monitor, Model Performance, and How It Works.
- `src/index.css`: visual system, responsive layout, and component primitives.
- `public/manus-routes.json`: source route manifest for all application pages.

## Design direction

### Style options
- **Probability 0.06 — Signal Noir:** a security-operations console with luminous status signals and dense but calm information hierarchy.
- **Probability 0.05 — Quiet Ledger:** restrained institutional finance with editorial spacing and muted data surfaces.
- **Probability 0.04 — Neon Audit:** high-contrast cyber-finance with brighter accents and more visible telemetry.

**Chosen style: Signal Noir.**

- **Design Movement:** premium fintech security tooling, borrowing the composure of institutional dashboards and the precision of observability consoles.
- **Core Principles:** every number earns its place; status is immediately legible; explanations sit beside decisions; motion confirms state rather than decorates it.
- **Color Philosophy:** near-black surfaces make risk colors feel consequential. Mint signals trusted flow, amber signals attention, and rose signals intervention. A restrained blue-violet accent marks intelligence without competing with decisions.
- **Layout Paradigm:** a persistent navigation rail anchors the product while content uses asymmetric split panels: decision summaries on the left, evidence and activity on the right.
- **Signature Elements:** a thin vertical signal rail on active navigation; monospaced score numerals with segmented labels; subtle grid-line and radial-glow textures behind high-value decision panels.
- **Interaction Philosophy:** buttons are explicit and stateful. Loading, unavailable, simulated, and connected states are always named. Filters and examples produce visible changes, not decorative feedback.
- **Animation:** use 180–320ms ease-out transitions, slight panel lift on hover, and a single draw-in animation for the risk gauge. Avoid looping motion except for an intentionally live stream indicator.
- **Typography System:** Inter for interface text and JetBrains Mono for scores, IDs, timestamps, and API values. Headings are compact and semibold; body copy is readable and low-contrast; numerical emphasis is monospaced.
- **Brand Essence:** explainable transaction intelligence for teams that need to make safer payment decisions quickly; precise, vigilant, credible.
- **Brand Voice:** direct, calm, and operational. Example lines: “Decision context, not black-box confidence.” / “Review the signal before you release the funds.”
- **Wordmark & Logo:** a compact shield mark split by a vertical signal line, paired with a tracked uppercase wordmark.
- **Signature Brand Color:** electric indigo `#7C83FD`, used sparingly for intelligence, focus, and active navigation.

## Serving and verification
The app will be served on the managed preview through the project runtime dev command. TypeScript diagnostics will be registered before implementation. The build will be checked with `pnpm build`, and the preview will be inspected for the primary routes after the UI is implemented. A checkpoint will be saved to the canonical remote after validation.
