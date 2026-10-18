# 08. Manifests, sprites & animations

[🇺🇦 Українська версія](../uk/08-assets-animations.md) · [Index](../README.md)

**Files:** `src/helpers/manifests.ts`, `src/helpers/sprite-helpers.ts`, `src/helpers/animations.ts`,
`src/types/manifest.types.ts`, `src/types/spitesheet.types.ts`

## What

Optional helpers that a scene can call from `fillScene()`:

| Item | Purpose |
|---|---|
| `createAndAddToStage.call(scene, manifest)` | Build `Sprite[]` from a declarative `SceneManifest`. |
| `getSprite(spritesheetJson, frameName)` | Parse a spritesheet and return a `Sprite` for one frame. |
| `fillSpriteFromManifest(sprite, entry, index)` | Apply `zIndex`, `position`, `points` from a manifest entry. |
| `FadeInBlackAnimationBuilder` | Fullscreen "fade to black" transition driven by the ticker. |

### Manifest format

```ts
const manifest: SceneManifest = {
    hero: { name: 'hero_idle.png', schema: heroSheet, zIndex: 10, position: { x: 100, y: 200 }, isSceneProperty: true },
    tile: { name: 'grass.png', schema: tilesSheet, zIndex: 0, loop: 16,
            points: { x: { address: 64, diff: 0 }, y: { address: 0, diff: 500 } } },
};
```

| Field | Meaning |
|---|---|
| `name` | frame name inside the spritesheet |
| `schema` | spritesheet JSON (`ISpriteSheetDoc`: `frames`, `meta.image`, …) |
| `zIndex` | number, or the name of a sprite property to copy (e.g. `'y'`) |
| `position` | fixed `{x, y}` |
| `loop` | create N copies (tiles, rows of coins …) |
| `points` | with `loop`: `x = index * address + diff` (same for `y`) |
| `isSceneProperty` | expose the sprite as a read-only property `scene[key]` |

## How

```mermaid
flowchart TD
    A["createAndAddToStage.call(scene, manifest)"] --> B{entry.loop?}
    B -- yes --> C["configureLoopSprites: i = 0..loop-1"]
    B -- no --> D["configureSprite(index = 1)"]
    C --> D
    D --> E["getSprite: new Spritesheet(Texture.from(meta.image), json).parse()"]
    E --> F["fillSpriteFromManifest"]
    F --> G{isSceneProperty?}
    G -- yes --> H["MetadataProvider.setBlockedKeyValueContent(scene, sprite, key)"]
    G -- no --> I[return sprite]
    H --> I
```

`createAndAddToStage` **returns** the sprites; the scene then adds them:
`this.appService.addOnStage(...sprites)`.

`FadeInBlackAnimationBuilder(app).runFpsAnimation(fps, callback)` computes a frame `limit` from FPS,
temporarily sets `ticker.maxFPS`, and on every tick draws a translucent black rectangle (multiply blend,
`zIndex 10007`). After the limit it restores FPS, stops the ticker and calls `callback` — typically
`() => NavigateToScene('Next')`.

## With what

| Component | Interaction |
|---|---|
| `pixi.js` `Spritesheet`, `Texture`, `Sprite`, `Graphics`, `Ticker` | rendering primitives |
| `MetadataProvider` | `isSceneProperty` binding |
| scene instance (`this`) | context for `createAndAddToStage` |
| `application()` (via `boot`) | default app for animations |
| `NavigateToScene` (user code) | usually invoked in the animation callback |

## Why

- **Declarative scene layout**: positions and counts live in data, not in imperative code — easy to tweak
  and potentially to generate from an editor.
- **`isSceneProperty`** gives typed-ish handles (`this.hero`) for the few sprites the logic needs, while
  the rest stay anonymous; read-only prevents accidental reassignment.
- **Transition helper** standardises the "fade then switch scene" flow, which pairs naturally with
  `ClearScene()` destroying the ticker.

## Caveats

- `Texture.from(meta.image)` expects the image to be already loaded (`Assets.load`) in `loadAssets()`.
- `getSprite` parses the whole spritesheet **on every call** — no caching; for `loop` entries this is N
  parses.
- Without `loop`, `points.x/points.y` (objects) are assigned directly to `sprite.x/y` — use `position`
  instead.
- Non-loop sprites get `index = 1` by default (irrelevant unless `points` is used).
- `FadeInBlackAnimationBuilder` creates a **new `Graphics` every frame** and never removes them, uses a
  hard-coded `1024×1024` rect, and `systemFPS` is `0` if `runAnimation` is called directly (then
  `maxFPS/minFPS` are set to 0).
- `AnimationBuilder`'s field initializer calls `application()` at construction time; `animations.ts`
  imports from `../boot`, which creates an import cycle `helpers → boot → helpers`.
