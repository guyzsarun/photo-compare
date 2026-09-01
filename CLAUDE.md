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

CI (`.github/workflows/deploy.yml`) runs on push to `main`/`master`: `npm ci` → `npm run build` → deploy `dist/` to GitHub Pages. Tests are **not** run in CI.

## Environment

No environment variables, no backend, no API keys. Node.js 20+ required.
