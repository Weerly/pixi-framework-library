import {describe, it, vi, expect, beforeEach} from 'vitest';

import {GameScene} from "../src/types/scene.types";
import {Application, Renderer} from 'pixi.js';


vi.mock('../src/boot/application.ts', async () => {
    return {
        initApplication: vi.fn(async () => Promise.resolve({})),
    };

});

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

vi.mock('pixi.js', () => {
    const actual = vi.importActual('pixi.js');
    return {
        ...actual,
        Application: vi.fn(() => {
            // Мок-додаток PIXI
            return {
                canvas: { id: 'canvas' },
                init: vi.fn(),
                // view: document.createElement('canvas'),
                renderer: {
                    // Емулюємо CanvasRenderer
                    type: 'CanvasRenderer',
                },
                stage: {
                    addChild: vi.fn(),
                },
                ticker: {
                    add: vi.fn(),
                },
            };
        }),
    };
});

import {GameLoader, initApplication, NavigateToScene, SceneMapperModule} from '../src';
import {InjectorProvider} from '../src/boot/injector';


describe('GameLoader', () => {

    class ProviderMock {
    }

    class MainScene implements GameScene {
        public app!: Application<Renderer>;
        async loadAssets(): Promise<void> {
            throw new Error('Method not implemented.');
        }
        async fillScene(): Promise<void> {
            throw new Error('Method not implemented.');
        }
        async startScene(): Promise<void> {
            throw new Error('Method not implemented.');
        }
}

    const mockContent = {
        appConfiguration: { width: 800, height: 600 },
        providers: [ProviderMock],
        sceneMapper: { Main: MainScene, scene: 'Main' },
        startScene: 'Main',
    };

    class TestModule {}
    (TestModule as any).gameModuleContent = mockContent;

    beforeEach(() => {
        vi.restoreAllMocks();
        vi.clearAllMocks();
        Object.defineProperty(global, 'document', {
            value: {
                createElement: (tagName: string) => {
                    return {
                        tagName: tagName.toUpperCase(),
                        getContext: vi.fn(), // Мок для canvas.getContext()
                    };
                },
            },
            configurable: true,
            writable: true,
        });

    });

    afterEach(() => {
        delete (global as any).document;
    });


    it('calls all internal systems with correct values', async () => {
        await GameLoader(TestModule);

        // expect(initApplication).toHaveBeenCalledWith(mockContent.appConfiguration);
        expect(InjectorProvider.setProviders).toHaveBeenCalledWith(mockContent.providers);
        expect(SceneMapperModule).toHaveBeenCalledWith(mockContent.sceneMapper);
        expect(NavigateToScene).toHaveBeenCalledWith(mockContent.startScene);
    });

    it('correctly mocks initApplication', async () => {
        expect(initApplication).toBeDefined();
        expect(vi.isMockFunction(initApplication)).toBeTruthy();
        await initApplication({}); // Виклик моку не викликає помилок
        expect(initApplication).toHaveBeenCalledTimes(1);

    });


    it('throws if gameModuleContent is missing', async () => {
        class EmptyModule {
        }

        (EmptyModule as any).gameModuleContent = undefined;

        // Silence console.error
        const originalError = console.error;
        console.error = () => {
        };

        await expect(GameLoader(EmptyModule)).rejects.toThrow();

        console.error = originalError;
    });
    it('handles missing appConfiguration gracefully', async () => {
        const incompleteContent = {
            appConfiguration: undefined,
            providers: [ProviderMock],
            sceneMapper: {Main: MainScene, scene: 'Main'},
            startScene: 'Main',
        };

        class IncompleteModule {
        }

        (IncompleteModule as any).gameModuleContent = incompleteContent;

        await GameLoader(IncompleteModule);

        expect(initApplication).toHaveBeenCalledWith(undefined);
        expect(InjectorProvider.setProviders).toHaveBeenCalledWith(incompleteContent.providers);
        expect(SceneMapperModule).toHaveBeenCalledWith(incompleteContent.sceneMapper);
        expect(NavigateToScene).toHaveBeenCalledWith(incompleteContent.startScene);
    });

    it('handles missing providers gracefully', async () => {
        const incompleteContent = {
            appConfiguration: {width: 800, height: 600},
            providers: undefined,
            sceneMapper: {Main: MainScene, scene: 'Main'},
            startScene: 'Main',
        };

        class IncompleteModule {
        }

        (IncompleteModule as any).gameModuleContent = incompleteContent;

        await GameLoader(IncompleteModule);

        expect(initApplication).toHaveBeenCalledWith(incompleteContent.appConfiguration);
        expect(InjectorProvider.setProviders).toHaveBeenCalledWith(undefined);
        expect(SceneMapperModule).toHaveBeenCalledWith(incompleteContent.sceneMapper);
        expect(NavigateToScene).toHaveBeenCalledWith(incompleteContent.startScene);
    });

    it('handles missing sceneMapper gracefully', async () => {
        const incompleteContent = {
            appConfiguration: { width: 800, height: 600 },
            providers: [ProviderMock],
            sceneMapper: undefined,
            startScene: 'Main',
        };

        class IncompleteModule {}
        (IncompleteModule as any).gameModuleContent = incompleteContent;

        await GameLoader(IncompleteModule);

        expect(initApplication).toHaveBeenCalledWith(incompleteContent.appConfiguration);
        expect(InjectorProvider.setProviders).toHaveBeenCalledWith(incompleteContent.providers);
        expect(SceneMapperModule).toHaveBeenCalledWith(undefined);
        expect(NavigateToScene).toHaveBeenCalledWith(incompleteContent.startScene);
    });

    it('handles missing startScene gracefully', async () => {
        const incompleteContent = {
            appConfiguration: { width: 800, height: 600 },
            providers: [ProviderMock],
            sceneMapper: { Main: MainScene, scene: 'Main' },
            startScene: undefined,
        };

        class IncompleteModule {}
        (IncompleteModule as any).gameModuleContent = incompleteContent;

        await GameLoader(IncompleteModule);

        expect(initApplication).toHaveBeenCalledWith(incompleteContent.appConfiguration);
        expect(InjectorProvider.setProviders).toHaveBeenCalledWith(incompleteContent.providers);
        expect(SceneMapperModule).toHaveBeenCalledWith(incompleteContent.sceneMapper);
        expect(NavigateToScene).toHaveBeenCalledWith(incompleteContent.startScene);
    });
});