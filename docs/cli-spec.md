# Специфікація CLI v1 — `@weerly_3/pixi-framework-cli` (`pxf`)

> Статус: **чернетка** · Цільова версія: разом із `2.0.0` · Власник рішень: weerly
>
> Цей документ — джерело правди для задач по CLI. Агент, який виконує задачу, працює **лише в межах**
> свого розділу й критеріїв приймання. Усе, що тут не описано або позначено як «Відкрите питання», —
> не вирішувати самостійно, а повернути інженеру.

## 1. Мета

Аналог Angular CLI для `@weerly_3/pixi-framework`: людина має отримати гру, що запускається в браузері,
**за хвилину**, і далі нарощувати її генераторами, не редагуючи вручну реєстрацію сцен і сервісів.

| Angular CLI | pxf | Що робить |
|---|---|---|
| `ng new` | `pxf new <name>` | Створює новий проєкт гри з шаблону |
| `ng serve` | `pxf dev` | Dev-сервер (Vite) з HMR |
| `ng build` | `pxf build` | Продакшн-збірка (Vite) |
| `ng generate component` | `pxf generate scene <name>` | Створює сцену **і реєструє її в `sceneMapper`** |
| `ng generate service` | `pxf generate service <name>` | Створює сервіс **і реєструє його в `providers`** |
| `angular.json` | `pixi-framework.json` | Конфіг проєкту |

## 2. Поза межами v1 (non-goals)

- `pxf add`, schematics, користувацькі шаблони.
- `pxf test`, `pxf lint`.
- Генератори модуля, маніфесту, анімації.
- Запуск або імпорт коду гри в Node (див. §4.3).
- npm workspaces / монорепо-інструменти.

## 3. Пакет і розміщення

| Пункт | Рішення |
|---|---|
| Назва | `@weerly_3/pixi-framework-cli` |
| Бінарник | `pxf` |
| Розташування | у тому ж репозиторії: `src/cli/` з власним `src/cli/package.json` |
| Збірка | `tsup.cli.config.ts` → `cli_dist/` |
| Статичні файли пакета | власна тека `src/cli/public/` (**не** спільна `public/` core, інакше в CLI потрапить `package.json` від core) |
| Шаблони | `src/cli/templates/` — копіюються в збірку як є |
| Node | `>= 18.10` |
| Залежності | `commander`, `vite`, бібліотека для AST (див. Відкрите питання Q1). **Без** `esbuild` як прямої залежності |
| Версія | збігається з версією core (`2.0.0-alpha.N`), випускаються разом |

**Правило:** CLI **не імпортує** runtime-код фреймворку (`src/boot`, `src/core`, `src/helpers`) — це
браузерний код. CLI знає лише назви API (`PxModule`, `sceneMapper`, `providers`, `startScene`,
`sceneContainer`, `Injectable`, `Inject`) як рядки для роботи з AST.

## 4. Загальна поведінка

### 4.1. Конфіг `pixi-framework.json`

Шукається від поточної теки вгору до кореня файлової системи. Відсутні поля беруться з типових значень.

```json
{
  "entryModule": "src/game.module.ts",
  "scenesDir": "src/scenes",
  "servicesDir": "src/services",
  "dev":   { "port": 3700, "open": true },
  "build": { "outDir": "dist" }
}
```

| Поле | Типове значення | Використовують |
|---|---|---|
| `entryModule` | `src/game.module.ts` | `generate *` (файл, який редагується) |
| `scenesDir` | `src/scenes` | `generate scene` |
| `servicesDir` | `src/services` | `generate service` |
| `dev.port` / `dev.open` | `3700` / `true` | `dev` |
| `build.outDir` | `dist` | `build` |

Команди `dev`, `build`, `generate` поза проєктом (конфіг не знайдено) завершуються з помилкою:
`pixi-framework.json not found. Run "pxf new <name>" to create a project.` Команда `new` конфіг не шукає.

### 4.2. Імена

Ввід користувача (`level`, `Level`, `boss-fight`, `BossFight`, `boss_fight`) нормалізується однаково:

