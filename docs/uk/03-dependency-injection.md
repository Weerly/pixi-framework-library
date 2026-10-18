# 03. Впровадження залежностей (DI)

[🇬🇧 English version](../en/03-dependency-injection.md) · [Зміст](../README.md)

**Файли:** `src/helpers/reflections.ts`, `src/boot/injector.ts`, `src/types/di.ts`, `Token` у
`src/types/general.ts`

## Що

Дворівневий фасад над **InversifyJS 7**:

| Рівень | API | Призначення |
|---|---|---|
| `ContainerManager` (helpers) | `register(id, Class)`, `factory(id, fn)`, `resolve(id)`, `unregister(id)`, `container` | Володіє єдиним `Container` Inversify і ховає його fluent-API. |
| `InjectorProvider` (boot) | `setProviders(providers)`, `getProvider(token)`, `setAppService(factory)`, `removeAppService()` | Словник рівня фреймворку: «провайдери» та спеціальний токен `'AppService'`. |
| Реекспорти | `Injectable`, `Inject`, `Unmanaged` | Аліаси декораторів Inversify `injectable`, `inject`, `unmanaged` для коду користувача. |

Типи: `Token = string`; `Provider = TypeProvider` (будь-який конструктор класу).

## Як

- **Токен = ім'я класу.** `setProviders` реєструє кожен клас під `p.name`:
  `ContainerManager.register(p.name, p)` → `container.bind(p.name).to(p)`.
- **Отримання необов'язкове.** `resolve` викликає `container.get(id, { optional: true })`, тож невідомий
  токен повертає `undefined`, а не кидає помилку. `SceneWrapper` спирається на це для «реєстрації на
  вимогу».
- **Scope.** Прив'язки класів мають scope Inversify за замовчуванням — **Transient** (новий екземпляр на
  кожен `get`). Прив'язка `'AppService'` — це **factory**, яку Inversify тримає як **singleton**, доки її не
  відв'яжуть.
- **Впровадження через конструктор.** Inversify читає метадані конструктора (у `tsconfig.json` увімкнено
  `emitDecoratorMetadata` + `experimentalDecorators`). Використовуйте рядкові токени:

```ts
@Injectable()
export class ScoreService { value = 0; }

@Injectable()
export class LevelScene implements GameScene {
    constructor(
        @Inject('AppService') private appService: AppService,
        @Inject('ScoreService') private score: ScoreService,
    ) {}
    // ...
}
```

```mermaid
flowchart LR
    subgraph InjectorProvider
        SP[setProviders] --> R
        GP[getProvider] --> RS
        SA[setAppService] --> F
        RA[removeAppService] --> U
    end
    subgraph ContainerManager
        R[register → bind.to]
        RS[resolve → get optional]
        F[factory → bind.toFactory]
        U[unregister → unbind]
    end
    R & RS & F & U --> C[(Inversify Container)]
```

## З чим взаємодіє

| Хто викликає | Виклик | Причина |
|---|---|---|
| `GameLoader` | `setProviders(module.providers)` | Реєстрація сервісів користувача на старті |
| `SceneWrapper.getSceneInstance` | `getProvider(Scene.name)`; якщо `undefined` → `setProviders([Scene])` і повторний resolve | Сцени створює DI, тож залежності конструктора впроваджуються |
| `AppServiceWrapper` | `getProvider('AppService')`, `removeAppService()`, `setAppService(factory)` | Перереєстрація app-сервісу для кожного нового Pixi-застосунку |
| декоратор `PxModule` | — (перевіряє, що в `providers` немає `null`/`undefined`) | Рання діагностика циклічних імпортів |

## Чому

- **Розв'язування залежностей.** Сцени просять те, що їм потрібно, замість імпорту синглтонів; у тестах
  токени легко перев'язати.
- **Фасад над Inversify.** Решта фреймворку не залежить від API Inversify — контейнер можна буде замінити,
  змінивши один файл.
- **Рядкові токени** прості, серіалізовані й узгоджені з тим, як адресуються сцени (за назвою).

## Нюанси

- **Токени-імена класів ламаються після мініфікації** (`p.name` стає `a`, `b`, …) і конфліктують, якщо
  два класи мають однакову назву. Для продакшн-збірок варто мати явні токени або `Symbol`.
- **Провайдери transient**: дві сцени, що впроваджують `ScoreService`, отримають *різні* екземпляри. Для
  спільного стану потрібен singleton (треба розширити `ContainerManager`, напр.
  `bind(id).to(Class).inSingletonScope()`).
- **Подвійна прив'язка.** Виклик `setProviders` з уже зареєстрованим класом додає другу прив'язку;
  наступний `get` стає неоднозначним і кидає помилку. `SceneWrapper` уникає цього, бо спочатку робить
  resolve — саме тому сцену можна вказати і в `providers`, і в `sceneMapper`.
- `inversify` вказано в `devDependencies`, але `reflections.ts` імпортує його в рантаймі — у проєкті-
  споживачі він має бути встановлений (або зібраний у бандл).
