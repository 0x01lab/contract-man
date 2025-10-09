# Repository Guidelines

## Project Structure & Module Organization
- `src/main.tsx` bootstraps Vite; `src/App.tsx` renders the root view.
- Domain components live under `src/`, with shared helpers in `src/lib/` (e.g., `utils.ts` for the `cn` Tailwind helper).
- Global styles live in `src/index.css` and `src/App.css`; Tailwind tokens flow through those files.
- Static assets belong in `src/assets/`; `public/` serves files verbatim at build time.
- Vite, TypeScript, ESLint, and Tailwind configs live at the repo root—extend them in place to keep tooling centralized.

## Build, Test, and Development Commands
- `pnpm install` — install dependencies; always use pnpm to respect the lockfile.
- `pnpm dev` — run the Vite dev server with HMR on `http://localhost:5173`.
- `pnpm build` — type-check via `tsc -b` then bundle static assets into `dist/`.
- `pnpm lint` — check React + TypeScript code against the shared ESLint config.
- `pnpm preview` — preview the production bundle locally after `pnpm build`.

## Coding Style & Naming Conventions
- TypeScript first—prefer function components and React hooks for stateful logic.
- Two-space indentation, semicolons, and double quotes in JSX to match existing files.
- Component files use PascalCase (`ContractList.tsx`); utilities and hooks use camelCase (`useContracts.ts`).
- Tailwind utility classes are encouraged; combine conditional classes with `cn(...)`.
- Favor splitting large views into granular components and colocate each component in its own file to keep implementations focused and readable.
- Run `pnpm lint` before commits; no auto-formatter is configured yet.

## Testing Guidelines
- No automated suite yet; introduce Vitest + React Testing Library when adding coverage.
- Place specs under `src/__tests__/` or alongside components as `Component.test.tsx`.
- Assert visible behavior and critical flows; document manual QA steps in the PR summary.
- Target coverage on shared helpers and high-risk UI before expanding to minor components.

## Commit & Pull Request Guidelines
- Write imperative commit subjects under 72 characters (e.g., `Add pricing widget`) and keep related changes together.
- Reference issues in the commit body or PR (`Ref #123`) when relevant.
- Pull requests must include: concise summary, validation checklist (`pnpm lint`, manual QA), and UI evidence when visuals change.
- Flag follow-up work or tech debt under a “Next Steps” note so reviewers can plan subsequent tasks.
