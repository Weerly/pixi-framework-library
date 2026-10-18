import {describe, expect, it, vi} from 'vitest';
import {GameLoader} from './gameLoader';
import {initAppService} from "../core/Application/app-service-wrapper.ts";
import {AppService} from "../core/Application/AppService.ts";
import { InjectorProvider } from './injector.ts';
import {NavigateToScene, SceneMapperModule } from './scene-mapper.ts';
import { Type } from '../types/general';

const DEFAULT_APP_SERVICE = AppService

const getPreparedModuleClass = (module: any) => {
    class TestModule{}
    (TestModule as Type<unknown>).gameModuleContent = module;
    return TestModule;

}

vi.mock('../core/Application/app-service-wrapper.ts', async () => ({
    initAppService: vi.fn()
}));

vi.mock('../src/boot/injector.ts', () => ({
    InjectorProvider: {
        setProviders: vi.fn(),
        getProvider: vi.fn(),
        setAppService: vi.fn(),
    },
}));

vi.mock('../src/boot/scene-mapper', () => ({
    SceneMapperModule: vi.fn(),
    NavigateToScene: vi.fn(),
}));

describe('GameLoader', () => {
    it('throws an error if the module is missing gameModuleContent', async () => {
        class TestModule{};

        await expect(GameLoader(TestModule)).rejects.toThrowError(
            "The provided module is missing 'gameModuleContent'."
        );
    });

    it('initializes the game module with valid properties', async () => {
        class TestModule{};
        const module = {
            gameModuleContent: {
                sceneMapper: [],
                appConfiguration: {},
                startScene: 'StartScene',
                providers: [],
            },
        };
        (TestModule as any).gameModuleContent = module.gameModuleContent;

        await GameLoader(TestModule);

        expect(initializeGameModule).toHaveBeenCalledWith(module.gameModuleContent);
    });

    it('throws an error if a required property is undefined', async () => {
        class TestModule{};
        const module = {
            gameModuleContent: {
                sceneMapper: undefined,
                appConfiguration: {},
                startScene: 'StartScene',
            },
        };
        (TestModule as any).gameModuleContent = module.gameModuleContent;

        await expect(GameLoader(TestModule)).rejects.toThrowError(
            "Scene mapper is undefined in the module."
        );
    });

    it('calls initializeDependencies with correct parameters', async () => {
        class TestModule{};
        const module = {
            gameModuleContent: {
                sceneMapper: [],
                appConfiguration: {},
                startScene: 'StartScene',
                providers: [],
                appService: DEFAULT_APP_SERVICE,
            },
        };
        (TestModule as any).gameModuleContent = module.gameModuleContent;

        await GameLoader(TestModule);

        expect(initAppService).toHaveBeenCalledWith(DEFAULT_APP_SERVICE, {});
        expect(InjectorProvider.setProviders).toHaveBeenCalledWith([]);
        expect(SceneMapperModule).toHaveBeenCalledWith([]);
    });

    it('navigates to the start scene after initialization', async () => {
        // const module = {
        //     gameModuleContent: {
        //         sceneMapper: [],
        //         appConfiguration: {},
        //         startScene: 'StartScene',
        //         providers: [],
        //     },
        // };

        const module = getPreparedModuleClass({
            sceneMapper: [],
            appConfiguration: {},
            startScene: 'StartScene',
            providers: [],
        });

        await GameLoader(module);

        expect(NavigateToScene).toHaveBeenCalledWith('StartScene');
    });
});