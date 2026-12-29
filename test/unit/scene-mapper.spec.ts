import {beforeEach, describe, expect, it, vi} from 'vitest';
import {GameScene} from '../../src/types/scene.types.ts';
import {SceneMapper} from '../../src/types/general.ts';

vi.mock('../../src/boot/scene-loader.ts', () => ({
    SceneLoader: vi.fn(() => Promise.resolve()),
}));

vi.mock('../../src/helpers/scene-utilities.ts', () => ({
    ClearScene: vi.fn(),
}));

class MenuScene implements GameScene {
    async loadAssets() {}
    async fillScene() {}
    async startScene() {}
}

class LevelScene implements GameScene {
    async loadAssets() {}
    async fillScene() {}
    async startScene() {}
}

const sceneMap: SceneMapper<GameScene>[] = [
    {sceneName: 'Menu', scene: MenuScene},
    {sceneName: 'Level', scene: LevelScene},
];

/**
 * scene-mapper.ts і state-mediator.ts тримають стан на рівні модуля (поточна сцена, глобальний медіатор
 * зі слухачами), тому кожен тест отримує свіжі екземпляри модулів.
 */
const loadModules = async () => {
    vi.resetModules();
    const mapper = await import('../../src/boot/scene-mapper.ts');
    const {SceneLoader} = await import('../../src/boot/scene-loader.ts');
    const {ClearScene} = await import('../../src/helpers/scene-utilities.ts');
    return {...mapper, SceneLoader: vi.mocked(SceneLoader), ClearScene: vi.mocked(ClearScene)};
};

describe('SceneMapperModule + NavigateToScene', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('loads the scene class mapped to the requested name', async () => {
        const {SceneMapperModule, NavigateToScene, SceneLoader} = await loadModules();
        new SceneMapperModule(sceneMap);

        NavigateToScene('Level');

        expect(SceneLoader).toHaveBeenCalledOnce();
        expect(SceneLoader).toHaveBeenCalledWith(LevelScene);
    });

    it('clears the previous scene before loading the next one', async () => {
        const {SceneMapperModule, NavigateToScene, SceneLoader, ClearScene} = await loadModules();
        new SceneMapperModule(sceneMap);

        NavigateToScene('Menu');

        expect(ClearScene).toHaveBeenCalledOnce();
        expect(ClearScene.mock.invocationCallOrder[0])
            .toBeLessThan(SceneLoader.mock.invocationCallOrder[0]);
    });

    it('throws when the scene name is not in the scene map', async () => {
        const {SceneMapperModule, NavigateToScene, SceneLoader} = await loadModules();
        new SceneMapperModule(sceneMap);

        expect(() => NavigateToScene('Missing')).toThrow('Cannot find scene Missing');
        expect(SceneLoader).not.toHaveBeenCalled();
    });

    it('does nothing when no SceneMapperModule is created', async () => {
        const {NavigateToScene, SceneLoader} = await loadModules();

        NavigateToScene('Menu');

        expect(SceneLoader).not.toHaveBeenCalled();
    });
});

describe('ReloadScene', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('navigates to the current scene again', async () => {
        const {SceneMapperModule, NavigateToScene, ReloadScene, SceneLoader} = await loadModules();
        new SceneMapperModule(sceneMap);
        NavigateToScene('Level');

        ReloadScene();

        expect(SceneLoader).toHaveBeenCalledTimes(2);
        expect(SceneLoader).toHaveBeenLastCalledWith(LevelScene);
    });

    it('reloads the most recently requested scene', async () => {
        const {SceneMapperModule, NavigateToScene, ReloadScene, SceneLoader} = await loadModules();
        new SceneMapperModule(sceneMap);
        NavigateToScene('Level');
        NavigateToScene('Menu');

        ReloadScene();

        expect(SceneLoader).toHaveBeenLastCalledWith(MenuScene);
    });

    it('does nothing before the first navigation', async () => {
        const {SceneMapperModule, ReloadScene, SceneLoader, ClearScene} = await loadModules();
        new SceneMapperModule(sceneMap);

        ReloadScene();

        expect(ClearScene).not.toHaveBeenCalled();
        expect(SceneLoader).not.toHaveBeenCalled();
    });
});
