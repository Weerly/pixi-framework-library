# 01. Boot / GameLoader

[🇺🇦 Українська версія](../uk/01-boot-game-loader.md) · [Index](../README.md)

**Files:** `src/boot/gameLoader.ts`, `src/boot/default-boot-config.ts`, `src/boot/index.ts`, `src/index.ts`

## What

`GameLoader(module)` is the single entry point of a game. It takes a class decorated with
[`@PxModule`](07-decorators-metadata.md), validates its configuration and wires up every runtime subsystem
before navigating to the start scene.

`DefaultBootConfig` is a ready-made `Partial<ApplicationOptions>` (`autoStart: true`, `1024×1024`) that can
be passed as `appConfiguration`.

```ts
@PxModule({
    startScene: 'Menu',
    appConfiguration: DefaultBootConfig,
    sceneMapper: [
        { sceneName: 'Menu', scene: MenuScene },
        { sceneName: 'Level', scene: LevelScene },
    ],
    providers: [ScoreService],
    // appService: MyAppService, // optional, defaults to AppService
})
export class GameModule {}

await GameLoader(GameModule);
```

## How

1. **`ModuleWrapper`** reads the static `gameModuleContent` property that `@PxModule` put on the class
   (via `MetadataProvider`). It is a tiny adapter, so the rest of the loader never touches the class itself.
2. If `module.gameModuleContent` is missing → `Error("The provided module is missing 'gameModuleContent'.")`
   (i.e. the class was not decorated).
3. **`initializeGameModule(props)`**
   - destructures the config, applying defaults: `appService = AppService`, `providers = []`;
   - **`validateModuleProperties`** checks `sceneMapper`, `appConfiguration`, `startScene` with a falsy
     check and throws `"<Name> is undefined in the module."`;
   - **`initializeDependencies`** (order matters):
     1. `await initAppService(appService, appConfiguration)` — creates the first `PIXI.Application` and
        registers the `'AppService'` factory in DI ([02](02-application-app-service.md));
     2. `InjectorProvider.setProviders(providers)` — binds user services in the container
        ([03](03-dependency-injection.md));
     3. `new SceneMapperModule(sceneMapper)` — subscribes the mapper to navigation events
        ([04](04-navigation.md));
   - `NavigateToScene(startScene)` — fires the first navigation.

```mermaid
flowchart LR
    A[GameLoader] --> B{gameModuleContent?}
    B -- no --> E1[throw]
    B -- yes --> C[validate sceneMapper / appConfiguration / startScene]
    C -- falsy --> E2[throw]
    C --> D[initAppService]
    D --> F[InjectorProvider.setProviders]
    F --> G[new SceneMapperModule]
    G --> H[NavigateToScene startScene]
```

## With what

| Direction | Component | Why |
|---|---|---|
| reads | `Type.gameModuleContent` (set by `@PxModule`) | Module configuration |
| calls | `initAppService` (`core/Application/app-service-wrapper.ts`) | Create Pixi app + register `AppService` |
| calls | `InjectorProvider.setProviders` (`boot/injector.ts`) | Register user services |
| creates | `SceneMapperModule` (`boot/scene-mapper.ts`) | Subscribe to navigation |
| calls | `NavigateToScene` (`boot/scene-mapper.ts`) | Start the first scene |
| exports | `boot/index.ts` → `src/index.ts` | Public API: `application`, `initApplication`, `DefaultBootConfig`, `GameLoader`, `SceneLoader`, `SceneMapperModule`, `NavigateToScene`, `ReloadScene` |

## Why

- **One entry point** keeps `main.ts` to a single line and guarantees subsystems are initialised in a valid
  order: the app service must exist before scenes request it; providers must be bound before the first
  scene is resolved; the mapper must be subscribed before the first `NavigateToScene` emit.
- **Validation up front** turns misconfiguration into an immediate, readable error instead of a vague
  failure deep inside Pixi.
- **Default `AppService`** means simple games never need to know DI exists, while advanced games can swap
  in their own implementation via `appService`.

## Caveats

- `NavigateToScene` is fire-and-forget: `GameLoader` resolves **before** the start scene finishes loading;
  errors thrown inside the scene lifecycle are not propagated to the `GameLoader` promise.
- The Pixi application created with `appConfiguration` is immediately replaced by one created with the
  start scene's `config` (see [05](05-scene-loader.md)). In practice `appConfiguration` only matters
  until the first scene loads.
- Validation is falsy-based: `startScene: ''` fails, but `sceneMapper: []` passes (and then fails later
  with `Cannot find scene ...`).
- `src/boot/index.ts` does not re-export the decorators (`PxModule`, `sceneContainer`) or `Injectable` —
  they are in `src/helpers/*`.
