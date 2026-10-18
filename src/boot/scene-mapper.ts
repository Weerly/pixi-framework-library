import {GameScene} from "../types/scene.types";
import {SceneLoader} from "./scene-loader";
import {SceneMapper, Type} from "../types/general.ts";
import {EmitListener, GetGameNavigatorMediator} from "./state-mediator.ts";
import {ClearScene} from "../helpers/scene-utilities.ts";



/**
 * Represents the currently active scene in the application.
 *
 * This variable holds the name of the active scene as a string,
 * or null if no scene is currently active.
 */
let currentScene: string | null = null;

/**
 * @function ReloadScene
 *
 * ReloadScene function is used to refresh or reload the current scene in an application.
 * If a current scene is active, it navigates to the same scene again by invoking NavigateToScene.
 * This function ensures that the currentScene variable holds a valid reference before performing navigation.
 */
export const ReloadScene = ()=> {
    if (currentScene) {
        NavigateToScene(currentScene);
    }
}

/**
 * Represents a navigation function that triggers the scene mapper observable with the specified scene name.
 *
 * @function NavigateToScene
 * @param {string} name - The name of the scene to navigate to.
 * @returns {void}
 */
export const NavigateToScene = (name: string): void => {
    currentScene = name;
    GetGameNavigatorMediator.update(name);
}

/**
 * The SceneMapperModule class manages the mapping of game scenes and the dynamic
 * loading and handling of scenes based on incoming events or triggers. It provides
 * functionality to locate, manage, and load game scenes efficiently.
 */
export class SceneMapperModule {
    private sceneMapper: SceneMapper<GameScene>[];

    constructor(sceneMap: SceneMapper<GameScene>[]) {
        this.sceneMapper = sceneMap;
        GetGameNavigatorMediator.register(this.getNavigationListener());
    }

    /**
     * Searches for a scene by its name in the scene mapper and returns the corresponding scene.
     * If the specified scene cannot be found, an error is thrown.
     *
     * @param {string} name - The name of the scene to search for.
     * @return {Type<GameScene>} The scene that matches the given name, if found.
     * @throws {Error} If the scene with the specified name is not found.
     */
    private lookingForScene(name: string): Type<GameScene> {
        const scene = this.sceneMapper
            .find((scene) => scene.sceneName === name);
        if (!scene) {
            throw new Error(`Cannot find scene ${name}`);
        } else {
            return scene.scene;
        }
    }

    /**
     * Navigates to the specified scene by clearing the current scene and loading the new one.
     *
     * @param {string} sceneName - The name of the scene to navigate to.
     * @return {void} This method does not return a value.
     */
    private navigateToScene(sceneName: string): void {
        ClearScene();
        const scene = this.lookingForScene(sceneName);
        SceneLoader(scene).then(() => {});
    }

    /**
     * Retrieves the navigation listener responsible for handling scene navigation.
     *
     * @return {EmitListener<string>} An object containing the `sceneNavigation` method
     * that clears the current scene, looks up the requested scene by name, and
     * loads the identified scene.
     */
    private getNavigationListener(): EmitListener<string> {
        return {
            sceneNavigation: this.navigateToScene.bind(this)
        }
    }
}

