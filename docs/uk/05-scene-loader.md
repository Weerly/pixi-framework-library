# 05. Завантажувач сцен і життєвий цикл сцени

[🇬🇧 English version](../en/05-scene-loader.md) · [Зміст](../README.md)

**Файли:** `src/boot/scene-loader.ts`, контракти в `src/types/scene.types.ts` і `SceneContent` у
`src/types/decorators.ts`

## Що

`SceneLoader(SceneClass)` перетворює задекорований клас сцени на запущену сцену. Роботу виконує приватний
клас `SceneWrapper<M>`, який читає `SceneClass.sceneContent` (записує
[`@sceneContainer`](07-decorators-metadata.md)).

Сцена має реалізувати `GameScene`:

```ts
interface GameScene {
    loadAssets(): Promise<void>;   // Assets.load(...)
    fillScene(): Promise<void>;    // створити об'єкти, addOnStage(...)
    startScene(): Promise<void>;   // запустити музику, таймери, першу анімацію
}
```

Додатково вона може реалізувати `SceneLoopHandler` (`state`, `gameLoop?`, `setupTicker?`) та
`SceneEventHandler` (`upHandler`, `downHandler`, `leftHandler`, `rightHandler`) — див.
[06](06-ticker-and-input.md).

## Як

```mermaid
flowchart TD
    A["SceneLoader(SceneClass)"] --> B["new SceneWrapper(SceneClass)"]
    B --> C["PrepareSceneAsync()"]
    C --> C1["prepareAppService(): getAppService() ‖ AppService"]
    C1 --> C2["await initAppService(service, sceneContent.config)<br/>→ НОВИЙ PIXI.Application"]
    C2 --> D["initializeInstance()"]
    D --> D1["reAttachCanvas(): document.body.appendChild(app.canvas)"]
    D1 --> D2["getSceneInstance(): InjectorProvider.getProvider(Scene.name)<br/>якщо undefined → setProviders([Scene]) → resolve"]
    D2 --> D3["bindSceneEvents(instance)  (клавіатура)"]
    D3 --> L1["await loadAssets()"] --> L2["await fillScene()"] --> L3["await startScene()"]
    L3 --> E["initializeSceneState(instance)"]
    E --> E1{"'setupTicker' in instance?"}
    E1 -- так --> E2["instance.setupTicker()  — сцена сама керує тікером"]
    E1 -- ні --> E3{"sceneContent.isTickerOn?"}
    E3 -- ні --> E4[готово — статична сцена]
    E3 -- так --> E5["initTicker(app, content, instance)<br/>setStateFunction(content, instance)"]
```

Примітки:

- Кожна сцена отримує **новий `PIXI.Application`**, створений з її власного `config` (фон, розмір,
  `resizeTo`, antialias…). Попередній уже очищено через `ClearScene()` у маппері.
- Екземпляр сцени створює **DI**, тому параметри конструктора з `@Inject(...)` підставляються автоматично
  ([03](03-dependency-injection.md)).
- Три методи життєвого циклу виконуються **послідовно** з `await`, тож `fillScene` може покладатися на
  текстури, завантажені в `loadAssets`.
- Тікер налаштовується **після** `startScene`, тому ігровий цикл ніколи не працює на напівпобудованій сцені.

### Мінімальна сцена

```ts
@sceneContainer({ sceneName: 'Level', config: { width: 1024, height: 768 }, isTickerOn: true })
@Injectable()
export class LevelScene implements GameScene, SceneLoopHandler {
    state!: (t: Ticker) => void;              // призначає фреймворк (setStateFunction)
    constructor(@Inject('AppService') private appService: AppService) {}

    async loadAssets() { await Assets.load('hero.png'); }
    async fillScene()  { this.appService.addOnStage(Sprite.from('hero.png')); }
    async startScene() {}

    gameLoop(t: Ticker) { this.state(t); }    // викликається кожен кадр
    play(t: Ticker)     { /* стан за замовчуванням */ }
    pause()             { /* інший стан; перемикання: this.state = this.pause */ }
}
```

## З чим взаємодіє

| Напрям | Компонент | Навіщо |
|---|---|---|
| викликається з | `SceneMapperModule.navigateToScene` | При кожній навігації |
| використовує | `getAppService` / `initAppService` | Новий Pixi-застосунок з конфігом сцени, той самий екземпляр сервісу |
| використовує | `InjectorProvider` | Створення сцени з впровадженими залежностями |
| використовує | `reAttachCanvas`, `bindSceneEvents`, `initTicker`, `setStateFunction` (`helpers/scene-utilities.ts`) | DOM, клавіатура, тікер |
| використовує | `isSceneSetup` (`helpers/type-definition.ts`) | Визначити власне налаштування тікера |
| використовує | `application()` | Тікер поточного застосунку |
| читає | `SceneClass.sceneContent` | Конфіг сцени |

## Чому

- **Життєвий цикл за патерном «шаблонний метод»** (`load → fill → start`) дає всім сценам однакову форму,
  робить асинхронне завантаження ресурсів явним і прибирає цілий клас помилок «спрайт використано до
  завантаження текстури».
- **Новий застосунок на сцену** гарантує ізоляцію (жодних залишків дітей, фільтрів, колбеків тікера) і
  дозволяє мати окремі налаштування рендерера для кожної сцени.
- **Три рівні керування циклом**:
  1. нічого (`isTickerOn: false`) — статичні меню;
  2. цикл під керуванням фреймворку (`isTickerOn: true` + `gameLoop` + метод `state`);
  3. повний ручний контроль (метод `setupTicker()`) — для сцен, яким потрібні власні пріоритети тікера.

## Нюанси

- `sceneContent.config` **замінює** `appConfiguration` модуля — налаштування не об'єднуються.
- У `SceneWrapper` результат `PrepareSceneAsync` не використовується, а опцію `appService` на рівні сцени
  закоментовано — власні сервіси для окремих сцен поки не підтримуються.
- Якщо `isTickerOn: true`, а немає ні `gameLoop`, ні методу з `gameLoopFunction` →
  `Error('gameLoop function is missing')`; якщо немає методу `stateFunction` (за замовчуванням `play`) →
  `Error('state function is missing')`. Обидві помилки виникають уже після виконання `startScene()`.
