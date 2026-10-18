import {sceneContainer, PxModule} from '../src/helpers/decorators.ts';
import {MetadataProvider} from '../src/helpers/metadata-provider.ts';
import {SceneContent, GameModuleContent} from '../src/types/decorators';
import { describe, it, expect, beforeEach } from 'vitest';
import {vi} from "vitest";

vi.mock('../src/helpers/metadata-provider.ts', () => ({
    MetadataProvider: {
        setSceneContent: vi.fn(),
        setGameModuleContent: vi.fn()
    }
}));

describe('sceneContainer', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });
    it('adds default values when properties are missing', () => {
        const args: SceneContent = {} as SceneContent;
        class TargetClass {}

        sceneContainer(args)(TargetClass);

        expect(MetadataProvider.setSceneContent).toHaveBeenCalledWith(TargetClass, {
            isTickerOn: false,
            stateFunction: 'play',
        });
    });

    it('uses provided values when properties are defined', () => {
        const args: SceneContent = { isTickerOn: true, stateFunction: 'pause' } as SceneContent;
        class TargetClass {}

        sceneContainer(args)(TargetClass);

        expect(MetadataProvider.setSceneContent).toHaveBeenCalledWith(TargetClass, args);
    });
});

describe('PxModule', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('assigns game module content to the target class', () => {
        const args: GameModuleContent = { startScene: 'TestModule', appConfiguration: {} } as GameModuleContent;
        const target = class {};

        PxModule(args)(target);

        expect(MetadataProvider.setGameModuleContent).toHaveBeenCalledWith(target, args);
    });

    it('handles empty game module content gracefully', () => {
        const args: GameModuleContent = {} as GameModuleContent;
        const target = class {};

        PxModule(args)(target);

        expect(MetadataProvider.setGameModuleContent).toHaveBeenCalledWith(target, args);
    });
});