# 02. Application & AppService

[🇺🇦 Українська версія](../uk/02-application-app-service.md) · [Index](../README.md)

**Files:** `src/core/Application/application.ts`, `src/core/Application/AppService.ts`,
`src/core/Application/app-service-wrapper.ts`, `IAppService` in `src/types/general.ts`

## What

Three cooperating pieces own the `PIXI.Application`:

| Piece | Responsibility |
|---|---|
| `application.ts` | Module-level holder of the **current** `PIXI.Application` (`App`). `initApplication(config)` creates and initialises a new one; `application()` returns the current one. |
| `AppService` (extends abstract `IAppService`) | Object that scenes and services receive via DI. Exposes `app`, `addOnStage(...children)`, `getCanvas()`, `start()`, `stop()`. |
| `app-service-wrapper.ts` | Glue: (re)creates the Pixi app and (re)registers the `'AppService'` binding in the DI container. Exposes `initAppService(service, config)` and `getAppService()`. |

## How

### `initApplication(config)`

```ts
App = new Application();
await App.init(config);      // Pixi v8 async init
App.canvas.id = "canvas";    // used later by ClearScene() to find & remove it
```

### `initAppService(appService, config)`

```mermaid
sequenceDiagram
    participant C as caller (GameLoader / SceneWrapper)
    participant W as AppServiceWrapper (new each call)
    participant I as InjectorProvider
    participant A as application.ts

    C->>W: initAppService(appService, config)
    W->>I: getProvider('AppService')
    alt already bound
        W->>I: removeAppService() → unbind
    end
    W->>A: initApplication(config) → new PIXI.Application
    W->>I: setAppService(() => initService(appService))
    Note over I: factory binding (singleton in Inversify)
    Note over W: initService: if class → new appService(),<br/>if instance → reuse it;<br/>then service.initialize(application())
```

- `appService` may be **a class** (first call from `GameLoader`, default `AppService`) **or an instance**
  (subsequent calls from `SceneWrapper`, which passes the result of `getAppService()`). `initService`
  handles both with `typeof appService === 'function'`.
- The factory is lazy: the service is created / re-initialised the first time someone resolves
  `'AppService'`, and Inversify caches the result (factory bindings are singleton-scoped), so all
  consumers within one scene share one instance.

### `getAppService()`

Resolves `'AppService'` from the container through the last created `AppServiceWrapper`.

### Using it in a scene

```ts
@sceneContainer({ sceneName: 'Menu', config: { background: '#000', width: 800, height: 600 } })
@Injectable()
export class MenuScene implements GameScene {
    constructor(@Inject('AppService') private appService: AppService) {}
    async loadAssets() {}
    async fillScene() { this.appService.addOnStage(new Text({ text: 'Menu' })); }
    async startScene() {}
}
```

## With what

| Direction | Component | Why |
|---|---|---|
| uses | `pixi.js` `Application` | Rendering, ticker, stage, canvas |
| uses | `InjectorProvider` (`boot/injector.ts`) | Bind / unbind / resolve `'AppService'` |
| called by | `GameLoader.initializeDependencies` | Initial app with `appConfiguration` |
| called by | `SceneWrapper.PrepareSceneAsync` | New app per scene with `sceneContent.config` |
| read by | `scene-utilities` (`ClearScene`, `reAttachCanvas`), `SceneWrapper._initializeTicker`, `AnimationBuilder` | Direct access to the current Pixi app via `application()` |
| injected into | user scenes / services | Add children to stage, read `app` |

## Why

- **Indirection over the Pixi app.** Because a new `PIXI.Application` is created per scene, nobody may
  hold a direct reference to "the app" for long. `application()` and `AppService.app` always point to the
  current one.
- **The AppService instance survives scene changes.** On every scene load the *same* service instance is
  re-bound and re-`initialize()`d with the new Pixi app, so state you keep on a custom `AppService`
  subclass (e.g. global audio, settings) is preserved.
- **Replaceable.** `@PxModule({ appService: MyAppService })` lets you extend the base service with
  your own helpers without touching scenes.
- **Abstract `IAppService` as a class** (not an interface) so it exists at runtime and can be used as a
  type token / base class.

## Caveats

- `ClearScene()` destroys only the old app's **ticker** and removes the canvas from the DOM; the old
  renderer / WebGL context is not destroyed (`app.destroy()` is never called).
- `AppService.app` getter casts `_app` without a check — accessing it before `initialize()` returns
  `undefined`.
- `initApplication` is exported from the public API; calling it manually swaps `App` without updating
  `AppService`.
- `getAppService()` throws if called before the first `initAppService()` (the wrapper is `undefined`).
