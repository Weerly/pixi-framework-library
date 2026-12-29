# 11. Відомі проблеми та рекомендації

[🇬🇧 English version](../en/11-known-issues.md) · [Зміст](../README.md)

Проблеми, знайдені під час документування коду, впорядковані за впливом. Кожен пункт посилається на блок,
де його описано детально.

## Баги (поведінка відрізняється від задуму)

| # | Проблема | Де | Пропоноване виправлення |
|---|---|---|---|
| 1 | Обробники клавіатури ніколи не спрацьовують: коди `'87'`, `'38'`… порівнюються з `event.key` (`'w'`, `'ArrowUp'`). | `helpers/event-wrappers.ts` · [06](06-ticker-and-input.md) | Використовувати `event.code` з `['KeyW','ArrowUp']` тощо. |
| 2 | Слухачі `keydown` накопичуються при кожному завантаженні сцени й продовжують викликати старі екземпляри. | `helpers/scene-utilities.ts` · [06](06-ticker-and-input.md) | Зберігати слухача й знімати його в `ClearScene()`. |
| 3 | Старий `PIXI.Application` ніколи не знищується (лише його тікер) — витік GPU-пам'яті / WebGL-контекстів під час навігації. | `ClearScene()` · [02](02-application-app-service.md) | `application().destroy({ removeView: true }, { children: true })`. |
| 4 | `FadeInBlackAnimationBuilder` додає новий `Graphics` кожен кадр. | `helpers/animations.ts` · [08](08-assets-animations.md) | Створювати один раз, змінювати `alpha` на кожному тіку. |
| 5 | Помилки завантаження сцени «ковтаються» (`SceneLoader(...).then(() => {})`). | `boot/scene-mapper.ts` · [04](04-navigation.md) | `.catch(console.error)` або проміс/подія завершення навігації. |
| 6 | `isSceneEventHandler` перевіряє неправильні назви властивостей. | `helpers/type-definition.ts` · [06](06-ticker-and-input.md) | Перевіряти `upHandler`, `downHandler`, `leftHandler`, `rightHandler`. |
| 7 | Для записів маніфесту без `loop` об'єкт `points.x` присвоюється в `sprite.x`. | `helpers/sprite-helpers.ts` · [08](08-assets-animations.md) | `points.x.address + (diff ?? 0)` або лише `position`. |

## Обмеження дизайну

| # | Обмеження | Де |
|---|---|---|
| 8 | DI-токени — це імена класів → ламаються при мініфікації / конфліктах назв. | [03](03-dependency-injection.md) |
| 9 | Усі провайдери transient — спільних singleton-сервісів «з коробки» немає. | [03](03-dependency-injection.md) |
| 10 | `appConfiguration` фактично перезаписується `config` першої сцени (без об'єднання). | [01](01-boot-game-loader.md), [05](05-scene-loader.md) |
| 11 | Паралельні навігації не серіалізуються. | [04](04-navigation.md) |
| 12 | Подвійний виклик `GameLoader` реєструє другого слухача навігації. | [04](04-navigation.md) |
| 13 | `inversify` — devDependency, але потрібен у рантаймі. | [03](03-dependency-injection.md) |
| 14 | Декоратори / `Injectable` не реекспортуються з кореня пакета (`src/index.ts` → лише `boot`). | [01](01-boot-game-loader.md) |

## Інструменти

| # | Проблема | Де |
|---|---|---|
| 15 | CLI: неправильний шлях до конфігу Vite, невикористаний `GameModule`, назви `pxc`/`pxf`, налагоджувальні логи, вхідний модуль виконується в Node. | [10](10-cli-build-tests.md) |
| 16 | `tsup.config.ts` посилається на неіснуючий `src/vite`. | [10](10-cli-build-tests.md) |
| 17 | Змішування Jest і Vitest; старі зламані спеки (`gameLoader.spec.ts`, `test-*.spec.ts` з імпортами `..//mnt/data/...`) виключені у `vitest.config.ts` і замінені спеками в `test/unit/`, але досі лежать у репозиторії. | [10](10-cli-build-tests.md) |

## Рекомендовані наступні кроки

1. Виправити #1–#3 — вони впливають на кожну гру, зроблену на фреймворку.
2. Додати в `GameScene` хук `destroy`/`onLeave` і викликати його з `ClearScene()` — це дасть сценам місце,
   щоб відписатися від слухачів, зупинити звуки, звільнити текстури.
3. Дозволити записи `providers` виду `{ provide: Token, useClass, scope: 'singleton' }`.
4. Об'єднувати `appConfiguration` з `sceneContent.config` (`{ ...module, ...scene }`).
5. Експортувати повне публічне API з `src/index.ts` (`PxModule`, `sceneContainer`, `Injectable`, `Inject`,
   `AppService`, `IAppService`, типи).
