# 04. Navigation (mediator + scene mapper)

[🇺🇦 Українська версія](../uk/04-navigation.md) · [Index](../README.md)

**Files:** `src/boot/state-mediator.ts`, `src/boot/scene-mapper.ts`

## What

| Item | Kind | Role |
|---|---|---|
| `NavigateToScene(name)` | function (public) | Remember `currentScene` and broadcast a navigation request. |
| `ReloadScene()` | function (public) | Navigate again to `currentScene` (restart the level). |
| `SceneMapperModule` | class | Holds the `sceneName → SceneClass` map; listens for navigation and performs the switch. |
| `GameMediator` / `StateMediator` | classes | Generic "register listener / emit update" mediator over a `@pixi/runner` `Runner`. |
| `gameNavigationObservable` | class | Concrete observable whose `update` is `new Runner('sceneNavigation')`. |
| `GetGameNavigatorMediator` | singleton | The one mediator instance used for scene navigation. |
| `EmitListener<T>` | type | `Record<T, (arg) => void>` — a listener object with a method per event name. |

## How

`@pixi/runner`'s `Runner('sceneNavigation')` calls the method named `sceneNavigation` on every added
listener object when `emit(...)` is invoked.

```mermaid
sequenceDiagram
    participant Any as Any code (scene, button, service)
    participant N as NavigateToScene
    participant M as GetGameNavigatorMediator
    participant R as Runner('sceneNavigation')
    participant SMM as SceneMapperModule

    Note over SMM,M: at boot: SMM.constructor → M.register({ sceneNavigation })
    Any->>N: NavigateToScene('Level')
    N->>N: currentScene = 'Level'
    N->>M: update('Level')
    M->>R: emit('Level')
    R->>SMM: sceneNavigation('Level')
    SMM->>SMM: ClearScene()
    SMM->>SMM: lookingForScene('Level') → LevelScene (or throw "Cannot find scene Level")
    SMM->>SMM: SceneLoader(LevelScene)  (not awaited)
```

`SceneMapperModule.navigateToScene` steps:

1. `ClearScene()` — destroy the current app's ticker and remove `<canvas id="canvas">` from `document.body`
   ([06](06-ticker-and-input.md)).
2. `lookingForScene(name)` — linear search in `sceneMapper` by `sceneName`.
3. `SceneLoader(scene)` — build the new scene ([05](05-scene-loader.md)).

## With what

| Direction | Component | Why |
|---|---|---|
| uses | `@pixi/runner` `Runner` | Lightweight synchronous signal dispatcher already in the Pixi ecosystem |
| uses | `ClearScene` (`helpers/scene-utilities.ts`) | Tear down previous scene |
| uses | `SceneLoader` (`boot/scene-loader.ts`) | Build next scene |
| created by | `GameLoader` | With `module.sceneMapper` |
| called by | `GameLoader` and **user code** | `NavigateToScene(startScene)`, in-game transitions |

## Why

- **Mediator pattern** removes a dependency cycle: scenes need to navigate, the mapper needs to load
  scenes. With a mediator, scenes only import the tiny `NavigateToScene` function; the mapper subscribes
  to events and nobody imports the mapper instance.
- **Name-based routing** (like URL routes) keeps scenes decoupled from each other's classes and makes the
  start scene configurable as plain data.
- **Generic `StateMediator`/`EmitListener`** is designed to support other channels later (e.g. game
  state, UI events) by creating another observable with a different `Runner` name.

## Caveats

- `SceneLoader(...)` is not awaited and has an empty `.then()` — loading errors become unhandled promise
  rejections; there is no "navigation finished" signal.
- Rapid double navigation (two `NavigateToScene` calls before the first scene finishes loading) can run
  two loaders concurrently against the same global `App`.
- Each `new SceneMapperModule(...)` registers another listener; calling `GameLoader` twice leads to every
  navigation being processed twice.
- `currentScene` is set before the scene is found — navigating to an unknown name still updates it, so a
  subsequent `ReloadScene()` throws again.
