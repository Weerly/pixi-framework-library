# 05. Scene loader & scene lifecycle

[🇺🇦 Українська версія](../uk/05-scene-loader.md) · [Index](../README.md)

**Files:** `src/boot/scene-loader.ts`, contracts in `src/types/scene.types.ts` and `SceneContent` in
`src/types/decorators.ts`

## What

`SceneLoader(SceneClass)` turns a decorated scene class into a running scene. The work is done by the
private `SceneWrapper<M>` class, which reads `SceneClass.sceneContent` (set by
[`@sceneContainer`](07-decorators-metadata.md)).

A scene must implement `GameScene`:

```ts
interface GameScene {
    loadAssets(): Promise<void>;   // Assets.load(...)
    fillScene(): Promise<void>;    // create display objects, addOnStage(...)
    startScene(): Promise<void>;   // start music, timers, first animation
}
```

Optionally it may implement `SceneLoopHandler` (`state`, `gameLoop?`, `setupTicker?`) and
`SceneEventHandler` (`upHandler`, `downHandler`, `leftHandler`, `rightHandler`) — see
[06](06-ticker-and-input.md).

## How

```mermaid
flowchart TD
    A["SceneLoader(SceneClass)"] --> B["new SceneWrapper(SceneClass)"]
    B --> C["PrepareSceneAsync()"]
    C --> C1["prepareAppService(): getAppService() ‖ AppService"]
    C1 --> C2["await initAppService(service, sceneContent.config)<br/>→ NEW PIXI.Application"]
    C2 --> D["initializeInstance()"]
    D --> D1["reAttachCanvas(): document.body.appendChild(app.canvas)"]
    D1 --> D2["getSceneInstance(): InjectorProvider.getProvider(Scene.name)<br/>if undefined → setProviders([Scene]) → resolve"]
    D2 --> D3["bindSceneEvents(instance)  (keyboard)"]
    D3 --> L1["await loadAssets()"] --> L2["await fillScene()"] --> L3["await startScene()"]
    L3 --> E["initializeSceneState(instance)"]
    E --> E1{"'setupTicker' in instance?"}
    E1 -- yes --> E2["instance.setupTicker()  — scene manages ticker itself"]
    E1 -- no --> E3{"sceneContent.isTickerOn?"}
    E3 -- no --> E4[done — static scene]
    E3 -- yes --> E5["initTicker(app, content, instance)<br/>setStateFunction(content, instance)"]
```

Notes:

- Every scene gets a **fresh `PIXI.Application`** built from its own `config` (background, size,
  `resizeTo`, antialias…). The previous one was cleared by `ClearScene()` in the mapper.
- The scene instance is created by **DI**, so constructor parameters marked with `@Inject(...)` are
  provided automatically ([03](03-dependency-injection.md)).
- The three lifecycle methods are awaited **sequentially**, so `fillScene` can rely on textures loaded in
  `loadAssets`.
- Ticker setup happens **after** `startScene`, so the game loop never runs on a half-built scene.

### Minimal scene

```ts
@sceneContainer({ sceneName: 'Level', config: { width: 1024, height: 768 }, isTickerOn: true })
@Injectable()
export class LevelScene implements GameScene, SceneLoopHandler {
    state!: (t: Ticker) => void;              // assigned by the framework (setStateFunction)
    constructor(@Inject('AppService') private appService: AppService) {}

    async loadAssets() { await Assets.load('hero.png'); }
    async fillScene()  { this.appService.addOnStage(Sprite.from('hero.png')); }
    async startScene() {}

    gameLoop(t: Ticker) { this.state(t); }    // called every frame
    play(t: Ticker)     { /* default state */ }
    pause()             { /* another state; switch with this.state = this.pause */ }
}
```

## With what

| Direction | Component | Why |
|---|---|---|
| called by | `SceneMapperModule.navigateToScene` | On every navigation |
| uses | `getAppService` / `initAppService` | New Pixi app with scene config, keep the same service instance |
| uses | `InjectorProvider` | Create the scene with injected deps |
| uses | `reAttachCanvas`, `bindSceneEvents`, `initTicker`, `setStateFunction` (`helpers/scene-utilities.ts`) | DOM, keyboard, ticker plumbing |
| uses | `isSceneSetup` (`helpers/type-definition.ts`) | Detect custom ticker setup |
| uses | `application()` | Ticker of the current app |
| reads | `SceneClass.sceneContent` | Scene config |

## Why

- **Template-method lifecycle** (`load → fill → start`) gives every scene the same shape, makes async
  asset loading explicit and eliminates the "sprite used before texture loaded" class of bugs.
- **Fresh app per scene** guarantees isolation (no leftover children, filters, ticker callbacks) and
  allows per-scene renderer options.
- **Three levels of loop control**:
  1. nothing (`isTickerOn: false`) — static menus;
  2. framework-managed (`isTickerOn: true` + `gameLoop` + `state` method);
  3. full manual control (`setupTicker()` method), for scenes that need custom ticker priorities.

## Caveats

- `sceneContent.config` **replaces** the module's `appConfiguration` — options are not merged.
- `SceneWrapper` has an unused `PrepareSceneAsync` return value and a commented-out per-scene
  `appService` option — per-scene custom services are not supported yet.
- If `isTickerOn: true` and neither `gameLoop` nor a `gameLoopFunction` method exists →
  `Error('gameLoop function is missing')`; if the `stateFunction` method (default `play`) is missing →
  `Error('state function is missing')`. Both happen after `startScene()` has already run.
