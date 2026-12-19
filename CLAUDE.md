# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install                        # install deps (use npm ci in CI/scripts)
npm run dev                        # dev server → http://localhost:5173/
npm run build                      # tsc (type-checks first) then vite build → dist/
npm run preview                    # preview production build locally
npm test                           # vitest run (single pass, no watch)
npx vitest                         # run tests in watch mode
npx vitest run src/store.test.ts   # run a single test file
npx tsc --noEmit                   # typecheck without building
```

No `lint` or `format` scripts exist. There is no ESLint or Prettier config.

## Build quirks

- `npm run build` runs `tsc && vite build` — type errors fail the build before Vite runs.
- TypeScript is `strict`, with `noUnusedLocals` and `noUnusedParameters` — unused variables cause build failures.
- `vite.config.ts` sets `base: '/photo-compare/'` for GitHub Pages. Do not change this.
- Path alias `@/*` → `src/*` is configured in both `tsconfig.json` and `vite.config.ts`. Use `@/` imports in source files.
- The vitest config (`vitest.config.ts`) does **not** include the `@/*` alias. Existing tests use relative imports to avoid this. New tests should do the same.

## Testing

- Runner: Vitest with jsdom environment.
- Global APIs (`describe`, `it`, `expect`) are enabled — no imports needed in test files.
- Setup file: `src/test/setup.ts` imports `@testing-library/jest-dom`.
- Test files: `src/store.test.ts`, `src/components/ImageUploader.test.tsx`.
- Zustand store tests reset state in `beforeEach` via `clearImages()`, `clearMarkers()`, and toggling flags back to defaults. Always do this in new store tests, since the store is a module-level singleton shared across tests.
- Save/Load uses `window.showSaveFilePicker` / `window.showOpenFilePicker` (File System Access API). These don't exist in jsdom — mock them in any tests that exercise save/load.

## Architecture

Single-package SPA (React 19 + Vite + TypeScript). No backend, no monorepo.

Key files:
- `src/main.tsx` — app entry, `ReactDOM.createRoot`
- `src/App.tsx` — root component: layout, keyboard shortcuts, pan/zoom resize logic
- `src/store.ts` — Zustand global state (single store, all image state, markers, sync flags)
- `src/types.ts` — shared interfaces (`Marker`, `ImageState`)
- `src/components/ImageCanvas.tsx` — Fabric.js canvas per image (rendering, pan/zoom/rotate interaction, marker placement)
- `src/components/Controls.tsx` — sliders/toggles for rotation, brightness, contrast, sync, save/load project
- `src/components/MarkerPanel.tsx` — side panel listing markers, editing labels/colors, click-to-center
- `src/components/ImageUploader.tsx` — drag-and-drop / file-picker upload (react-dropzone)
- `src/components/VersionBadge.tsx` renders the fixed bottom-right version badge from `VITE_APP_VERSION`.

State model (`src/store.ts`):
- `image1` / `image2` are independent `ImageState` objects (file, dataUrl, markers, zoom, pan, rotation, brightness, contrast, fitScale). There is no shared "image" abstraction — every image-affecting action takes an explicit `imageIndex: 1 | 2` and branches internally.
- Markers are logically shared across both images by ID even though each image stores its own `markers` array: `removeMarker`, `updateMarkerLabel`, and `updateMarkerColor` always update both `image1.markers` and `image2.markers` together, keyed by marker `id`. `addMarker` and `updateMarkerPosition` are per-image only (position differs between the two images by design).
- `syncPanZoom` (despite the name) syncs pan, zoom, **and rotation** together when true; `updatePanZoom` branches on this flag to decide whether to write to one image or both.
- `resetPanZoom` resets zoom, pan, rotation, brightness, and contrast for both images — not just pan/zoom.
- `theme` is initialized by reading the `dark` class off `document.documentElement` at store-creation time, then persisted to `localStorage` and toggled via the `dark` class in `toggleTheme`.

Major deps: React 19, Fabric.js 5, Zustand 5, Tailwind CSS 3, react-dropzone, lucide-react.

## Non-obvious conventions

- `autoprefixer`, `postcss`, and `@types/fabric` are listed in `dependencies` (not `devDependencies`). Do not move them.
- `window.showSaveFilePicker` / `window.showOpenFilePicker` calls in `Controls.tsx` are suppressed with `@ts-ignore` — this is intentional (no TS lib types for the File System Access API).

## Deployment

The workflow in `.github/workflows/deploy.yml` runs on every push to `main` or `master` and on manual `workflow_dispatch` triggers. It checks out full git history with `fetch-depth: 0` so git can read repository tags. The workflow installs dependencies with `npm ci`. The `Resolve version` step reads the latest reachable tag with `git tag --merged HEAD --sort=-v:refname | awk 'NR==1'`. The build step passes that value to `npm run build` as `VITE_APP_VERSION`. Before the first tag exists, `VITE_APP_VERSION` stays empty and the badge displays `dev`. The deploy job then publishes `dist/` to GitHub Pages. CI does not run `npm test`. The `github-pages` environment accepts deployments from `main` only, so the workflow omits a `tags` trigger.

## Environment

The application requires Node.js 20 or newer and has no backend or API keys. Both Vite build variables are optional and documented in `.env.example`.

- `VITE_GTM_ID` sets the Google Tag Manager container ID for production builds.
- `VITE_APP_VERSION` sets the string displayed in the bottom-right version badge. When unset or blank, the badge displays `dev`.

## Release and versioning

Releases use Semantic Versioning tags in `vMAJOR.MINOR.PATCH` format that match the `version` field in `package.json`. Every push to `main` deploys with the latest reachable git tag as `VITE_APP_VERSION`. When no tag exists yet, `VITE_APP_VERSION` is empty and the bottom-right badge displays `dev`. In local development, `VITE_APP_VERSION` is unset and the badge also displays `dev`.

Follow these steps to publish a release from `main`.

1. Check out `main`, pull the latest commits, and confirm `git status` is clean.
2. Run `npm test` and `npm run build` to confirm both pass.
3. Run `npm version patch` to update `package.json` and `package-lock.json`, commit the change, and create the `vX.Y.Z` tag. Use `npm version minor` or `npm version major` for minor or major releases.
4. Push the commit and tag with `git push origin main --follow-tags`.
5. Confirm the `Deploy static content to Pages` workflow succeeds, then check the bottom-right badge on the live site.

If you tag an existing `main` commit directly, run `git tag -a vX.Y.Z -m "Release vX.Y.Z" && git push origin vX.Y.Z`. Because the `github-pages` environment accepts deployments from `main` only, trigger a deployment afterward with `gh workflow run deploy.yml`.
