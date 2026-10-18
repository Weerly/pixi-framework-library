# 07. Decorators & metadata

[🇺🇦 Українська версія](../uk/07-decorators-metadata.md) · [Index](../README.md)

**Files:** `src/helpers/decorators.ts`, `src/helpers/metadata-provider.ts`, `src/types/decorators.ts`

## What

| Decorator | Target | Stores | Read by |
|---|---|---|---|
| `@PxModule(args: GameModuleContent)` | root module class | static `gameModuleContent` | `GameLoader` |
| `@sceneContainer(args: SceneContent)` | scene class | static `sceneContent` | `SceneWrapper`, `initTicker`, `setStateFunction` |

`MetadataProvider` is the only place that writes these properties:

| Method | Effect |
|---|---|
| `setGameModuleContent(Class, value)` | `Object.defineProperty(Class, 'gameModuleContent', { value, writable: true })` |
| `setSceneContent(Class, value)` | `Object.defineProperty(Class, 'sceneContent', { value, writable: true })` |
| `setBlockedKeyValueContent(target, value, key)` | Define a **read-only** property (used by manifests to expose sprites on the scene) |

### `GameModuleContent`

| Field | Required | Meaning |
|---|---|---|
| `startScene` | ✔ | `sceneName` of the first scene |
| `appConfiguration` | ✔ | `Partial<ApplicationOptions>` for the initial Pixi app |
| `sceneMapper` | ✔ | `{ sceneName, scene }[]` |
| `providers` | – | classes to bind in DI |
| `appService` | – | custom `IAppService` subclass |

### `SceneContent`

| Field | Default | Meaning |
|---|---|---|
| `sceneName` | – | logical name (informational; routing uses `sceneMapper`) |
| `config` | – | `Partial<ApplicationOptions>` for this scene's Pixi app |
| `isTickerOn` | `false` | enable framework-managed game loop |
| `stateFunction` | `'play'` | method assigned to `scene.state` |
| `gameLoopFunction` | – | method used as the game loop instead of `gameLoop` |
| `runInnerGameLoop` | – | reserved, unused |

## How

```mermaid
flowchart LR
    D1["@PxModule(args)"] -->|"validate providers ≠ null"| MP[MetadataProvider]
    D2["@sceneContainer(args)"] -->|"fill defaults isTickerOn/stateFunction"| MP
    MP -->|defineProperty| C1["GameModule.gameModuleContent"]
    MP -->|defineProperty| C2["Scene.sceneContent"]
    C1 --> GL[GameLoader]
    C2 --> SL[SceneLoader]
```

Decorators run once, at class-definition time (module import), using the legacy
`experimentalDecorators` semantics.

## With what

- `types/general.ts` `Type<T>` declares the optional static `gameModuleContent` and `sceneContent`, so
  the runtime can read them in a type-safe way.
- `PxModule` throws `PxModule configuration error: "providers" array contains undefined or null value(s).`
  — typically caused by circular imports where a class is still `undefined` when the module file runs.
- `manifests.ts` uses `setBlockedKeyValueContent` to attach sprites to scene instances.

## Why

- **Configuration as metadata** (Angular-style) keeps the user classes clean: no base class, no
  registration calls, the module file reads like a table of contents of the game.
- **One writer (`MetadataProvider`)** — if storage changes (e.g. to `Reflect.metadata` or a `WeakMap`),
  only one file changes.
- **Defaults in the decorator** mean the runtime never has to handle `undefined` for
  `isTickerOn` / `stateFunction`.

## Caveats

- `defineProperty` is called without `configurable: true`. For `setBlockedKeyValueContent` (also
  `writable: false`) this means a second call with the same key on the same object throws
  `TypeError: Cannot redefine property`.
- `sceneContainer` mutates the `args` object you pass in (sets defaults on it).
- Both stored properties are static and non-enumerable; subclasses inherit them through the prototype
  chain, so a subclass without its own decorator silently reuses the parent's config.
