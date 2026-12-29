import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        globals: true,
        environment: "node",
        alias: {
            jest: "vitest"
        },
        exclude: [
            ...configDefaults.exclude,
            // Старі спеки, що тестують неіснуюче API або мають биті шляхи імпорту/моків.
            // Файли лишаються в репозиторії; їх замінюють спеки в test/unit/.
            "test/test-AnimationBuilder.spec.ts",              // → test/unit/animations.spec.ts
            "test/test-FadeInBlackAnimationBuilder.spec.ts",   // → test/unit/animations.spec.ts
            "test/test-ContainerManager.spec.ts",              // → test/unit/container-manager.spec.ts
            "test/test-GameMediator.spec.ts",                  // → test/unit/game-mediator.spec.ts
            "test/test-ModuleWrapper.spec.ts",                 // → test/unit/game-loader.spec.ts
            "test/gameLoader_old.spec.ts",                     // → test/unit/game-loader.spec.ts
            "src/boot/gameLoader.spec.ts",                     // → test/unit/game-loader.spec.ts
            "test/test-SceneMapperModule.spec.ts",             // → test/unit/scene-mapper.spec.ts
            "test/test-SceneWrapper.spec.ts",                  // → test/unit/scene-loader.spec.ts
            "test/application.spec.ts",                        // → test/unit/application.spec.ts
        ],
    },
});
