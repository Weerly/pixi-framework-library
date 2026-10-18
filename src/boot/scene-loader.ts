import {application} from "../core/Application/application.ts";
import {GameScene, SceneLoopHandler} from "../types/scene.types";
import {isSceneSetup} from "../helpers/type-definition.ts";
import {InjectorProvider} from "./injector.ts";
import { SceneContent } from "../types/decorators.ts";
import {IAppService, Type} from "../types/general.ts";
import {AppService} from "../core/Application/AppService.ts";
import {getAppService, initAppService} from "../core/Application/app-service-wrapper.ts";
import {bindSceneEvents, initTicker, reAttachCanvas, setStateFunction} from "../helpers/scene-utilities.ts";


/**
 * A generic class that acts as a wrapper for a scene module and provides access
 * to its content. The class is designed to work with scenes that have specific
 * content defined in their structure.
 *
 * @template M Represents the type of the module being wrapped.
 */
class SceneWrapper <M>{
    /**
     * Represents the current scene or context of the application or game.
     *
     * The `_scene` variable holds a reference to a specific instance of type `M`,
     * which could define the overall state, environment, or layout being managed.
     * It is used to control and manage scene-specific behaviors, configurations,
     * or data within the application or game lifecycle.
     *
     * @type {Type<M>}
     * @private
     */
    private readonly _scene: Type<M>;

    /**
     * Constructor for initializing the class with a given module.
     *
     * @param {Type<M>} module - The module to be assigned to the class instance.
     */
    constructor(module: Type<M>) {
        this._scene = module;
    }

    /**
     * Asynchronously initializes the scene by preparing it, creating an instance,
     * and setting up the scene state with the created instance.
     *
     * @return {Promise<void>} A promise that resolves when the scene initialization is complete.
     */
    public async initializeScene(): Promise<void> {
        await this.PrepareSceneAsync();
        const sceneApp = await this.initializeInstance();
        this.initializeSceneState(sceneApp);

    }

    /**
     * Retrieves the content of the scene.
     *
     * @return {SceneContent} The content of the scene as a SceneContent object.
     */
    private get sceneContent(): SceneContent {
        return this._scene.sceneContent as SceneContent;
    }


    /**
     * Prepares and returns the appropriate application service to be used.
     * The method checks for the existence of a custom app service and defaults to
     * the predefined application service if none is found.
     *
     * @return {Type<IAppService>} The application service to be used.
     */
    private prepareAppService(): Type<IAppService> {
        // const { appService } = this.sceneContent;
        const defaultService = AppService as Type<IAppService>;
        return getAppService() || defaultService;
    }


    /**
     * Prepares the scene asynchronously by initializing the application service
     * and returning the scene content.
     *
     * @return {Promise<SceneContent>} A promise that resolves to the prepared scene content.
     */
    private async PrepareSceneAsync(): Promise<SceneContent> {
        const appService = this.prepareAppService();
        await initAppService(appService, this.sceneContent.config);
        return this.sceneContent;

    }

    /**
     * Encapsulates the logic for initializing the scene state to improve code organization.
     *
     * @param sceneApplication The initialized scene application, cast as a SceneLoopHandler.
     */
    private initializeSceneState(sceneApplication: GameScene): void {
        const hasSetupTicker = isSceneSetup(sceneApplication);
        const loopHandler = sceneApplication as unknown as SceneLoopHandler;

        if (hasSetupTicker) {
            loopHandler.setupTicker?.()
            return;
        }

        if (this.sceneContent.isTickerOn) {
            this._initializeTicker(loopHandler);
        }
    }

    /**
     * Initializes a game scene by creating an instance of the provided scene class, loading its assets,
     * and returning the instance.
     *
     * @return {Promise<GameScene>} A promise that resolves to the initialized game scene instance.
     */
    private async getSceneInstance(): Promise<GameScene> {
        let sceneInstance = InjectorProvider.getProvider(this._scene.name) as GameScene;
        if (!sceneInstance) {
            InjectorProvider.setProviders([this._scene as Type<GameScene>]);
            sceneInstance = InjectorProvider.getProvider(this._scene.name) as GameScene;
        }
        return sceneInstance;
    }

    /**
     * Prepares a game scene instance by retrieving it and binding associated events.
     *
     * @return {Promise<GameScene>} A promise that resolves to the prepared game scene instance.
     */
    private async prepareSceneInstance(): Promise<GameScene> {
        const sceneInstance = await this.getSceneInstance();
        bindSceneEvents(sceneInstance);
        return sceneInstance;
    }

    /**
     * Initializes the lifecycle of a given game scene by loading assets, populating the scene, and starting it.
     *
     * @param {GameScene} sceneInstance - The instance of the game scene to initialize.
     * @return {Promise<void>} A promise that resolves when the scene lifecycle has been successfully initialized.
     */
    private async initializeSceneLifecycle(sceneInstance: GameScene): Promise<void> {
        await sceneInstance.loadAssets();
        await sceneInstance.fillScene();
        await sceneInstance.startScene();
    }



    /**
     * Initializes a game scene instance by re-attaching the canvas, preparing the scene,
     * and initializing its lifecycle.
     *
     * @return {Promise<GameScene>} A promise that resolves to the initialized game scene instance.
     */
    private async initializeInstance(): Promise<GameScene> {
        reAttachCanvas();
        const sceneInstance = await this.prepareSceneInstance();

        await this.initializeSceneLifecycle(sceneInstance);
        return sceneInstance;
    }

    /**
     * Initializes the ticker for the scene using the provided SceneLoopHandler.
     *
     * This method sets up the ticker by initializing it with the application instance,
     * the current scene content, and the given sceneHandler. It also sets a state function
     * for the scene content with the provided sceneHandler.
     *
     * @param {SceneLoopHandler} sceneHandler - The scene loop handler to manage the loop of the scene.
     * @return {void} This method does not return a value.
     */
    private _initializeTicker(sceneHandler: SceneLoopHandler): void {
        const appInstance = application();
        initTicker(appInstance, this.sceneContent, sceneHandler);
        setStateFunction(this.sceneContent, sceneHandler);
    }
}

/**
 * Loads and initializes a game scene.
 *
 * This method runs the provided game scene by creating an application instance,
 * attaching the canvas to the document body, loading required assets, and starting
 * the scene. Additionally, it binds scene events and logs click events on the document.
 *
 * @param {Type<GameScene>} scene - The scene to be loaded and started.
 * @return {Promise<void>} A promise that resolves when the scene has been successfully started.
 */
export async function SceneLoader(scene: Type<GameScene>): Promise<void> {
    const wrapper  = new SceneWrapper(scene);
    await wrapper.initializeScene();
}