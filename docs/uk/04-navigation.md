# 04. Навігація (медіатор + маппер сцен)

[🇬🇧 English version](../en/04-navigation.md) · [Зміст](../README.md)

**Файли:** `src/boot/state-mediator.ts`, `src/boot/scene-mapper.ts`

## Що

| Елемент | Вид | Роль |
|---|---|---|
| `NavigateToScene(name)` | функція (публічна) | Запам'ятати `currentScene` і розіслати запит на навігацію. |
| `ReloadScene()` | функція (публічна) | Повторно перейти на `currentScene` (перезапуск рівня). |
| `SceneMapperModule` | клас | Зберігає мапу `sceneName → SceneClass`; слухає навігацію й виконує перемикання. |
| `GameMediator` / `StateMediator` | класи | Узагальнений медіатор «зареєструвати слухача / надіслати оновлення» над `Runner` з `@pixi/runner`. |
| `gameNavigationObservable` | клас | Конкретний observable, у якого `update` — це `new Runner('sceneNavigation')`. |
| `GetGameNavigatorMediator` | синглтон | Єдиний екземпляр медіатора для навігації між сценами. |
| `EmitListener<T>` | тип | `Record<T, (arg) => void>` — об'єкт-слухач із методом на кожну назву події. |

## Як

`Runner('sceneNavigation')` з `@pixi/runner` при виклику `emit(...)` викликає метод `sceneNavigation` у
кожного доданого об'єкта-слухача.

```mermaid
sequenceDiagram
    participant Any as Будь-який код (сцена, кнопка, сервіс)
    participant N as NavigateToScene
    participant M as GetGameNavigatorMediator
    participant R as Runner('sceneNavigation')
    participant SMM as SceneMapperModule

    Note over SMM,M: при старті: SMM.constructor → M.register({ sceneNavigation })
    Any->>N: NavigateToScene('Level')
    N->>N: currentScene = 'Level'
    N->>M: update('Level')
    M->>R: emit('Level')
    R->>SMM: sceneNavigation('Level')
    SMM->>SMM: ClearScene()
    SMM->>SMM: lookingForScene('Level') → LevelScene (або throw "Cannot find scene Level")
    SMM->>SMM: SceneLoader(LevelScene)  (без await)
```

Кроки `SceneMapperModule.navigateToScene`:

1. `ClearScene()` — знищити тікер поточного застосунку й прибрати `<canvas id="canvas">` з `document.body`
   ([06](06-ticker-and-input.md)).
2. `lookingForScene(name)` — лінійний пошук у `sceneMapper` за `sceneName`.
3. `SceneLoader(scene)` — побудувати нову сцену ([05](05-scene-loader.md)).

## З чим взаємодіє

| Напрям | Компонент | Навіщо |
|---|---|---|
| використовує | `Runner` з `@pixi/runner` | Легкий синхронний диспетчер сигналів, що вже є в екосистемі Pixi |
| використовує | `ClearScene` (`helpers/scene-utilities.ts`) | Демонтаж попередньої сцени |
| використовує | `SceneLoader` (`boot/scene-loader.ts`) | Побудова наступної сцени |
| створюється в | `GameLoader` | З `module.sceneMapper` |
| викликається з | `GameLoader` та **коду користувача** | `NavigateToScene(startScene)`, переходи в грі |

## Чому

- **Патерн «Медіатор»** прибирає циклічну залежність: сценам треба навігувати, а мапперу — завантажувати
  сцени. Завдяки медіатору сцени імпортують лише маленьку функцію `NavigateToScene`; маппер підписується на
  події, і ніхто не імпортує сам екземпляр маппера.
- **Маршрутизація за назвою** (як URL-маршрути) відв'язує сцени від класів одна одної та дозволяє задати
  стартову сцену звичайними даними.
- **Узагальнені `StateMediator`/`EmitListener`** закладені під інші канали в майбутньому (стан гри,
  UI-події) — достатньо створити ще один observable з іншою назвою `Runner`.

## Нюанси

- `SceneLoader(...)` не очікується (`await`) і має порожній `.then()` — помилки завантаження стають
  необробленими відхиленнями промісів; сигналу «навігацію завершено» немає.
- Швидка подвійна навігація (два `NavigateToScene` до завершення завантаження першої сцени) може запустити
  два завантажувачі паралельно над одним глобальним `App`.
- Кожен `new SceneMapperModule(...)` реєструє ще одного слухача; подвійний виклик `GameLoader` призведе до
  того, що кожна навігація оброблятиметься двічі.
- `currentScene` встановлюється до пошуку сцени — навігація на невідому назву все одно його оновлює, тож
  наступний `ReloadScene()` знову кине помилку.
