import {ApplicationOptions} from "pixi.js";
import {GameScene} from "./scene.types.ts";
import {Provider} from "./di.ts";
import {IAppService, SceneMapper, Type} from "./general.ts";

/**
 * Represents configuration and state information for a scene in an application.
 *
 * @interface SceneContent
 * @property {string} sceneName - The name of the scene.
 * @property {Partial<ApplicationOptions>} config - Configuration options specific to the scene.
 * @property {boolean} [isTickerOn] - Indicates whether the ticker is enabled for the scene. Optional.
 * @property {boolean} [runInnerGameLoop] - Indicates whether the inner game loop is active for the scene. Optional.
 * @property {string} [stateFunction] - The name of the function used for managing the state of the scene. Optional.
 * @property {string} [gameLoopFunction] - The name of the function used for the game loop logic of the scene. Optional.
 */
export interface SceneContent {
    sceneName: string;
    config: Partial<ApplicationOptions>,
    isTickerOn?: boolean,
    runInnerGameLoop?: boolean,
    stateFunction?: string,
    gameLoopFunction?: string,
}


/**
 * Represents the content configuration of a game module.
 *
 * The `GameModuleContent` interface defines the primary structure for
 * setting up a game with its initial scene, application options, and
 * mapping of scenes with their respective handlers.
 *
 * @property startScene - A string identifier for the scene that serves as the entry point of the game.
 * @property appConfiguration - A partial configuration object that defines optional application-level settings.
 * @property sceneMapper - An array of scene mappings linking game scenes to their corresponding logic or handling.
 * @property providers - An optional array of provider definitions that can be used for dependency injection or service management.
 * @property appService - An optional type reference to an application service that can be used for managing application-level operations.
 */
export interface GameModuleContent {
    /**
     * Represents the name of the starting scene in an application or game.
     * This variable is guaranteed to be non-nullable and always contains a valid string.
     */
    startScene: NonNullable<string>;
    /**
     * Represents the configuration settings for the application.
     * Combines non-nullable properties with partial application options, ensuring
     * that at least some properties are defined while others can remain optional.
     * Typically used to store and manage settings or preferences for the application.
     */
    appConfiguration: NonNullable<Partial<ApplicationOptions>>
    /**
     * Represents a non-nullable array of SceneMapper objects, specifically used to manage
     * or map multiple GameScene instances.
     *
     * Each SceneMapper in this array is responsible for handling and mapping specific
     * scenes, ensuring proper functionality and transitions within the context of the
     * application's game scenes.
     */
    sceneMapper: NonNullable<SceneMapper<GameScene>[]>,
    /**
     * An optional array containing provider definitions. Each item in the array must be a non-nullable instance of `Provider`.
     * This variable is used to specify a collection of providers that will be utilized in the relevant context.
     */
    providers?: Array<NonNullable<Provider>>
    /**
     * Represents an optional application service instance.
     *
     * This variable can hold an object that adheres to the `IAppService` interface type.
     * It is used to provide service functionalities to the application.
     *
     * @type {Type<IAppService>|undefined}
     */
    appService?: Type<IAppService>
}