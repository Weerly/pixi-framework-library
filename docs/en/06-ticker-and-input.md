# 06. Ticker, game loop & input

[🇺🇦 Українська версія](../uk/06-ticker-and-input.md) · [Index](../README.md)

**Files:** `src/helpers/scene-utilities.ts`, `src/helpers/event-wrappers.ts`,
`src/helpers/type-definition.ts`

## What

Low-level helpers that connect a scene instance to the DOM, the keyboard and the Pixi ticker.

| Function | Purpose |
|---|---|
| `ClearScene()` | `application().ticker.destroy()` + remove the element named/id `canvas` from `document.body`. |
| `attachCanvasToDocument(canvas)` / `reAttachCanvas()` | Append the current app's canvas to `document.body`. |
| `bindSceneEvents(scene)` → `SceneEventBinding(scene)` | If the scene has `upHandler`, bind all four direction handlers to a `document` `keydown` listener. |
| `onKeyDown(event, up, down, left, right)` | Dispatch a keyboard event to the matching handler using `KeyMappings`. |
| `initTicker(app, content, scene)` | Add the scene's game loop to `app.ticker`. |
| `setStateFunction(content, scene)` | Set `scene.state` to the method named by `content.stateFunction` (default `'play'`). |
| `isSceneSetup(scene)` | `'setupTicker' in scene`. |
| `isSceneEventHandler`, `isSceneGameLoop` | Type guards (currently unused). |

## How

### Game loop and "state" pattern

```mermaid
flowchart LR
    T[app.ticker each frame] --> GL["scene[gameLoopFunction] ?? scene.gameLoop"]
    GL --> ST["this.state(ticker)"]
    ST --> P1[play]
    ST -. "this.state = this.pause" .-> P2[pause]
    ST -. "this.state = this.gameOver" .-> P3[gameOver]
```

1. `initTicker` picks the loop: the method named in `@sceneContainer({ gameLoopFunction })` if it exists,
   otherwise `scene.gameLoop`. It is bound to the scene and added via `app.ticker.add`.
2. `setStateFunction` assigns `scene.state = scene[stateFunction].bind(scene)`.
3. The framework **never calls `state` itself** — the scene's `gameLoop` does (`this.state(delta)`).
   Swapping `this.state` switches behaviour without touching the ticker — the classic Pixi "game states"
   pattern.

### Keyboard

`SceneEventBinding` binds `upHandler / downHandler / leftHandler / rightHandler` to the scene and
registers one `document.addEventListener('keydown', ...)` that calls `onKeyDown`. `onKeyDown` checks each
direction in `KeyMappings` (W/↑, S/↓, A/←, D/→).

## With what

| Direction | Component | Why |
|---|---|---|
| called by | `SceneMapperModule` (`ClearScene`) | Tear-down before next scene |
| called by | `SceneWrapper` (`reAttachCanvas`, `bindSceneEvents`, `initTicker`, `setStateFunction`, `isSceneSetup`) | Build-up of next scene |
| uses | `application()` | Current Pixi app / ticker / canvas |
| uses | DOM `document` | Canvas mounting, keyboard listener |
| reads | `SceneContent.gameLoopFunction`, `stateFunction` | Names of scene methods |

## Why

- **Name-based hooks** (`gameLoopFunction`, `stateFunction`) let scenes keep domain-specific method names
  (`update`, `idle`) without implementing a framework interface.
- **Separating "loop" from "state"** keeps per-frame plumbing (timing, delta) in one place while the
  behaviour per mode is a simple method swap.
- **Direction-based handlers** give the most common 2D control scheme for free.

## Caveats

- **Keyboard mapping does not fire.** `KeyMappings` stores legacy key codes as strings (`'87'`, `'38'`…)
  but `handleKey` compares them with `event.key`, which is `'w'`, `'ArrowUp'`, … — the arrays never match.
  Fix: compare with `event.code` / `event.key` values (`'KeyW'`, `'ArrowUp'`) or with
  `String(event.keyCode)`.
- **Listeners are never removed.** Each scene load adds a new `keydown` listener; handlers of previous
  scenes keep firing on old instances.
- `SceneEventBinding` checks only `upHandler`; if any of the other three is missing, `.bind` throws and
  the error is just logged.
- `ClearScene()` destroys the ticker before the old app is replaced; nothing removes stage children or
  destroys textures.
- `isSceneEventHandler` checks the wrong properties (`upHandler` twice, `downHandler` for left, etc.).
- `SceneContent.runInnerGameLoop` is declared but not used anywhere.
