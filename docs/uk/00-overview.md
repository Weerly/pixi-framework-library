# 00. Огляд архітектури

[🇬🇧 English version](../en/00-overview.md) · [Зміст](../README.md)

## Що

`@weerly_3/pixi-framework` — тонкий шар у стилі Angular поверх **PixiJS v8**. Замість підходу «один
великий `main.ts`» він дає:

- **модуль** (`@PxModule`), який описує стартову сцену, налаштування Pixi, список сцен і сервісів;
- **сцени** (`@sceneContainer`) — класи з фіксованим життєвим циклом (`loadAssets → fillScene → startScene`);
- **навігацію за назвою** між сценами (`NavigateToScene('Menu')`);
- **DI-контейнер** (InversifyJS), який створює сцени та сервіси;
- **AppService** — обгортку над поточним `PIXI.Application`.

## Структура коду

| Папка | Роль | Файли |
|---|---|---|
| `src/boot` | Запуск і оркестрація під час роботи | `gameLoader.ts`, `scene-mapper.ts`, `scene-loader.ts`, `state-mediator.ts`, `injector.ts`, `default-boot-config.ts`, `index.ts` |
| `src/core/Application` | Власник `PIXI.Application` та `AppService` | `application.ts`, `AppService.ts`, `app-service-wrapper.ts` |
| `src/helpers` | Декоратори, DI-контейнер, утиліти сцен, ресурси, анімації | `decorators.ts`, `metadata-provider.ts`, `reflections.ts`, `scene-utilities.ts`, `event-wrappers.ts`, `type-definition.ts`, `manifests.ts`, `sprite-helpers.ts`, `animations.ts` |
| `src/types` | Публічні контракти (інтерфейси/типи) | `decorators.ts`, `general.ts`, `scene.types.ts`, `di.ts`, `manifest.types.ts`, `spitesheet.types.ts` |
| `src/cli` | CLI `pxf` (dev-сервер / збірка через Vite) — у розробці | `index.ts`, `commands/*`, `utility/compile-import.ts` |

## Схема шарів

```mermaid
flowchart TB
    subgraph Код користувача
        M["@PxModule GameModule"]
        S["@sceneContainer Сцени"]
        P["Providers (сервіси)"]
    end

    subgraph boot
        GL[GameLoader]
        SMM[SceneMapperModule]
        NAV[NavigateToScene / ReloadScene]
        MED[GetGameNavigatorMediator]
        SL[SceneLoader / SceneWrapper]
        INJ[InjectorProvider]
    end

    subgraph core
        ASW[app-service-wrapper]
        APP[application.ts<br/>синглтон PIXI.Application]
        AS[AppService]
    end

    subgraph helpers
        DEC[декоратори + MetadataProvider]
        CM[ContainerManager<br/>Inversify Container]
        SU[scene-utilities<br/>тікер / canvas / клавіші]
    end

    M -- декорується --> DEC
    S -- декорується --> DEC
    M --> GL
    GL --> ASW
    GL --> INJ
    GL --> SMM
    GL --> NAV
    NAV --> MED
    MED -- "sceneNavigation" --> SMM
    SMM --> SU
    SMM --> SL
    SL --> ASW
    SL --> INJ
    SL --> SU
    INJ --> CM
    ASW --> APP
    ASW --> INJ
    AS -. обгортає .-> APP
    P --> INJ
```

## Повна послідовність запуску

```mermaid
sequenceDiagram
    participant U as main.ts
    participant GL as GameLoader
    participant ASW as initAppService
    participant INJ as InjectorProvider
    participant SMM as SceneMapperModule
    participant MED as NavigatorMediator
    participant SL as SceneLoader
    participant SC as Екземпляр сцени

    U->>GL: GameLoader(GameModule)
    GL->>GL: читає GameModule.gameModuleContent, валідує
    GL->>ASW: initAppService(appService, appConfiguration)
    ASW->>ASW: new PIXI.Application().init(config)
    ASW->>INJ: setAppService(factory)
    GL->>INJ: setProviders(providers)
    GL->>SMM: new SceneMapperModule(sceneMapper)
    SMM->>MED: register({ sceneNavigation })
    GL->>MED: NavigateToScene(startScene) → update(name)
    MED->>SMM: sceneNavigation(name)
    SMM->>SMM: ClearScene() (знищити тікер, прибрати <canvas>)
    SMM->>SL: SceneLoader(SceneClass)
    SL->>ASW: initAppService(поточний AppService, scene.config)
    SL->>SL: reAttachCanvas()
    SL->>INJ: getProvider(SceneClass.name) (зареєструвати, якщо немає)
    INJ-->>SL: новий екземпляр сцени (із залежностями)
    SL->>SC: bindSceneEvents
    SL->>SC: loadAssets() → fillScene() → startScene()
    SL->>SC: setupTicker() АБО initTicker + setStateFunction
```

## Ключові ідеї дизайну (чому)

1. **Декларативна конфігурація через декоратори.** Усе, що потрібно грі, описано як дані на класі
   (`gameModuleContent`, `sceneContent`). Рантайм лише читає ці дані, тож класи користувача не містять
   службового коду фреймворку.
2. **Сцени ізольовані.** Кожна навігація знищує попередній canvas/тікер і створює новий
   `PIXI.Application` з власним `config` сцени. Це трохи дорожче, але простіше: сцена ніколи не «протече»
   об'єктами на stage іншої сцени.
3. **Слабка зв'язаність через медіатор.** `NavigateToScene` нічого не знає про `SceneMapperModule`; вона
   лише генерує подію `sceneNavigation` на `Runner` з `@pixi/runner`. Будь-який код (сцена, сервіс,
   обробник кнопки) може навігувати, не імпортуючи маппер.
4. **DI замість глобальних змінних.** Сцени й сервіси створює Inversify, тому залежності (включно з
   `AppService`) впроваджуються, а не імпортуються як синглтони — їх легше підмінити й тестувати.

## Глобальні синглтони (стан рівня модуля)

| Стан | Файл | Час життя |
|---|---|---|
| `App` (`PIXI.Application`) | `core/Application/application.ts` | Замінюється при кожному `initApplication()` (старт модуля + кожна сцена) |
| `appServiceWrapper` | `core/Application/app-service-wrapper.ts` | Замінюється при кожному `initAppService()` |
| `ContainerManager._container` | `helpers/reflections.ts` | Увесь час життя сторінки |
| `GetGameNavigatorMediator` | `boot/state-mediator.ts` | Увесь час життя сторінки |
| `currentScene` | `boot/scene-mapper.ts` | Оновлюється при кожному `NavigateToScene()` |

Наслідки цих синглтонів — у розділі [11. Відомі проблеми](11-known-issues.md).
