import {describe, expect, it} from 'vitest';
import {MetadataProvider} from '../../src/helpers/metadata-provider.ts';
import {GameModuleContent, SceneContent} from '../../src/types/decorators.ts';
import {Type} from '../../src/types/general.ts';

describe('MetadataProvider', () => {
    describe('setSceneContent', () => {
        it('defines a static sceneContent property on the class', () => {
            class Scene {}
            const content = {sceneName: 'Menu', config: {}} as SceneContent;

            MetadataProvider.setSceneContent(Scene, content);

            expect((Scene as Type<Scene>).sceneContent).toBe(content);
        });

        it('keeps sceneContent writable', () => {
            class Scene {}
            const replacement = {sceneName: 'Other', config: {}} as SceneContent;
            MetadataProvider.setSceneContent(Scene, {sceneName: 'Menu', config: {}});

            (Scene as Type<Scene>).sceneContent = replacement;

            expect((Scene as Type<Scene>).sceneContent).toBe(replacement);
        });
    });

    describe('setGameModuleContent', () => {
        it('defines a static gameModuleContent property on the class', () => {
            class Module {}
            const content = {startScene: 'Menu', appConfiguration: {}, sceneMapper: []} as GameModuleContent;

            MetadataProvider.setGameModuleContent(Module, content);

            expect((Module as Type<Module>).gameModuleContent).toBe(content);
        });

        it('keeps gameModuleContent writable', () => {
            class Module {}
            const replacement = {startScene: 'Other', appConfiguration: {}, sceneMapper: []} as GameModuleContent;
            MetadataProvider.setGameModuleContent(Module, {startScene: 'Menu', appConfiguration: {}, sceneMapper: []});

            (Module as Type<Module>).gameModuleContent = replacement;

            expect((Module as Type<Module>).gameModuleContent).toBe(replacement);
        });
    });

    describe('setBlockedKeyValueContent', () => {
        it('defines a static property with the given key and value', () => {
            class Target {}

            MetadataProvider.setBlockedKeyValueContent(Target, 'value', 'blocked');

            expect((Target as unknown as Record<string, unknown>).blocked).toBe('value');
        });

        it('makes the property read-only', () => {
            class Target {}
            MetadataProvider.setBlockedKeyValueContent(Target, 'value', 'blocked');

            expect(() => {
                (Target as unknown as Record<string, unknown>).blocked = 'changed';
            }).toThrow(TypeError);
            expect((Target as unknown as Record<string, unknown>).blocked).toBe('value');
        });
    });
});
