# 08. Маніфести, спрайти й анімації

[🇬🇧 English version](../en/08-assets-animations.md) · [Зміст](../README.md)

**Файли:** `src/helpers/manifests.ts`, `src/helpers/sprite-helpers.ts`, `src/helpers/animations.ts`,
`src/types/manifest.types.ts`, `src/types/spitesheet.types.ts`

## Що

Необов'язкові хелпери, які сцена може викликати з `fillScene()`:

| Елемент | Призначення |
|---|---|
| `createAndAddToStage.call(scene, manifest)` | Побудувати `Sprite[]` з декларативного `SceneManifest`. |
| `getSprite(spritesheetJson, frameName)` | Розібрати спрайтшит і повернути `Sprite` для одного кадру. |
| `fillSpriteFromManifest(sprite, entry, index)` | Застосувати `zIndex`, `position`, `points` із запису маніфесту. |
| `FadeInBlackAnimationBuilder` | Повноекранний перехід «затемнення» на основі тікера. |

### Формат маніфесту

```ts
const manifest: SceneManifest = {
    hero: { name: 'hero_idle.png', schema: heroSheet, zIndex: 10, position: { x: 100, y: 200 }, isSceneProperty: true },
    tile: { name: 'grass.png', schema: tilesSheet, zIndex: 0, loop: 16,
            points: { x: { address: 64, diff: 0 }, y: { address: 0, diff: 500 } } },
};
```

| Поле | Значення |
|---|---|
| `name` | назва кадру в спрайтшиті |
| `schema` | JSON спрайтшита (`ISpriteSheetDoc`: `frames`, `meta.image`, …) |
| `zIndex` | число або назва властивості спрайта, яку треба скопіювати (напр. `'y'`) |
| `position` | фіксовані `{x, y}` |
| `loop` | створити N копій (тайли, ряд монет …) |
| `points` | разом з `loop`: `x = index * address + diff` (так само для `y`) |
| `isSceneProperty` | відкрити спрайт як властивість тільки для читання `scene[key]` |

## Як

```mermaid
flowchart TD
    A["createAndAddToStage.call(scene, manifest)"] --> B{entry.loop?}
    B -- так --> C["configureLoopSprites: i = 0..loop-1"]
    B -- ні --> D["configureSprite(index = 1)"]
    C --> D
    D --> E["getSprite: new Spritesheet(Texture.from(meta.image), json).parse()"]
    E --> F["fillSpriteFromManifest"]
    F --> G{isSceneProperty?}
    G -- так --> H["MetadataProvider.setBlockedKeyValueContent(scene, sprite, key)"]
    G -- ні --> I[повернути sprite]
    H --> I
```

`createAndAddToStage` **повертає** спрайти; далі сцена сама додає їх:
`this.appService.addOnStage(...sprites)`.

`FadeInBlackAnimationBuilder(app).runFpsAnimation(fps, callback)` обчислює `limit` кадрів з FPS, тимчасово
встановлює `ticker.maxFPS` і на кожному тіку малює напівпрозорий чорний прямокутник (blend multiply,
`zIndex 10007`). Після досягнення ліміту відновлює FPS, зупиняє тікер і викликає `callback` — зазвичай
`() => NavigateToScene('Next')`.

## З чим взаємодіє

| Компонент | Взаємодія |
|---|---|
| `pixi.js` `Spritesheet`, `Texture`, `Sprite`, `Graphics`, `Ticker` | примітиви рендерингу |
| `MetadataProvider` | прив'язка `isSceneProperty` |
| екземпляр сцени (`this`) | контекст для `createAndAddToStage` |
| `application()` (через `boot`) | застосунок за замовчуванням для анімацій |
| `NavigateToScene` (код користувача) | зазвичай викликається в колбеку анімації |

## Чому

- **Декларативне розташування сцени**: позиції й кількості — у даних, а не в імперативному коді; їх легко
  змінювати й потенційно генерувати з редактора.
- **`isSceneProperty`** дає зручні посилання (`this.hero`) на ті кілька спрайтів, які потрібні логіці, а
  решта лишаються анонімними; режим «тільки читання» захищає від випадкового перезапису.
- **Хелпер переходу** стандартизує сценарій «затемнити, потім змінити сцену», який природно поєднується з
  тим, що `ClearScene()` знищує тікер.

## Нюанси

- `Texture.from(meta.image)` очікує, що зображення вже завантажене (`Assets.load`) у `loadAssets()`.
- `getSprite` розбирає весь спрайтшит **при кожному виклику** — без кешу; для записів з `loop` це N
  розборів.
- Без `loop` об'єкти `points.x/points.y` присвоюються напряму в `sprite.x/y` — використовуйте `position`.
- Спрайти без `loop` отримують `index = 1` за замовчуванням (важливо лише з `points`).
- `FadeInBlackAnimationBuilder` створює **новий `Graphics` кожен кадр** і ніколи їх не прибирає, має
  жорстко задані розміри `1024×1024`, а `systemFPS` дорівнює `0`, якщо викликати `runAnimation` напряму
  (тоді `maxFPS/minFPS` встановлюються в 0).
- Ініціалізатор поля `AnimationBuilder` викликає `application()` під час створення; `animations.ts`
  імпортує з `../boot`, що утворює цикл імпортів `helpers → boot → helpers`.
