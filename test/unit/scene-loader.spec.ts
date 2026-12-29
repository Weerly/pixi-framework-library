import {beforeEach, describe, expect, it, vi} from 'vitest';
import {SceneLoader} from '../../src/boot/scene-loader.ts';
import {InjectorProvider} from '../../src/boot/injector.ts';
import {AppService} from '../../src/core/Application/AppService.ts';
import {getAppService, initAppService} from '../../src/core/Application/app-service-wrapper.ts';
import {bindSceneEvents, initTicker, reAttachCanvas, setStateFunction} from '../../src/helpers/scene-utilities.ts';
import {application} from '../../src/core/Application/application.ts';
import {SceneContent} from '../../src/types/decorators.ts';
import {GameScene} from '../../src/types/scene.types.ts';
import {IAppService, Type} from '../../src/types/general.ts';

const fakeApp = {name: 'fake-app'};

vi.mock('../../src/core/Application/application.ts', () => ({
    application: vi.fn(() => fakeApp),
}));

vi.mock('../../src/core/Application/app-service-wrapper.ts', () => ({
    initAppService: vi.fn(() => Promise.resolve()),
    getAppService: vi.fn(() => undefined),
}));

vi.mock('../../src/boot/injector.ts', () => ({
    InjectorProvider: {
        getProvider: vi.fn(),
        setProviders: vi.fn(),
    },
}));

vi.mock('../../src/helpers/scene-utilities.ts', () => ({
    bindSceneEvents: vi.fn(),
    initTicker: vi.fn(),
    reAttachCanvas: vi.fn(),
    setStateFunction: vi.fn(),
}));

/** Журнал викликів, щоб перевіряти порядок кроків завантаження сцени. */
let log: string[] = [];

/**
 * Створює клас сцени з заданим sceneContent і методами життєвого циклу, що пишуть у журнал.
 * Кожен крок має await, щоб перевірити, що SceneLoader чекає на попередній крок.
 */
const createScene = (content: Partial<SceneContent> = {}, extra: object = {}): Type<GameScene> => {
    class TestScene implements GameScene {
        async loadAssets() {
            await Promise.resolve();
            log.push('loadAssets');
        }
        async fillScene() {
            await Promise.resolve();
            log.push('fillScene');
        }
        async startScene() {
            await Promise.resolve();
            log.push('startScene');
        }
    }
    Object.assign(TestScene.prototype, extra);
    (TestScene as Type<GameScene>).sceneContent = {sceneName: 'Test', config: {width: 320}, ...content};
    return TestScene;
};

/** Налаштовує InjectorProvider так, щоб він повертав екземпляр сцени, як це робить справжній контейнер. */
const provideInstance = (scene: Type<GameScene>): GameScene => {
    const instance = new scene();
    vi.mocked(InjectorProvider.getProvider).mockReturnValue(instance);
    return instance;
};

describe('SceneLoader', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(getAppService).mockReturnValue(undefined as unknown as Type<IAppService>);
        vi.mocked(InjectorProvider.getProvider).mockReset();
        log = [];
        vi.mocked(initAppService).mockImplementation(async () => {
            log.push('initAppService');
        });
        vi.mocked(reAttachCanvas).mockImplementation(() => {
            log.push('reAttachCanvas');
        });
        vi.mocked(bindSceneEvents).mockImplementation(() => {
            log.push('bindSceneEvents');
        });
    });

    it('runs the scene lifecycle in order: app service, canvas, events, loadAssets, fillScene, startScene', async () => {
        const scene = createScene();
        provideInstance(scene);

        await SceneLoader(scene);

        expect(log).toEqual([
            'initAppService',
            'reAttachCanvas',
            'bindSceneEvents',
            'loadAssets',
            'fillScene',
            'startScene',
        ]);
    });

    it('initializes the default AppService with the scene config when no app service is registered', async () => {
        const scene = createScene({config: {width: 640, height: 480}});
        provideInstance(scene);

        await SceneLoader(scene);

        expect(initAppService).toHaveBeenCalledWith(AppService, {width: 640, height: 480});
    });

    it('reuses the registered app service when there is one', async () => {
        const registered = {initialize: vi.fn()} as unknown as Type<IAppService>;
        vi.mocked(getAppService).mockReturnValue(registered);
        const scene = createScene();
        provideInstance(scene);

        await SceneLoader(scene);

        expect(initAppService).toHaveBeenCalledWith(registered, {width: 320});
    });

    it('resolves the scene instance by class name', async () => {
        const scene = createScene();
        const instance = provideInstance(scene);

        await SceneLoader(scene);

        expect(InjectorProvider.getProvider).toHaveBeenCalledWith(scene.name);
        expect(InjectorProvider.setProviders).not.toHaveBeenCalled();
        expect(bindSceneEvents).toHaveBeenCalledWith(instance);
    });

    it('registers the scene class when it is not in the container yet', async () => {
        const scene = createScene();
        const instance = new scene();
        vi.mocked(InjectorProvider.getProvider)
            .mockReturnValueOnce(undefined)
            .mockReturnValueOnce(instance);

        await SceneLoader(scene);

        expect(InjectorProvider.setProviders).toHaveBeenCalledWith([scene]);
        expect(bindSceneEvents).toHaveBeenCalledWith(instance);
        expect(log).toContain('startScene');
    });

    it('calls setupTicker and skips the built-in ticker when the scene defines setupTicker', async () => {
        const setupTicker = vi.fn();
        const scene = createScene({isTickerOn: true}, {setupTicker});
        provideInstance(scene);

        await SceneLoader(scene);

        expect(setupTicker).toHaveBeenCalledOnce();
        expect(initTicker).not.toHaveBeenCalled();
        expect(setStateFunction).not.toHaveBeenCalled();
    });

    it('starts the built-in ticker and state function when isTickerOn is true', async () => {
        const scene = createScene({isTickerOn: true});
        const instance = provideInstance(scene);

        await SceneLoader(scene);

        expect(application).toHaveBeenCalled();
        expect(initTicker).toHaveBeenCalledWith(fakeApp, scene.sceneContent, instance);
        expect(setStateFunction).toHaveBeenCalledWith(scene.sceneContent, instance);
    });

    it('does not start the ticker when isTickerOn is false', async () => {
        const scene = createScene({isTickerOn: false});
        provideInstance(scene);

        await SceneLoader(scene);

        expect(initTicker).not.toHaveBeenCalled();
        expect(setStateFunction).not.toHaveBeenCalled();
    });

    it('starts the ticker only after startScene has finished', async () => {
        const scene = createScene({isTickerOn: true});
        provideInstance(scene);
        vi.mocked(initTicker).mockImplementation(() => {
            log.push('initTicker');
        });

        await SceneLoader(scene);

        expect(log.slice(-2)).toEqual(['startScene', 'initTicker']);
    });

    it('rejects and stops the lifecycle when a lifecycle step fails', async () => {
        const scene = createScene({}, {
            loadAssets: () => Promise.reject(new Error('asset failed')),
        });
        provideInstance(scene);

        await expect(SceneLoader(scene)).rejects.toThrow('asset failed');
        expect(log).not.toContain('fillScene');
        expect(log).not.toContain('startScene');
    });
});
