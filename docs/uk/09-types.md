# 09. Довідник типів

[🇬🇧 English version](../en/09-types.md) · [Зміст](../README.md)

**Папка:** `src/types`

## Що і з чим

| Тип | Файл | Форма | Де використовується |
|---|---|---|---|
| `Token` | `general.ts` | `string` | `ContainerManager`, `InjectorProvider` |
| `Type<T>` | `general.ts` | конструктор `new (...args) => T` + необов'язкові статичні `gameModuleContent`, `sceneContent` | скрізь, де передається клас |
| `SceneMapper<T>` | `general.ts` | `{ sceneName: string; scene: Type<T> }` | `GameModuleContent.sceneMapper`, `SceneMapperModule` |
| `IAppService` | `general.ts` | абстрактний клас: `app`, `initialize(app)`, `addOnStage(...children)` | `AppService`, `app-service-wrapper`, `GameModuleContent.appService` |
| `GameModuleContent` | `decorators.ts` | `startScene`, `appConfiguration`, `sceneMapper`, `providers?`, `appService?` | `@PxModule`, `GameLoader` |
| `SceneContent` | `decorators.ts` | `sceneName`, `config`, `isTickerOn?`, `stateFunction?`, `gameLoopFunction?`, `runInnerGameLoop?` | `@sceneContainer`, `SceneWrapper`, scene-utilities |
| `GameScene` | `scene.types.ts` | `loadAssets()`, `fillScene()`, `startScene()` (усі `Promise<void>`) | кожна сцена, `SceneWrapper` |
| `SceneLoopHandler` | `scene.types.ts` | `state(delta)`, `setupTicker?()`, `gameLoop?(delta)` | `initTicker`, `setStateFunction`, `SceneWrapper` |
| `SceneEventHandler` | `scene.types.ts` | `upHandler`, `downHandler`, `leftHandler`, `rightHandler`, `mouseHandler?` | `SceneEventBinding` |
| `EventCallBack` | `scene.types.ts` | `(args?: Event) => void` | обробники вводу |
| `Provider` / `TypeProvider` | `di.ts` | будь-який клас (`Type<object>`) | `GameModuleContent.providers`, `InjectorProvider` |
| `SceneManifest`, `SceneManifestEntry`, `pointDetails` | `manifest.types.ts` | див. [08](08-assets-animations.md) | `manifests.ts`, `sprite-helpers.ts` |
| `ISpriteSheetDoc`, `IFrameParams` | `spitesheet.types.ts` | форма JSON спрайтшита Pixi | `getSprite` |
| `EmitListener<T>` | `boot/state-mediator.ts` | `Record<T, (arg) => void>` | медіатор навігації |

## Зв'язки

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

## Чому

- `Type<T>` зі статичними полями метаданих дозволяє декораторам і рантайму працювати з одним типом класу
  без приведень до `any` у кожному місці виклику.
- `IAppService` — **абстрактний клас**, а не інтерфейс, щоб він існував у рантаймі (можна наслідувати й
  перевіряти через `instanceof`).
- `NonNullable<...>` на обов'язкових полях `GameModuleContent` документує намір, хоча фактично їх
  гарантує валідація в рантаймі ([01](01-boot-game-loader.md)).

## Нюанси

- Одруківка в назві файлу: `spitesheet.types.ts` (spritesheet).
- `types/general.ts` імпортує `ContainerChild` з внутрішнього шляху
  `pixi.js/lib/scene/container/Container`, який може зламатися між мінорними версіями Pixi.
