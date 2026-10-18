# 03. Dependency Injection

[🇺🇦 Українська версія](../uk/03-dependency-injection.md) · [Index](../README.md)

**Files:** `src/helpers/reflections.ts`, `src/boot/injector.ts`, `src/types/di.ts`, `Token` in
`src/types/general.ts`

## What

A two-level facade over **InversifyJS 7**:

| Level | API | Purpose |
|---|---|---|
| `ContainerManager` (helpers) | `register(id, Class)`, `factory(id, fn)`, `resolve(id)`, `unregister(id)`, `container` | Owns the single Inversify `Container` and hides its fluent API. |
| `InjectorProvider` (boot) | `setProviders(providers)`, `getProvider(token)`, `setAppService(factory)`, `removeAppService()` | Framework-level vocabulary: "providers" and the special `'AppService'` token. |
| Re-exports | `Injectable`, `Inject`, `Unmanaged` | Aliases of Inversify's `injectable`, `inject`, `unmanaged` decorators for user code. |

Types: `Token = string`; `Provider = TypeProvider` (any class constructor).

## How

- **Token = class name.** `setProviders` binds each class under `p.name`:
  `ContainerManager.register(p.name, p)` → `container.bind(p.name).to(p)`.
- **Resolution is optional.** `resolve` calls `container.get(id, { optional: true })`, so an unknown
  token returns `undefined` instead of throwing. `SceneWrapper` relies on this to "register on demand".
- **Scopes.** Class bindings use Inversify's default scope — **Transient** (a new instance per `get`).
  The `'AppService'` binding is a **factory** binding, which Inversify treats as **singleton** until it is
  unbound.
- **Constructor injection.** Inversify reads constructor metadata (`emitDecoratorMetadata` +
  `experimentalDecorators` are enabled in `tsconfig.json`). Use string tokens:

```ts
@Injectable()
export class ScoreService { value = 0; }

@Injectable()
export class LevelScene implements GameScene {
    constructor(
        @Inject('AppService') private appService: AppService,
        @Inject('ScoreService') private score: ScoreService,
    ) {}
    // ...
}
```

```mermaid
flowchart LR
    subgraph InjectorProvider
        SP[setProviders] --> R
        GP[getProvider] --> RS
        SA[setAppService] --> F
        RA[removeAppService] --> U
    end
    subgraph ContainerManager
        R[register → bind.to]
        RS[resolve → get optional]
        F[factory → bind.toFactory]
        U[unregister → unbind]
    end
    R & RS & F & U --> C[(Inversify Container)]
```

## With what

| Caller | Call | Reason |
|---|---|---|
| `GameLoader` | `setProviders(module.providers)` | Bind user services at start |
| `SceneWrapper.getSceneInstance` | `getProvider(Scene.name)`; if `undefined` → `setProviders([Scene])` then resolve again | Scenes are created by DI so their constructor deps get injected |
| `AppServiceWrapper` | `getProvider('AppService')`, `removeAppService()`, `setAppService(factory)` | Re-bind the app service for every new Pixi app |
| `PxModule` decorator | — (validates `providers` has no `null`/`undefined`) | Catch circular-import mistakes early |

## Why

- **Decoupling.** Scenes ask for what they need instead of importing singletons; tests can rebind tokens.
- **Facade over Inversify.** Keeps the rest of the framework independent of Inversify's API, so the
  container could be replaced later in one file.
- **String tokens** are simple and serialisable and match how scenes are addressed (by name).

## Caveats

- **Class-name tokens break under minification** (`p.name` becomes `a`, `b`, …) and collide when two
  classes share a name. Consider explicit tokens or `Symbol`s for production builds.
- **Providers are transient**: two scenes injecting `ScoreService` get *different* instances. For shared
  state bind as singleton (would require extending `ContainerManager`, e.g.
  `bind(id).to(Class).inSingletonScope()`).
- **Double binding.** Calling `setProviders` with an already-bound class adds a second binding; a later
  `get` becomes ambiguous and throws. `SceneWrapper` avoids this by resolving first, but listing a scene
  in `providers` *and* in `sceneMapper` is fine only because of that check.
- `inversify` is listed in `devDependencies` but is imported at runtime by `reflections.ts` — consumers
  must have it installed (or it must be bundled).
