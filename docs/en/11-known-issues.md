# 11. Known issues & recommendations

[🇺🇦 Українська версія](../uk/11-known-issues.md) · [Index](../README.md)

Issues found while documenting the code, ordered by impact. Each item links to the block where it is
described in detail.

## Bugs (behaviour differs from intent)

| # | Issue | Where | Suggested fix |
|---|---|---|---|
| 1 | Keyboard handlers never fire: key codes `'87'`, `'38'`… are compared with `event.key` (`'w'`, `'ArrowUp'`). | `helpers/event-wrappers.ts` · [06](06-ticker-and-input.md) | Use `event.code` with `['KeyW','ArrowUp']` etc. |
| 2 | `keydown` listeners accumulate on every scene load and keep calling old scene instances. | `helpers/scene-utilities.ts` · [06](06-ticker-and-input.md) | Store the listener and remove it in `ClearScene()`. |
| 3 | Old `PIXI.Application` is never destroyed (only its ticker) — GPU memory / WebGL contexts leak on navigation. | `ClearScene()` · [02](02-application-app-service.md) | `application().destroy({ removeView: true }, { children: true })`. |
| 4 | `FadeInBlackAnimationBuilder` adds a new `Graphics` each frame. | `helpers/animations.ts` · [08](08-assets-animations.md) | Create once, change `alpha` per tick. |
| 5 | Scene loading errors are swallowed (`SceneLoader(...).then(() => {})`). | `boot/scene-mapper.ts` · [04](04-navigation.md) | `.catch(console.error)` or expose a navigation promise/event. |
| 6 | `isSceneEventHandler` checks wrong property names. | `helpers/type-definition.ts` · [06](06-ticker-and-input.md) | Check `upHandler`, `downHandler`, `leftHandler`, `rightHandler`. |
| 7 | Non-loop manifest entries assign `points.x` object to `sprite.x`. | `helpers/sprite-helpers.ts` · [08](08-assets-animations.md) | Use `points.x.address + (diff ?? 0)` or only `position`. |

## Design limitations

| # | Limitation | Where |
|---|---|---|
| 8 | DI tokens are class names → break under minification / name collisions. | [03](03-dependency-injection.md) |
| 9 | All providers are transient — no shared singleton services out of the box. | [03](03-dependency-injection.md) |
| 10 | `appConfiguration` is effectively overwritten by the first scene's `config` (no merge). | [01](01-boot-game-loader.md), [05](05-scene-loader.md) |
| 11 | Concurrent navigations are not serialised. | [04](04-navigation.md) |
| 12 | Calling `GameLoader` twice registers a second navigation listener. | [04](04-navigation.md) |
| 13 | `inversify` is a devDependency but required at runtime. | [03](03-dependency-injection.md) |
| 14 | Decorators / `Injectable` are not re-exported from the package root (`src/index.ts` → `boot` only). | [01](01-boot-game-loader.md) |

## Tooling

| # | Issue | Where |
|---|---|---|
| 15 | CLI: wrong Vite config path, unused `GameModule`, `pxc`/`pxf` naming, debug logs, entry evaluated in Node. | [10](10-cli-build-tests.md) |
| 16 | `tsup.config.ts` references non-existent `src/vite`. | [10](10-cli-build-tests.md) |
| 17 | Jest vs Vitest mix; old broken specs (`gameLoader.spec.ts`, `test-*.spec.ts` importing `..//mnt/data/...`) are excluded in `vitest.config.ts` and replaced by specs in `test/unit/`, but still live in the repository. | [10](10-cli-build-tests.md) |

## Recommended next steps

1. Fix #1–#3 — they affect every game built with the framework.
2. Add a `destroy`/`onLeave` hook to `GameScene` and call it from `ClearScene()`; it gives scenes a place
   to unsubscribe listeners, stop sounds, release textures.
3. Allow `providers` entries of the form `{ provide: Token, useClass, scope: 'singleton' }`.
4. Merge `appConfiguration` with `sceneContent.config` (`{ ...module, ...scene }`).
5. Export the full public API from `src/index.ts` (`PxModule`, `sceneContainer`, `Injectable`, `Inject`,
   `AppService`, `IAppService`, types).
