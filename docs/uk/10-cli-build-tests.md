# 10. CLI, збірка й тести

[🇬🇧 English version](../en/10-cli-build-tests.md) · [Зміст](../README.md)

**Файли:** `src/cli/**`, `tsup.config.ts`, `tsup.core.config.ts`, `tsup.cli.config.ts`, `tsconfig.json`,
`vitest.config.ts`, `jest.config.ts`, `test/**`, `src/boot/gameLoader.spec.ts`, `public/`, `scripts/`

## CLI (`pxf`) — у розробці

### Що

Node-CLI (`commander`) для запуску ігрового проєкту в dev-режимі та його збірки — аналог `ng serve` /
`ng build`. Назва бінарника в `src/cli/package.json`: `pxf` → `cli/index.cjs`.

| Команда | Дія |
|---|---|
| `dev` | `vite.createServer({ root: cwd, server: { port: 3700, strictPort, open } })`, потім `listen(3700)` |
| `build` | `vite.build({ root: cwd, mode: 'production' })` і виведення назв вихідних файлів |

### Як

```mermaid
sequenceDiagram
    participant U as pxf dev / build
    participant B as bootstrap()
    participant E as esbuild
    participant C as commander
    participant V as Vite

    U->>B: старт
    B->>B: читає ./pixi-framework.json → entryModule
    B->>E: compileAndImport(entryModule): бандл у пам'яті (esm, node18)
    E-->>B: JS-текст → data: URI → import()
    B->>C: CommandRunner(GameModule)
    C->>V: devCommand / buildCommand
```

Очікуваний конфіг проєкту:

```json
// pixi-framework.json
{ "entryModule": "src/game.module.ts" }
```

### Чому

- Сховати налаштування Vite/esbuild за двома командами.
- Імпорт `GameModule` у Node задуманий для **валідації до старту** (`validate.ts`: відсутній `@PxModule`,
  `null` у providers) — зараз закоментовано.

### Нюанси

- Вхідний модуль **виконується в Node**: будь-який браузерний код верхнього рівня (`document`, `window`,
  canvas) зламає `bootstrap()`.
- `GameModule` передається в команди, але не використовується; `validateGameModule` лише логує.
- `configFile` вказує на `../vite/vite.config.js` відносно зібраного CLI, а вихідний конфіг —
  `src/cli/vite.config.ts` (порожній); шлях має відповідати результату збірки.
- `program.name('pxc')` проти бінарника `pxf` — неузгоджені назви.
- `compileAndImport` логує metafile і перші 500 символів бандла (налагоджувальний вивід).
- `esbuild` імпортується, позначений як `external`, але не оголошений у залежностях.

## Збірка (tsup)

| Скрипт | Конфіг | Входи | Вихід |
|---|---|---|---|
| `npm run build` | `tsup.config.ts` | CLI (`cjs`) + `src/boot`, `src/helpers`, `src/types`, `src/vite` (`cjs`+`esm`, `.d.ts`) | `dev_dist/`, `dev_dist/cli` |
| `npm run build:core` | `tsup.core.config.ts` | `src/boot`, `src/helpers`, `src/types`, `src/core` | `dist/` |
| `npm run build:cli` | `tsup.cli.config.ts` | `src/cli` (`cjs`) | `cli_dist/` |
| `npm run npm:link` | — | збірка в `dev_dist`, install, `npm link` | локальне тестування в ігровому проєкті |

`public/package.json` + `README.md` + `logo.png` копіюються у вихідну папку (`publicDir: true`) і стають
маніфестом опублікованого пакета.

Головне в `tsconfig.json`: `experimentalDecorators`, `emitDecoratorMetadata` (потрібні для декораторів та
Inversify), `allowImportingTsExtensions` (імпорти з `.ts`), `noEmit` (емітить tsup), `strict`.

**Нюанси:** `tsup.config.ts` містить неіснуючий `src/vite` і не містить `src/core` (його все одно включено
в бандл через імпорти з `boot`). Кореневий `package.json` використовує Jest для `npm test`, а
`public/package.json` — Vitest.

## Тести

| Раннер | Конфіг | Примітки |
|---|---|---|
| Vitest | `vitest.config.ts` (`environment: node`, `globals`, alias `jest → vitest`) | Частина спеків імпортує `vitest`, інші спираються на глобальні змінні |
| Jest | `jest.config.ts` (`ts-jest`, покриття v8) | `npm test` |

Спек-файли в `test/` покривають: `application`, `decorators`, `metadata-provider`, `AnimationBuilder`,
`FadeInBlackAnimationBuilder`, `ContainerManager`, `GameMediator`, `InjectorProvider`, `ModuleWrapper`,
`SceneMapperModule`, `SceneWrapper`, а також `gameLoader_old.spec.ts` і `src/boot/gameLoader.spec.ts`.

**Чому** переважно юніт-тести з `vi.mock`: кожен блок спілкується з Pixi/DOM/Inversify через невеликий
фасад (`application()`, `InjectorProvider`, `ContainerManager`), тож ці фасади — природні точки для моків.

**Нюанси:** `src/boot/gameLoader.spec.ts` мокає `'../src/boot/injector.ts'` і `'../src/boot/scene-mapper'`
— шляхи відносно `test/`, а не `src/boot/`, тому моки не застосовуються; також там використано
неоголошений `initializeGameModule`. `test/test-SceneWrapper.spec.ts` імпортує з некоректного абсолютного
шляху (`..//mnt/data/pixi_extracted/boot/scene-loader`). Спеки, що імпортують `vitest`, падатимуть під
`npm test` (Jest).
