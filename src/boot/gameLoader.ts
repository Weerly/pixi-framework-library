import {NavigateToScene, SceneMapperModule} from "./scene-mapper";
import {InjectorProvider} from "./injector.ts";
import {GameModuleContent} from "../types/decorators.ts";
import {SceneMapper, Type} from "../types/general.ts";
import {AppService} from "../core/Application/AppService.ts";
import {initAppService} from "../core/Application/app-service-wrapper.ts";
import {GameScene} from "../types/scene.types.ts";

const DEFAULT_APP_SERVICE = AppService;
type MainModuleProperties =  Pick<GameModuleContent, "sceneMapper" | "appConfiguration" | "startScene">


/**
 * The `ModuleWrapper` class provides a wrapper around a module and offers access to its properties.
 *
 * @template M The type of the module being wrapped.
 */
class ModuleWrapper <M>{
    private readonly properties: GameModuleContent;
    constructor(module: Type<M>) {
        this.properties = <GameModuleContent>module.gameModuleContent;
    }

    /**
     * Retrieves the properties associated with the module.
     *
     * @return {GameModuleContent} The properties of the module.
     */
    get ModuleProperties(): GameModuleContent {
        return this.properties
    }
}

/**
 * Sets up the SceneMapperModule.
 * @param {SceneMapper<GameScene>[]} sceneMapper - The scene mapper array to configure.
 */
function initializeSceneMapper(sceneMapper: SceneMapper<GameScene>[]): void {
    new SceneMapperModule(sceneMapper);
}

/**
 * Validates that a module property is not undefined.
 * @param property - The property to validate.
 * @param propertyName - The name of the property for meaningful error messages.
 * @throws {Error} Throws an error if the property is undefined.
 */
function validateModuleProperty<T>(property: T | undefined, propertyName: string): void {
    if (!property) {
        throw new Error(`${propertyName} is undefined in the module.`);
    }
}

/**
 * Validates required properties of a module.
 * @param {GameModuleContent} moduleProperties - The properties to validate.
 * @throws {Error} Throws an error if any required property is undefined.
 */
function validateModuleProperties({
                                        sceneMapper,
                                        appConfiguration,
                                        startScene
                                    }: MainModuleProperties): void {
    validateModuleProperty(sceneMapper, "Scene mapper");
    validateModuleProperty(appConfiguration, "App configuration");
    validateModuleProperty(startScene, "Start scene");
}


/**
 * Initializes the module and all its services, scenes, and providers.
 * @param {GameModuleContent} moduleProperties - The properties of the game module.
 * @returns {Promise<void>}
 */
async function initializeGameModule(moduleProperties: GameModuleContent): Promise<void> {
    const {
        appService = DEFAULT_APP_SERVICE,
        appConfiguration,
        providers = [],
        sceneMapper,
        startScene
    } = moduleProperties;


    validateModuleProperties({sceneMapper, appConfiguration, startScene});
    await initializeDependencies({ appService, appConfiguration, providers, sceneMapper });
    NavigateToScene(startScene);
}

/**
 * Handles initialization of app service, providers, and scene mapper.
 * @param {{ appService: Type<IAppService>, appConfiguration: Partial<ApplicationOptions>, providers: Provider[], sceneMapper: SceneMapper<GameScene>[] }} options - Initialization options.
 */
async function initializeDependencies({
                                          appService,
                                          appConfiguration,
                                          providers,
                                          sceneMapper
                                      }: Required<Omit<GameModuleContent,  'startScene'>>): Promise<void> {
    await initAppService(appService, appConfiguration);
    InjectorProvider.setProviders(providers);
    initializeSceneMapper(sceneMapper);
}



/**
 * Asynchronously loads a game module and initializes its components.
 *
 * @param {Type<M>} module - The game module to be loaded. This module is expected to contain
 *                           properties and methods necessary for game setup and initialization.
 * @return {Promise<void>} A promise that resolves once the game module and its components
 *                         have been successfully initialized.
 */
export async function GameLoader<M>(module: Type<M>): Promise<void> {
    const moduleProperties = new ModuleWrapper(module).ModuleProperties;
    if (!module.gameModuleContent) {
        throw new Error("The provided module is missing 'gameModuleContent'.");
    }

    await initializeGameModule(moduleProperties);

}