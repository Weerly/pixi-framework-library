# 02. Application та AppService

[🇬🇧 English version](../en/02-application-app-service.md) · [Зміст](../README.md)

**Файли:** `src/core/Application/application.ts`, `src/core/Application/AppService.ts`,
`src/core/Application/app-service-wrapper.ts`, `IAppService` у `src/types/general.ts`

## Що

Три частини спільно володіють `PIXI.Application`:

| Частина | Відповідальність |
|---|---|
| `application.ts` | Тримач **поточного** `PIXI.Application` (`App`) на рівні модуля. `initApplication(config)` створює та ініціалізує новий; `application()` повертає поточний. |
| `AppService` (наслідує абстрактний `IAppService`) | Об'єкт, який сцени та сервіси отримують через DI. Має `app`, `addOnStage(...children)`, `getCanvas()`, `start()`, `stop()`. |
| `app-service-wrapper.ts` | «Клей»: (пере)створює Pixi-застосунок і (пере)реєструє прив'язку `'AppService'` у DI-контейнері. Експортує `initAppService(service, config)` і `getAppService()`. |

## Як

### `initApplication(config)`

```ts
App = new Application();
await App.init(config);      // асинхронна ініціалізація Pixi v8
App.canvas.id = "canvas";    // потім ClearScene() знаходить і видаляє canvas за цим id
```

### `initAppService(appService, config)`

```mermaid
sequenceDiagram
    participant C as виклик (GameLoader / SceneWrapper)
    participant W as AppServiceWrapper (новий щоразу)
    participant I as InjectorProvider
    participant A as application.ts

    C->>W: initAppService(appService, config)
    W->>I: getProvider('AppService')
    alt вже зареєстровано
        W->>I: removeAppService() → unbind
    end
    W->>A: initApplication(config) → новий PIXI.Application
    W->>I: setAppService(() => initService(appService))
    Note over I: factory-прив'язка (singleton в Inversify)
    Note over W: initService: якщо клас → new appService(),<br/>якщо екземпляр → використати його;<br/>далі service.initialize(application())
```

- `appService` може бути **класом** (перший виклик з `GameLoader`, за замовчуванням `AppService`) **або
  екземпляром** (наступні виклики з `SceneWrapper`, який передає результат `getAppService()`).
  `initService` обробляє обидва випадки через `typeof appService === 'function'`.
- Фабрика лінива: сервіс створюється / переініціалізується, коли хтось уперше запитує `'AppService'`, і
  Inversify кешує результат (factory-прив'язки мають scope singleton), тож усі споживачі в межах однієї
  сцени отримують один екземпляр.

### `getAppService()`

Отримує `'AppService'` з контейнера через останній створений `AppServiceWrapper`.

### Використання в сцені

```ts
@sceneContainer({ sceneName: 'Menu', config: { background: '#000', width: 800, height: 600 } })
@Injectable()
export class MenuScene implements GameScene {
    constructor(@Inject('AppService') private appService: AppService) {}
    async loadAssets() {}
    async fillScene() { this.appService.addOnStage(new Text({ text: 'Menu' })); }
    async startScene() {}
}
```

## З чим взаємодіє

| Напрям | Компонент | Навіщо |
|---|---|---|
| використовує | `pixi.js` `Application` | Рендеринг, тікер, stage, canvas |
| використовує | `InjectorProvider` (`boot/injector.ts`) | bind / unbind / resolve `'AppService'` |
| викликається з | `GameLoader.initializeDependencies` | Початковий застосунок з `appConfiguration` |
| викликається з | `SceneWrapper.PrepareSceneAsync` | Новий застосунок на кожну сцену з `sceneContent.config` |
| читається | `scene-utilities` (`ClearScene`, `reAttachCanvas`), `SceneWrapper._initializeTicker`, `AnimationBuilder` | Прямий доступ до поточного Pixi-застосунку через `application()` |
| впроваджується в | сцени / сервіси користувача | Додавати об'єкти на stage, читати `app` |

## Чому

- **Опосередкований доступ до Pixi-застосунку.** Оскільки на кожну сцену створюється новий
  `PIXI.Application`, ніхто не повинен довго тримати пряме посилання на «застосунок». `application()` та
  `AppService.app` завжди вказують на поточний.
- **Екземпляр AppService переживає зміну сцен.** Під час кожного завантаження сцени *той самий* екземпляр
  сервісу заново реєструється та `initialize()`-иться з новим Pixi-застосунком, тож стан, який ви
  зберігаєте у власному нащадку `AppService` (глобальний звук, налаштування), не втрачається.
- **Замінність.** `@PxModule({ appService: MyAppService })` дозволяє розширити базовий сервіс власними
  методами, не змінюючи сцени.
- **Абстрактний `IAppService` як клас** (а не інтерфейс), щоб він існував у рантаймі й міг бути базовим
  класом / токеном типу.

## Нюанси

- `ClearScene()` знищує лише **тікер** старого застосунку й видаляє canvas з DOM; старий рендерер /
  WebGL-контекст не знищується (`app.destroy()` ніде не викликається).
- Гетер `AppService.app` приводить `_app` без перевірки — до виклику `initialize()` повертає `undefined`.
- `initApplication` експортується в публічне API; ручний виклик підмінює `App`, не оновлюючи `AppService`.
- `getAppService()` кидає помилку, якщо викликати до першого `initAppService()` (обгортка ще `undefined`).
