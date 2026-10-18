# 09. Types reference

[🇺🇦 Українська версія](../uk/09-types.md) · [Index](../README.md)

**Folder:** `src/types`

## What & with what

| Type | File | Shape | Used by |
|---|---|---|---|
| `Token` | `general.ts` | `string` | `ContainerManager`, `InjectorProvider` |
| `Type<T>` | `general.ts` | constructor `new (...args) => T` + optional static `gameModuleContent`, `sceneContent` | everywhere a class is passed around |
| `SceneMapper<T>` | `general.ts` | `{ sceneName: string; scene: Type<T> }` | `GameModuleContent.sceneMapper`, `SceneMapperModule` |
| `IAppService` | `general.ts` | abstract class: `app`, `initialize(app)`, `addOnStage(...children)` | `AppService`, `app-service-wrapper`, `GameModuleContent.appService` |
| `GameModuleContent` | `decorators.ts` | `startScene`, `appConfiguration`, `sceneMapper`, `providers?`, `appService?` | `@PxModule`, `GameLoader` |
| `SceneContent` | `decorators.ts` | `sceneName`, `config`, `isTickerOn?`, `stateFunction?`, `gameLoopFunction?`, `runInnerGameLoop?` | `@sceneContainer`, `SceneWrapper`, scene-utilities |
| `GameScene` | `scene.types.ts` | `loadAssets()`, `fillScene()`, `startScene()` (all `Promise<void>`) | every scene, `SceneWrapper` |
| `SceneLoopHandler` | `scene.types.ts` | `state(delta)`, `setupTicker?()`, `gameLoop?(delta)` | `initTicker`, `setStateFunction`, `SceneWrapper` |
| `SceneEventHandler` | `scene.types.ts` | `upHandler`, `downHandler`, `leftHandler`, `rightHandler`, `mouseHandler?` | `SceneEventBinding` |
| `EventCallBack` | `scene.types.ts` | `(args?: Event) => void` | input handlers |
| `Provider` / `TypeProvider` | `di.ts` | any class (`Type<object>`) | `GameModuleContent.providers`, `InjectorProvider` |
| `SceneManifest`, `SceneManifestEntry`, `pointDetails` | `manifest.types.ts` | see [08](08-assets-animations.md) | `manifests.ts`, `sprite-helpers.ts` |
| `ISpriteSheetDoc`, `IFrameParams` | `spitesheet.types.ts` | Pixi spritesheet JSON shape | `getSprite` |
| `EmitListener<T>` | `boot/state-mediator.ts` | `Record<T, (arg) => void>` | navigation mediator |

## Relationships

```mermaid
classDiagram
    class GameModuleContent {
        startScene: string
        appConfiguration: Partial~ApplicationOptions~
        sceneMapper: SceneMapper~GameScene~[]
        providers?: Provider[]
        appService?: Type~IAppService~
    }
    class SceneMapper~T~ {
        sceneName: string
        scene: Type~T~
    }
    class SceneContent {
        sceneName: string
        config: Partial~ApplicationOptions~
        isTickerOn?: boolean
        stateFunction?: string
        gameLoopFunction?: string
    }
    class GameScene {
        <<interface>>
        loadAssets()
        fillScene()
        startScene()
    }
    class SceneLoopHandler {
        <<interface>>
        state(delta)
        setupTicker?()
        gameLoop?(delta)
    }
    class IAppService {
        <<abstract>>
        app
        initialize(app)
        addOnStage(...children)
    }
    GameModuleContent --> SceneMapper
    GameModuleContent --> IAppService
    SceneMapper --> GameScene
    GameScene .. SceneContent : "static sceneContent"
    GameScene .. SceneLoopHandler : optional
```

## Why

- `Type<T>` carrying the static metadata fields lets decorators and runtime share one class type, without
  `any` casts at every call site.
- `IAppService` is an **abstract class** rather than an interface so it exists at runtime (usable as a base
  class and in `instanceof` checks).
- `NonNullable<...>` on required `GameModuleContent` fields documents intent, although runtime validation
  is what actually enforces it ([01](01-boot-game-loader.md)).

## Caveats

- File name typo: `spitesheet.types.ts` (spritesheet).
- `types/general.ts` imports `ContainerChild` from the internal path
  `pixi.js/lib/scene/container/Container`, which may break across Pixi minor versions.
