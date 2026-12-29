# 10. CLI, build & tests

[🇺🇦 Українська версія](../uk/10-cli-build-tests.md) · [Index](../README.md)

**Files:** `src/cli/**`, `tsup.config.ts`, `tsup.core.config.ts`, `tsup.cli.config.ts`, `tsconfig.json`,
`vitest.config.ts`, `jest.config.ts`, `test/**`, `src/boot/gameLoader.spec.ts`, `public/`, `scripts/`

## CLI (`pxf`) — work in progress

### What

A Node CLI (`commander`) intended to run a game project in dev mode and build it, similar to `ng serve` /
`ng build`. Binary name in `src/cli/package.json`: `pxf` → `cli/index.cjs`.

| Command | Action |
|---|---|
| `dev` | `vite.createServer({ root: cwd, server: { port: 3700, strictPort, open } })` then `listen(3700)` |
| `build` | `vite.build({ root: cwd, mode: 'production' })` and print output file names |

### How

```mermaid
sequenceDiagram
    participant U as pxf dev / build
    participant B as bootstrap()
    participant E as esbuild
    participant C as commander
    participant V as Vite

    U->>B: start
    B->>B: read ./pixi-framework.json → entryModule
    B->>E: compileAndImport(entryModule): bundle in memory (esm, node18)
    E-->>B: JS text → data: URI → import()
    B->>C: CommandRunner(GameModule)
    C->>V: devCommand / buildCommand
```

Expected project config:

```json
// pixi-framework.json
{ "entryModule": "src/game.module.ts" }
```

### Why

- Hide Vite/esbuild setup behind two commands.
- Importing the `GameModule` in Node is meant to enable **validation before start** (`validate.ts`:
  missing `@PxModule`, `null` providers) — currently commented out.

### Caveats

- The entry module is **executed in Node**: any top-level browser code (`document`, `window`, canvas)
  will crash `bootstrap()`.
- `GameModule` is passed to the commands but unused; `validateGameModule` only logs.
- `configFile` points to `../vite/vite.config.js` relative to the built CLI, while the source config is
  `src/cli/vite.config.ts` (empty) — path must match the build output.
- `program.name('pxc')` vs bin `pxf` — inconsistent naming.
- `compileAndImport` logs metafile and the first 500 chars of the bundle (debug output).
- `esbuild` is imported but marked `external` and not declared as a dependency.

## Build (tsup)

| Script | Config | Entries | Output |
|---|---|---|---|
| `npm run build` | `tsup.config.ts` | CLI (`cjs`) + `src/boot`, `src/helpers`, `src/types`, `src/vite` (`cjs`+`esm`, `.d.ts`) | `dev_dist/`, `dev_dist/cli` |
| `npm run build:core` | `tsup.core.config.ts` | `src/boot`, `src/helpers`, `src/types`, `src/core` | `dist/` |
| `npm run build:cli` | `tsup.cli.config.ts` | `src/cli` (`cjs`) | `cli_dist/` |
| `npm run npm:link` | — | build to `dev_dist`, install, `npm link` | local testing in a game project |

`public/package.json` + `README.md` + `logo.png` are copied into the output (`publicDir: true`) and
become the published package manifest.

`tsconfig.json` essentials: `experimentalDecorators`, `emitDecoratorMetadata` (required for decorators
and Inversify), `allowImportingTsExtensions` (imports use `.ts`), `noEmit` (tsup does the emit),
`strict`.

**Caveats:** `tsup.config.ts` lists `src/vite`, which does not exist, and omits `src/core` (it is still
bundled through imports from `boot`). The root `package.json` uses Jest for `npm test` while
`public/package.json` uses Vitest.

## Tests

| Runner | Config | Notes |
|---|---|---|
| Vitest | `vitest.config.ts` (`environment: node`, `globals`, alias `jest → vitest`) | Some specs import from `vitest`, others rely on globals |
| Jest | `jest.config.ts` (`ts-jest`, v8 coverage) | `npm test` |

Current specs live in `test/unit/`:

| Spec | Block |
|---|---|
| `application.spec.ts` | `application()`, `initApplication()` |
| `animations.spec.ts` | `FadeInBlackAnimationBuilder` |
| `container-manager.spec.ts` | `ContainerManager` (real Inversify container) |
| `game-loader.spec.ts` | `GameLoader`: module validation, initialization order |
| `game-mediator.spec.ts` | `GameMediator`, `GetGameNavigatorMediator` |
| `metadata-provider.spec.ts` | `MetadataProvider` |
| `scene-loader.spec.ts` | `SceneLoader`: scene lifecycle, ticker |
| `scene-mapper.spec.ts` | `SceneMapperModule`, `NavigateToScene`, `ReloadScene` |

`decorators.spec.ts`, `metadata-provider.spec.ts` and `test-InjectorProvider.spec.ts` remain in `test/`
(they pass). Old specs that tested a non-existent API or had broken paths (`test-*.spec.ts` for the
animations, `ContainerManager`, `GameMediator`, `ModuleWrapper`, `SceneMapperModule`, `SceneWrapper`, plus
`application.spec.ts`, `gameLoader_old.spec.ts` and `src/boot/gameLoader.spec.ts`) stay in the repository but
are listed in `test.exclude` in `vitest.config.ts`, each with the file that replaces it.

Known bugs from [11](11-known-issues.md) are marked `it.fails('#N: …')`: the test describes the intended
behaviour and is currently an expected failure. Once the bug is fixed the test turns red — switch it to `it`.

Modules with module-level state (`scene-mapper.ts`, `state-mediator.ts`, `application.ts`) are re-imported
per test via `vi.resetModules()` + `await import(...)` so state does not leak between tests.
`tsc --noEmit -p .` only checks `src/`, so it does not type-check the specs in `test/`.

**Why** mostly unit tests with `vi.mock`: every block talks to Pixi/DOM/Inversify through a small facade
(`application()`, `InjectorProvider`, `ContainerManager`), so those facades are the natural mocking seams.

**Caveats:** the excluded `src/boot/gameLoader.spec.ts` mocks `'../src/boot/injector.ts'` and
`'../src/boot/scene-mapper'` — paths relative to `test/`, not to `src/boot/`, so the mocks do not apply;
it also references an undefined `initializeGameModule` (one of the `tsc` errors). Specs that import
`vitest` will fail under `npm test` (Jest).
