import {beforeEach, describe, expect, it, vi} from 'vitest';
import {GameLoader} from '../../src/boot/gameLoader.ts';
import {NavigateToScene, SceneMapperModule} from '../../src/boot/scene-mapper.ts';
import {InjectorProvider} from '../../src/boot/injector.ts';
import {initAppService} from '../../src/core/Application/app-service-wrapper.ts';
import {AppService} from '../../src/core/Application/AppService.ts';
import {GameModuleContent} from '../../src/types/decorators.ts';
import {GameScene} from '../../src/types/scene.types.ts';
import {Type} from '../../src/types/general.ts';

vi.mock('../../src/boot/scene-mapper.ts', () => ({
    SceneMapperModule: vi.fn(),
    NavigateToScene: vi.fn(),
}));

vi.mock('../../src/boot/injector.ts', () => ({
    InjectorProvider: {
        setProviders: vi.fn(),
    },
}));

vi.mock('../../src/core/Application/app-service-wrapper.ts', () => ({
    initAppService: vi.fn(() => Promise.resolve()),
}));

class StartScene implements GameScene {
    async loadAssets() {}
    async fillScene() {}
    async startScene() {}
}

/** Повертає валідний вміст модуля; окремі поля можна перевизначити. */
const moduleContent = (overrides: Partial<GameModuleContent> = {}): GameModuleContent => ({
    startScene: 'Start',
    appConfiguration: {width: 800, height: 600},
    sceneMapper: [{sceneName: 'Start', scene: StartScene}],
    ...overrides,
});

/** Створює клас модуля так само, як це робить декоратор @PxModule. */
const createModule = (content: GameModuleContent | undefined): Type<unknown> => {
    class TestModule {}
    (TestModule as Type<unknown>).gameModuleContent = content;
    return TestModule;
};

describe('GameLoader', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('rejects when the module has no gameModuleContent', async () => {
        class PlainModule {}

        await expect(GameLoader(PlainModule)).rejects.toThrow("The provided module is missing 'gameModuleContent'.");
        expect(initAppService).not.toHaveBeenCalled();
    });

    it.each([
        ['sceneMapper', 'Scene mapper is undefined in the module.'],
        ['appConfiguration', 'App configuration is undefined in the module.'],
        ['startScene', 'Start scene is undefined in the module.'],
    ] as const)('rejects when %s is missing and initializes nothing', async (property, message) => {
        const module = createModule(moduleContent({[property]: undefined}));

        await expect(GameLoader(module)).rejects.toThrow(message);
        expect(initAppService).not.toHaveBeenCalled();
        expect(InjectorProvider.setProviders).not.toHaveBeenCalled();
        expect(SceneMapperModule).not.toHaveBeenCalled();
        expect(NavigateToScene).not.toHaveBeenCalled();
    });

    it('initializes the default AppService with appConfiguration', async () => {
        await GameLoader(createModule(moduleContent()));

        expect(initAppService).toHaveBeenCalledWith(AppService, {width: 800, height: 600});
    });

    it('initializes a custom appService when the module provides one', async () => {
        class CustomAppService extends AppService {}

        await GameLoader(createModule(moduleContent({appService: CustomAppService})));

        expect(initAppService).toHaveBeenCalledWith(CustomAppService, {width: 800, height: 600});
    });

    it('registers the module providers', async () => {
        class ServiceA {}
        class ServiceB {}

        await GameLoader(createModule(moduleContent({providers: [ServiceA, ServiceB]})));

        expect(InjectorProvider.setProviders).toHaveBeenCalledWith([ServiceA, ServiceB]);
    });

    it('registers an empty provider list when providers are omitted', async () => {
        await GameLoader(createModule(moduleContent()));

        expect(InjectorProvider.setProviders).toHaveBeenCalledWith([]);
    });

    it('creates the SceneMapperModule with the module scene map', async () => {
        const content = moduleContent();

        await GameLoader(createModule(content));

        expect(SceneMapperModule).toHaveBeenCalledOnce();
        expect(SceneMapperModule).toHaveBeenCalledWith(content.sceneMapper);
    });

    it('navigates to startScene after the app service, providers and scene map are ready', async () => {
        await GameLoader(createModule(moduleContent()));

        expect(NavigateToScene).toHaveBeenCalledOnce();
        expect(NavigateToScene).toHaveBeenCalledWith('Start');

        const order = (fn: unknown) => vi.mocked(fn as () => void).mock.invocationCallOrder[0];
        expect(order(initAppService)).toBeLessThan(order(InjectorProvider.setProviders));
        expect(order(InjectorProvider.setProviders)).toBeLessThan(order(SceneMapperModule));
        expect(order(SceneMapperModule)).toBeLessThan(order(NavigateToScene));
    });

    it('waits for initAppService before registering providers', async () => {
        let resolveInit!: () => void;
        vi.mocked(initAppService).mockReturnValueOnce(new Promise<void>(resolve => {
            resolveInit = resolve;
        }));

        const loading = GameLoader(createModule(moduleContent()));
        await Promise.resolve();

        expect(InjectorProvider.setProviders).not.toHaveBeenCalled();

        resolveInit();
        await loading;

        expect(InjectorProvider.setProviders).toHaveBeenCalled();
    });
});
