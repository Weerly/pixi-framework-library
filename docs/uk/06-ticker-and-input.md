# 06. Тікер, ігровий цикл і ввід

[🇬🇧 English version](../en/06-ticker-and-input.md) · [Зміст](../README.md)

**Файли:** `src/helpers/scene-utilities.ts`, `src/helpers/event-wrappers.ts`,
`src/helpers/type-definition.ts`

## Що

Низькорівневі хелпери, що з'єднують екземпляр сцени з DOM, клавіатурою та тікером Pixi.

| Функція | Призначення |
|---|---|
| `ClearScene()` | `application().ticker.destroy()` + видалення елемента з name/id `canvas` з `document.body`. |
| `attachCanvasToDocument(canvas)` / `reAttachCanvas()` | Додати canvas поточного застосунку в `document.body`. |
| `bindSceneEvents(scene)` → `SceneEventBinding(scene)` | Якщо сцена має `upHandler`, прив'язати чотири обробники напрямків до слухача `keydown` на `document`. |
| `onKeyDown(event, up, down, left, right)` | Передати подію клавіатури відповідному обробнику за `KeyMappings`. |
| `initTicker(app, content, scene)` | Додати ігровий цикл сцени в `app.ticker`. |
| `setStateFunction(content, scene)` | Записати в `scene.state` метод, названий у `content.stateFunction` (за замовчуванням `'play'`). |
| `isSceneSetup(scene)` | `'setupTicker' in scene`. |
| `isSceneEventHandler`, `isSceneGameLoop` | Type guard-и (зараз не використовуються). |

## Як

### Ігровий цикл і патерн «state»

```mermaid
flowchart LR
    T[app.ticker кожен кадр] --> GL["scene[gameLoopFunction] ?? scene.gameLoop"]
    GL --> ST["this.state(ticker)"]
    ST --> P1[play]
    ST -. "this.state = this.pause" .-> P2[pause]
    ST -. "this.state = this.gameOver" .-> P3[gameOver]
```

1. `initTicker` обирає цикл: метод, названий у `@sceneContainer({ gameLoopFunction })`, якщо він є, інакше
   `scene.gameLoop`. Метод прив'язується до сцени й додається через `app.ticker.add`.
2. `setStateFunction` виконує `scene.state = scene[stateFunction].bind(scene)`.
3. Фреймворк **сам ніколи не викликає `state`** — це робить `gameLoop` сцени (`this.state(delta)`).
   Підміна `this.state` змінює поведінку без втручання в тікер — класичний для Pixi патерн «станів гри».

### Клавіатура

`SceneEventBinding` прив'язує `upHandler / downHandler / leftHandler / rightHandler` до сцени та реєструє
один `document.addEventListener('keydown', ...)`, який викликає `onKeyDown`. `onKeyDown` перевіряє кожен
напрямок за `KeyMappings` (W/↑, S/↓, A/←, D/→).

## З чим взаємодіє

| Напрям | Компонент | Навіщо |
|---|---|---|
| викликається з | `SceneMapperModule` (`ClearScene`) | Демонтаж перед наступною сценою |
| викликається з | `SceneWrapper` (`reAttachCanvas`, `bindSceneEvents`, `initTicker`, `setStateFunction`, `isSceneSetup`) | Побудова наступної сцени |
| використовує | `application()` | Поточний Pixi-застосунок / тікер / canvas |
| використовує | DOM `document` | Монтування canvas, слухач клавіатури |
| читає | `SceneContent.gameLoopFunction`, `stateFunction` | Назви методів сцени |

## Чому

- **Хуки за назвою** (`gameLoopFunction`, `stateFunction`) дозволяють сценам мати предметні назви методів
  (`update`, `idle`) без реалізації інтерфейсу фреймворку.
- **Розділення «циклу» і «стану»** тримає покадрову механіку (час, delta) в одному місці, а поведінка
  для кожного режиму — це проста підміна методу.
- **Обробники за напрямками** дають найпоширенішу 2D-схему керування «з коробки».

## Нюанси

- **Клавіатурні обробники не спрацьовують.** `KeyMappings` зберігає застарілі коди клавіш рядками
  (`'87'`, `'38'`…), а `handleKey` порівнює їх з `event.key`, який має значення `'w'`, `'ArrowUp'`, … —
  масиви ніколи не збігаються. Виправлення: порівнювати з `event.code` / `event.key` (`'KeyW'`,
  `'ArrowUp'`) або з `String(event.keyCode)`.
- **Слухачі ніколи не знімаються.** Кожне завантаження сцени додає новий `keydown`-слухач; обробники
  попередніх сцен продовжують викликатися на старих екземплярах.
- `SceneEventBinding` перевіряє лише `upHandler`; якщо якогось з інших трьох немає, `.bind` кидає помилку,
  яка лише логується.
- `ClearScene()` знищує тікер до заміни старого застосунку; ніщо не прибирає дітей зі stage і не знищує
  текстури.
- `isSceneEventHandler` перевіряє не ті властивості (`upHandler` двічі, `downHandler` для left тощо).
- `SceneContent.runInnerGameLoop` оголошено, але ніде не використано.
