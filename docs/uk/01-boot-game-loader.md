# 01. Boot / GameLoader

[🇬🇧 English version](../en/01-boot-game-loader.md) · [Зміст](../README.md)

**Файли:** `src/boot/gameLoader.ts`, `src/boot/default-boot-config.ts`, `src/boot/index.ts`, `src/index.ts`

## Що

`GameLoader(module)` — єдина точка входу гри. Вона приймає клас, позначений
[`@PxModule`](07-decorators-metadata.md), перевіряє його конфігурацію та підключає всі підсистеми рантайму,
а потім переходить на стартову сцену.

`DefaultBootConfig` — готовий `Partial<ApplicationOptions>` (`autoStart: true`, `1024×1024`), який можна
передати як `appConfiguration`.

```ts
@PxModule({
    startScene: 'Menu',
    appConfiguration: DefaultBootConfig,
    sceneMapper: [
        { sceneName: 'Menu', scene: MenuScene },
        { sceneName: 'Level', scene: LevelScene },
    ],
    providers: [ScoreService],
    // appService: MyAppService, // необов'язково, за замовчуванням AppService
})
export class GameModule {}

await GameLoader(GameModule);
```

## Як

1. **`ModuleWrapper`** читає статичну властивість `gameModuleContent`, яку `@PxModule` записав на клас
   (через `MetadataProvider`). Це маленький адаптер, тому решта завантажувача не працює з класом напряму.
2. Якщо `module.gameModuleContent` відсутній → `Error("The provided module is missing 'gameModuleContent'.")`
   (тобто клас не задекоровано).
3. **`initializeGameModule(props)`**
   - деструктуризує конфіг із значеннями за замовчуванням: `appService = AppService`, `providers = []`;
   - **`validateModuleProperties`** перевіряє `sceneMapper`, `appConfiguration`, `startScene` на «хибність»
     і кидає `"<Name> is undefined in the module."`;
   - **`initializeDependencies`** (порядок важливий):
     1. `await initAppService(appService, appConfiguration)` — створює перший `PIXI.Application` і
        реєструє фабрику `'AppService'` у DI ([02](02-application-app-service.md));
     2. `InjectorProvider.setProviders(providers)` — реєструє сервіси користувача в контейнері
        ([03](03-dependency-injection.md));
     3. `new SceneMapperModule(sceneMapper)` — підписує маппер на події навігації ([04](04-navigation.md));
   - `NavigateToScene(startScene)` — запускає першу навігацію.

```mermaid
flowchart LR
    A[GameLoader] --> B{gameModuleContent?}
    B -- ні --> E1[throw]
    B -- так --> C[валідація sceneMapper / appConfiguration / startScene]
    C -- falsy --> E2[throw]
    C --> D[initAppService]
    D --> F[InjectorProvider.setProviders]
    F --> G[new SceneMapperModule]
    G --> H[NavigateToScene startScene]
```

## З чим взаємодіє

| Напрям | Компонент | Навіщо |
|---|---|---|
| читає | `Type.gameModuleContent` (записує `@PxModule`) | Конфігурація модуля |
| викликає | `initAppService` (`core/Application/app-service-wrapper.ts`) | Створити Pixi-застосунок і зареєструвати `AppService` |
| викликає | `InjectorProvider.setProviders` (`boot/injector.ts`) | Зареєструвати сервіси користувача |
| створює | `SceneMapperModule` (`boot/scene-mapper.ts`) | Підписка на навігацію |
| викликає | `NavigateToScene` (`boot/scene-mapper.ts`) | Запуск першої сцени |
| експортує | `boot/index.ts` → `src/index.ts` | Публічне API: `application`, `initApplication`, `DefaultBootConfig`, `GameLoader`, `SceneLoader`, `SceneMapperModule`, `NavigateToScene`, `ReloadScene` |

## Чому

- **Одна точка входу** зводить `main.ts` до одного рядка й гарантує правильний порядок ініціалізації:
  app-сервіс має існувати раніше, ніж його запросять сцени; провайдери мають бути зареєстровані до
  створення першої сцени; маппер має бути підписаний до першого `NavigateToScene`.
- **Валідація на старті** перетворює помилки конфігурації на одразу зрозумілу помилку, а не на розмиту
  поломку глибоко всередині Pixi.
- **`AppService` за замовчуванням** — простим іграм не треба знати про DI, а складні можуть підставити
  власну реалізацію через `appService`.

## Нюанси

- `NavigateToScene` працює за принципом «вистрілив і забув»: `GameLoader` завершується **до того**, як
  стартова сцена завантажиться; помилки всередині життєвого циклу сцени не потрапляють у проміс
  `GameLoader`.
- Pixi-застосунок, створений з `appConfiguration`, одразу замінюється новим, створеним із `config`
  стартової сцени (див. [05](05-scene-loader.md)). Фактично `appConfiguration` діє лише до завантаження
  першої сцени.
- Валідація базується на «хибності»: `startScene: ''` не пройде, а `sceneMapper: []` пройде (і впаде
  пізніше з `Cannot find scene ...`).
- `src/boot/index.ts` не реекспортує декоратори (`PxModule`, `sceneContainer`) та `Injectable` — вони
  лежать у `src/helpers/*`.
