# 00. Architecture overview

[🇺🇦 Українська версія](../uk/00-overview.md) · [Index](../README.md)

## What

`@weerly_3/pixi-framework` is a thin, Angular-inspired layer on top of **PixiJS v8**. It replaces the
"one big `main.ts`" style of Pixi games with:

- a **module** (`@PxModule`) that declares the start scene, Pixi options, the list of scenes and services;
- **scenes** (`@sceneContainer`) — classes with a fixed lifecycle (`loadAssets → fillScene → startScene`);
- **name-based navigation** between scenes (`NavigateToScene('Menu')`);
- a **DI container** (InversifyJS) that creates scenes and services;
- an **AppService** — a wrapper around the current `PIXI.Application`.

## Source layout

| Folder | Role | Files |
|---|---|---|
| `src/boot` | Startup and runtime orchestration | `gameLoader.ts`, `scene-mapper.ts`, `scene-loader.ts`, `state-mediator.ts`, `injector.ts`, `default-boot-config.ts`, `index.ts` |
| `src/core/Application` | Owner of the `PIXI.Application` and `AppService` | `application.ts`, `AppService.ts`, `app-service-wrapper.ts` |
| `src/helpers` | Decorators, DI container, scene utilities, assets, animations | `decorators.ts`, `metadata-provider.ts`, `reflections.ts`, `scene-utilities.ts`, `event-wrappers.ts`, `type-definition.ts`, `manifests.ts`, `sprite-helpers.ts`, `animations.ts` |
| `src/types` | Public contracts (interfaces/types) | `decorators.ts`, `general.ts`, `scene.types.ts`, `di.ts`, `manifest.types.ts`, `spitesheet.types.ts` |
| `src/cli` | `pxf` CLI (dev server / build via Vite) — work in progress | `index.ts`, `commands/*`, `utility/compile-import.ts` |

## Layer diagram

```mermaid
flowchart TB
    subgraph User code
        M["@PxModule GameModule"]
        S["@sceneContainer Scenes"]
        P["Providers (services)"]
    end

    subgraph boot
        GL[GameLoader]
        SMM[SceneMapperModule]
        NAV[NavigateToScene / ReloadScene]
        MED[GetGameNavigatorMediator]
        SL[SceneLoader / SceneWrapper]
        INJ[InjectorProvider]
    end

    subgraph core
        ASW[app-service-wrapper]
        APP[application.ts<br/>PIXI.Application singleton]
        AS[AppService]
    end

    subgraph helpers
        DEC[decorators + MetadataProvider]
        CM[ContainerManager<br/>Inversify Container]
        SU[scene-utilities<br/>ticker / canvas / keys]
    end

    M -- decorated by --> DEC
    S -- decorated by --> DEC
    M --> GL
    GL --> ASW
    GL --> INJ
    GL --> SMM
    GL --> NAV
    NAV --> MED
    MED -- "sceneNavigation" --> SMM
    SMM --> SU
    SMM --> SL
    SL --> ASW
    SL --> INJ
    SL --> SU
    INJ --> CM
    ASW --> APP
    ASW --> INJ
    AS -. wraps .-> APP
    P --> INJ
```

## End-to-end boot sequence

```mermaid
sequenceDiagram
    participant U as main.ts
    participant GL as GameLoader
    participant ASW as initAppService
    participant INJ as InjectorProvider
    participant SMM as SceneMapperModule
    participant MED as NavigatorMediator
    participant SL as SceneLoader
    participant SC as Scene instance

    U->>GL: GameLoader(GameModule)
    GL->>GL: read GameModule.gameModuleContent, validate
    GL->>ASW: initAppService(appService, appConfiguration)
    ASW->>ASW: new PIXI.Application().init(config)
    ASW->>INJ: setAppService(factory)
    GL->>INJ: setProviders(providers)
    GL->>SMM: new SceneMapperModule(sceneMapper)
    SMM->>MED: register({ sceneNavigation })
    GL->>MED: NavigateToScene(startScene) → update(name)
    MED->>SMM: sceneNavigation(name)
    SMM->>SMM: ClearScene() (destroy ticker, remove <canvas>)
    SMM->>SL: SceneLoader(SceneClass)
    SL->>ASW: initAppService(current AppService, scene.config)
    SL->>SL: reAttachCanvas()
    SL->>INJ: getProvider(SceneClass.name) (register if absent)
    INJ-->>SL: new scene instance (deps injected)
    SL->>SC: bindSceneEvents
    SL->>SC: loadAssets() → fillScene() → startScene()
    SL->>SC: setupTicker() OR initTicker + setStateFunction
```

## Key design ideas (why)

1. **Declarative configuration via decorators.** Everything a game needs is described as data on the class
   (`gameModuleContent`, `sceneContent`). The runtime only reads that data, so user classes stay free of
   framework boilerplate.
2. **Scenes are isolated.** Each navigation tears down the previous canvas/ticker and builds a fresh
   `PIXI.Application` with the scene's own `config`. This trades some performance for simplicity: a scene
   can never leak display objects into another scene's stage.
3. **Loose coupling through a mediator.** `NavigateToScene` does not know about `SceneMapperModule`; it only
   emits a `sceneNavigation` event on a `@pixi/runner` `Runner`. Any code (a scene, a service, a button
   handler) can navigate without importing the mapper.
4. **DI instead of globals.** Scenes and services are created by Inversify, so dependencies (including the
   `AppService`) are injected instead of imported as singletons — easier to replace and test.

## Global singletons (module-level state)

| State | File | Lifetime |
|---|---|---|
| `App` (`PIXI.Application`) | `core/Application/application.ts` | Replaced on every `initApplication()` call (module start + each scene) |
| `appServiceWrapper` | `core/Application/app-service-wrapper.ts` | Replaced on every `initAppService()` |
| `ContainerManager._container` | `helpers/reflections.ts` | Whole page lifetime |
| `GetGameNavigatorMediator` | `boot/state-mediator.ts` | Whole page lifetime |
| `currentScene` | `boot/scene-mapper.ts` | Updated on every `NavigateToScene()` |

See [11. Known issues](11-known-issues.md) for the consequences of these singletons.