| Що | Правило | `boss-fight` → |
|---|---|---|
| Ім'я файлу сцени | kebab-case + `.scene.ts` | `boss-fight.scene.ts` |
| Клас сцени | PascalCase + `Scene` | `BossFightScene` |
| `sceneName` | PascalCase | `BossFight` |
| Ім'я файлу сервісу | kebab-case + `.service.ts` | `boss-fight.service.ts` |
| Клас сервісу | PascalCase + `Service` | `BossFightService` |
| DI-токен сервісу | ім'я класу | `'BossFightService'` |

Якщо користувач сам дописав суфікс (`LevelScene`, `score-service`), він не дублюється.
Недопустимі імена (порожнє, починається з цифри, спецсимволи) → помилка до створення будь-яких файлів.

### 4.3. Чому CLI не виконує код гри

Поточна чернетка (`utility/compile-import.ts`) збирає модуль гри через esbuild і імпортує його в Node,
щоб дізнатися його вміст. Це ламається на будь-якому браузерному коді на верхньому рівні й не дозволяє
**змінювати** файл. У v1 модуль **розбирається як вихідний код (AST)**; `compile-import.ts`,
`validate.ts` та залежність від esbuild видаляються.

### 4.4. Вивід і коди завершення

- Успіх: список створених (`CREATE path`) і змінених (`UPDATE path`) файлів, код `0`.
- Помилка користувача (невалідне ім'я, файл існує, конфіг не знайдено): одне зрозуміле повідомлення без
  stack trace, код `1`.
- Попередження (наприклад, не вдалося автоматично зареєструвати сцену): повідомлення + інструкція, що
  дописати вручну, код `0`.
- `--dry-run` (для `generate`): лише показує, що буде створено/змінено, нічого не записує.

## 5. Команди

### 5.1. `pxf new <name>`

**Опції:** `--skip-install`, `--package-manager <npm|yarn|pnpm>` (типово — визначити за тим, чим
запущено CLI, інакше `npm`), `--skip-git`.

**Поведінка:**
1. Створює теку `<name>`. Якщо тека існує й не порожня → помилка, нічого не змінюється.
2. Генерує файли з шаблону:

```
<name>/
├── package.json            # scripts: dev → "pxf dev", build → "pxf build"
├── pixi-framework.json
├── tsconfig.json           # experimentalDecorators: true, strict: true
├── index.html              # <script type="module" src="/src/main.ts">
├── .gitignore
└── src/
    ├── main.ts             # import 'reflect-metadata'; GameLoader(GameModule)
    ├── game.module.ts      # @PxModule: startScene 'Main', sceneMapper з MainScene
    └── scenes/
        └── main.scene.ts   # @sceneContainer + @Injectable, виводить текст на екран
```

3. Залежності в `package.json` проєкту: `@weerly_3/pixi-framework` тієї ж версії, що й CLI; `pixi.js`
   (версія з peer/dependency core); `reflect-metadata`; dev: `@weerly_3/pixi-framework-cli` (та сама
   версія), `typescript`, `vite`.
4. Якщо не `--skip-install` — запускає встановлення обраним пакетним менеджером.
5. Якщо не `--skip-git` і `git` доступний — `git init` (без коміту).
6. Друкує наступні кроки: `cd <name>`, `npm run dev`.

**Вимоги до шаблонів:**
- Усі залежності конструктора — через явний `@Inject('Token')`. Vite використовує esbuild, а він **не
  підтримує `emitDecoratorMetadata`**, тож автоматичне визначення типів параметрів не працюватиме.
- Імпорти з кореня пакета: `import { PxModule, ... } from '@weerly_3/pixi-framework'` (див. передумову P2).

**Критерії приймання:**
- [ ] `pxf new demo --skip-install` створює рівно перелічені файли.
- [ ] Після встановлення залежностей у `demo/`: `npx tsc --noEmit` без помилок.
- [ ] `npm run dev` відкриває сторінку, на якій видно текст із `MainScene`, у консолі браузера немає помилок.
- [ ] `npm run build` створює `dist/index.html`; `npx vite preview` показує ту саму сцену.
- [ ] `pxf new demo` вдруге → помилка, наявні файли не змінено.

### 5.2. `pxf dev`

**Опції:** `--port <n>`, `--open` / `--no-open` (перекривають `pixi-framework.json`).

**Поведінка:** `vite.createServer({ root: <корінь проєкту>, server: { port, strictPort: true, open } })`.
Конфіг CLI передається **інлайн**, без шляху до файлу в збірці CLI. Якщо в проєкті є власний
`vite.config.*`, Vite підхоплює його звичайним способом.

**Критерії приймання:**
- [ ] У проєкті з `pxf new` сервер стартує на порту з конфігу, сторінка відкривається, сцена видна.
- [ ] `--port 4000` перекриває конфіг.
- [ ] Зайнятий порт → зрозуміла помилка, код `1`.
- [ ] Зміна тексту в сцені оновлює сторінку без перезапуску команди.

### 5.3. `pxf build`

**Опції:** `--out-dir <dir>`.

**Поведінка:** `vite.build({ root, mode: 'production', build: { outDir } })`; друкує теку результату.

**Критерії приймання:**
- [ ] У проєкті з `pxf new` створюється `dist/index.html` і JS-бандл.
- [ ] `--out-dir public_html` перекриває конфіг.
- [ ] Помилка компіляції в коді гри → код `1`, повідомлення Vite видно користувачу.

### 5.4. `pxf generate scene <name>` (аліас `pxf g s`)

**Опції:** `--ticker` (додає `isTickerOn: true`, `gameLoop`, `play`, поле `state`),
`--keyboard` (додає `upHandler`/`downHandler`/`leftHandler`/`rightHandler`),
`--start` (робить сцену стартовою), `--dir <path>` (перекриває `scenesDir`), `--force`, `--dry-run`.

**Поведінка:**
1. Створює `<scenesDir>/<kebab>.scene.ts` з класом `<Pascal>Scene`, що має `@sceneContainer({ sceneName, config })`,
   `@Injectable()`, конструктор з `@Inject('AppService')`, методи `loadAssets`, `fillScene`, `startScene`.
2. Редагує `entryModule`:
   - додає `import { <Pascal>Scene } from '<відносний шлях без .ts>'` поруч з іншими імпортами;
   - додає `{ sceneName: '<Pascal>', scene: <Pascal>Scene }` у масив `sceneMapper` аргументу `@PxModule(...)`;
   - якщо `sceneMapper` — ідентифікатор константного масиву, оголошеного **в тому ж файлі**, — дописує в
     цей масив;
   - з `--start` — замінює значення `startScene`.
3. Решта форматування файлу модуля зберігається.

**Помилки й крайні випадки:**

| Ситуація | Поведінка |
|---|---|
| Файл сцени вже існує | помилка; з `--force` — перезаписати файл (модуль не дублювати) |
| `sceneName` уже є в `sceneMapper` | помилка, нічого не змінюється |
| `@PxModule` не знайдено в `entryModule` | файл сцени створюється, модуль не змінюється, попередження з інструкцією |
| `sceneMapper` імпортовано з іншого файлу / є виразом | те саме: попередження з інструкцією |

**Критерії приймання:**
- [ ] У свіжому проєкті `pxf g scene Level --ticker` → створено файл, `sceneMapper` містить `Level`, `npx tsc --noEmit` без помилок.
- [ ] `pxf g s boss-fight --start` → `BossFightScene`, `startScene: 'BossFight'`; `npm run dev` показує цю сцену.
- [ ] Повторний виклик з тим самим ім'ям → помилка, модуль не змінено (порівняння вмісту до/після).
- [ ] `--dry-run` не змінює жодного файлу.
- [ ] Юніт-тести редактора модуля на фікстурах: інлайн-масив, масив-константа в тому ж файлі, імпортований масив, відсутній `@PxModule`, порожній масив, масив з кінцевою комою.

### 5.5. `pxf generate service <name>` (аліас `pxf g sv`)

**Опції:** `--dir <path>`, `--force`, `--dry-run`.

**Поведінка:**
1. Створює `<servicesDir>/<kebab>.service.ts` з класом `<Pascal>Service` і `@Injectable()`.
2. Додає імпорт і клас у масив `providers` аргументу `@PxModule(...)`; якщо `providers` немає — створює
   властивість `providers: [<Pascal>Service]`.
3. Друкує підказку, як впровадити сервіс: `@Inject('<Pascal>Service') private <camel>: <Pascal>Service`.

**Критерії приймання:**
- [ ] `pxf g service Score` у свіжому проєкті → файл створено, `providers: [ScoreService]` з'явився, `npx tsc --noEmit` без помилок.
- [ ] Сервіс, впроваджений у сцену за підказкою, доступний у рантаймі (`npm run dev`, без помилок у консолі).
- [ ] Повторний виклик → помилка; модуль не змінено.
- [ ] Юніт-тести на фікстурах: `providers` відсутній, порожній, непорожній.

### 5.6. Загальні опції

- [ ] `pxf --version` друкує версію пакета CLI.
- [ ] `pxf --help` і `pxf <command> --help` описують усі опції з цього документа.

## 6. Передумови в core (окремі задачі, до або паралельно з CLI)

| ID | Що | Чому блокує CLI |
|---|---|---|
| P1 | `inversify` і `reflect-metadata` — у `dependencies` core (зараз `inversify` у devDependencies, а `reflect-metadata` лише транзитивно; він peer-залежність Inversify) | Згенерований проєкт не запуститься |
| P2 | Корінь пакета експортує `GameLoader`, `PxModule`, `sceneContainer`, `Injectable`, `Inject`, `AppService`, `IAppService`, типи (`GameScene`, `SceneLoopHandler`, …) | Шаблони імпортують з `@weerly_3/pixi-framework` |
| P3 | Тести core проходять (`npx vitest run`) | Агентам потрібен робочий цикл перевірки |
| P4 | Публікація `2.0.0-alpha.N` у npm з тегом `next` (або `npm link` для локальної перевірки) | `pxf new` має звідки встановити core |

## 7. Розбиття на задачі

```mermaid
flowchart LR
    T1[T1 Каркас пакета] --> T2[T2 dev + build]
    T1 --> T3[T3 Шаблони + new]
    T1 --> T4[T4 Редактор модуля AST]
    T4 --> T5[T5 generate scene]
    T4 --> T6[T6 generate service]
    T2 & T3 & T5 & T6 --> T7[T7 E2E-перевірка + README CLI]
    P1[P1/P2 core] --> T3
```

| ID | Задача | Обсяг |
|---|---|---|
| T1 | Перейменувати пакет, `src/cli/public/`, оновити `tsup.cli.config.ts` і повернути CLI в `tsup.config.ts`, видалити `compile-import.ts`/`validate.ts`/esbuild, `commander` з `--version`/`--help`, завантажувач `pixi-framework.json` (§4.1) і нормалізація імен (§4.2) з юніт-тестами | малий |
| T2 | `pxf dev`, `pxf build` (§5.2, §5.3) | малий |
| T3 | Шаблони і `pxf new` (§5.1) | середній |
| T4 | Бібліотека редагування модуля: `addImport`, `addToArrayProperty`, `setStringProperty`, пошук `@PxModule`, з юніт-тестами на фікстурах | середній |
| T5 | `pxf generate scene` (§5.4) на основі T4 | малий |
| T6 | `pxf generate service` (§5.5) на основі T4 | малий |
| T7 | Скрипт E2E: `new` → `g scene` → `g service` → `tsc` → `build`; README для CLI | малий |

T2, T3, T4 після T1 незалежні — їх можна віддати паралельним агентам в окремих worktree.

## 8. Відкриті питання (вирішує інженер)

| ID | Питання | Пропозиція |
|---|---|---|
| Q1 | AST: `ts-morph` чи чистий TypeScript Compiler API? | `ts-morph`: значно менше коду для вставок зі збереженням форматування; ціна — розмір залежності CLI (не гри) |
| Q2 | Формат `sceneName`: `BossFight`, `boss-fight` чи `Boss Fight`? | `BossFight` |
| Q3 | Чи `pxf new` робить `git init` за замовчуванням? | Так, з `--skip-git` |
| Q4 | Формат модуля CLI: залишити CJS чи перейти на ESM? | Залишити CJS для v1 (менше ризиків із `__dirname` і бінарником) |
| Q5 | Чи потрібна сцена-приклад з керуванням клавіатурою в шаблоні `new`? | Ні, доки не готовий новий `InputService` |
