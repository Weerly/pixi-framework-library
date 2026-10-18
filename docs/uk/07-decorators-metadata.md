# 07. Декоратори та метадані

[🇬🇧 English version](../en/07-decorators-metadata.md) · [Зміст](../README.md)

**Файли:** `src/helpers/decorators.ts`, `src/helpers/metadata-provider.ts`, `src/types/decorators.ts`

## Що

| Декоратор | Ціль | Що зберігає | Хто читає |
|---|---|---|---|
| `@PxModule(args: GameModuleContent)` | кореневий клас модуля | статичну `gameModuleContent` | `GameLoader` |
| `@sceneContainer(args: SceneContent)` | клас сцени | статичну `sceneContent` | `SceneWrapper`, `initTicker`, `setStateFunction` |

`MetadataProvider` — єдине місце, яке записує ці властивості:

| Метод | Дія |
|---|---|
| `setGameModuleContent(Class, value)` | `Object.defineProperty(Class, 'gameModuleContent', { value, writable: true })` |
| `setSceneContent(Class, value)` | `Object.defineProperty(Class, 'sceneContent', { value, writable: true })` |
| `setBlockedKeyValueContent(target, value, key)` | Визначає властивість **тільки для читання** (маніфести так відкривають спрайти на сцені) |

### `GameModuleContent`

| Поле | Обов'язкове | Значення |
|---|---|---|
| `startScene` | ✔ | `sceneName` першої сцени |
| `appConfiguration` | ✔ | `Partial<ApplicationOptions>` для початкового Pixi-застосунку |
| `sceneMapper` | ✔ | `{ sceneName, scene }[]` |
| `providers` | – | класи для реєстрації в DI |
| `appService` | – | власний нащадок `IAppService` |

### `SceneContent`

| Поле | За замовчуванням | Значення |
|---|---|---|
| `sceneName` | – | логічна назва (довідкова; маршрутизація йде через `sceneMapper`) |
| `config` | – | `Partial<ApplicationOptions>` для Pixi-застосунку цієї сцени |
| `isTickerOn` | `false` | увімкнути ігровий цикл під керуванням фреймворку |
| `stateFunction` | `'play'` | метод, що записується в `scene.state` |
| `gameLoopFunction` | – | метод, який використовується як ігровий цикл замість `gameLoop` |
| `runInnerGameLoop` | – | зарезервовано, не використовується |

## Як

```mermaid
flowchart LR
    D1["@PxModule(args)"] -->|"перевірка providers ≠ null"| MP[MetadataProvider]
    D2["@sceneContainer(args)"] -->|"значення за замовч. isTickerOn/stateFunction"| MP
    MP -->|defineProperty| C1["GameModule.gameModuleContent"]
    MP -->|defineProperty| C2["Scene.sceneContent"]
    C1 --> GL[GameLoader]
    C2 --> SL[SceneLoader]
```

Декоратори виконуються один раз — у момент визначення класу (під час імпорту модуля) — за семантикою
legacy `experimentalDecorators`.

## З чим взаємодіє

- `Type<T>` у `types/general.ts` оголошує необов'язкові статичні `gameModuleContent` і `sceneContent`, тож
  рантайм читає їх типобезпечно.
- `PxModule` кидає `PxModule configuration error: "providers" array contains undefined or null value(s).`
  — зазвичай через циклічні імпорти, коли клас ще `undefined` на момент виконання файлу модуля.
- `manifests.ts` використовує `setBlockedKeyValueContent`, щоб прикріпити спрайти до екземплярів сцен.

## Чому

- **Конфігурація як метадані** (у стилі Angular) залишає класи користувача чистими: без базового класу,
  без викликів реєстрації; файл модуля читається як «зміст» гри.
- **Один «записувач» (`MetadataProvider`)** — якщо спосіб зберігання зміниться (напр. на `Reflect.metadata`
  чи `WeakMap`), зміниться лише один файл.
- **Значення за замовчуванням у декораторі** — рантайму не треба обробляти `undefined` для
  `isTickerOn` / `stateFunction`.

## Нюанси

- `defineProperty` викликається без `configurable: true`. Для `setBlockedKeyValueContent` (ще й
  `writable: false`) це означає, що повторний виклик з тим самим ключем на тому самому об'єкті кине
  `TypeError: Cannot redefine property`.
- `sceneContainer` змінює переданий об'єкт `args` (записує в нього значення за замовчуванням).
- Обидві властивості статичні й неперелічувані; нащадки успадковують їх через ланцюжок прототипів, тож
  підклас без власного декоратора непомітно використає конфіг батька.
