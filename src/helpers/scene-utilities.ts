import {GameScene, SceneEventHandler, SceneLoopHandler} from "../types/scene.types.ts";
import {application} from "../core/Application/application.ts";
import {onKeyDown} from "./event-wrappers.ts";
import {Application, Ticker} from "pixi.js";
import { SceneContent } from "../types/decorators.ts";

/**
 * Removes the HTML element with the name 'canvas' from the document body if it exists.
 * This method is used to clear the scene by deleting the associated canvas element.
 *
 * @return {void} No return value.
 */
export function ClearScene(): void {
    application().ticker.destroy();
    document.body.children.namedItem('canvas')?.remove();
}

/**
 * Attaches the given canvas element to the document's body.
 *
 * @param {HTMLCanvasElement} canvas - The canvas element to be attached to the document.
 * @return {void} This method does not return a value.
 */
export function attachCanvasToDocument(canvas: HTMLCanvasElement): void {
    document.body.appendChild(canvas);
}

export function reAttachCanvas(): void {
    const app = application();
    attachCanvasToDocument(app.canvas);
}


/**
 * Binds the event handlers to the specified game scene.
 *
 * @param {GameScene} scene - The game scene to which the event handlers will be bound.
 * @return {void} This method does not return a value.
 */
export function bindSceneEvents(scene: GameScene): void {
    SceneEventBinding(scene as unknown as SceneEventHandler);
}

/**
 * Binds the event handlers of the given SceneEventHandler to keyboard events for directional input.
 *
 * @param {SceneEventHandler} scene - The object containing event handler methods for handling directional inputs such as 'up', 'down', 'left', and 'right'.
 *
 * @return {void} This function does not return a value.
 */
export function SceneEventBinding(scene: SceneEventHandler): void {
    if ('upHandler' in scene) {
        try {
            const upHandler = scene.upHandler.bind(scene);
            const downHandler = scene.downHandler.bind(scene);
            const leftHandler = scene.leftHandler.bind(scene);
            const rightHandler = scene.rightHandler.bind(scene);

            document.addEventListener('keydown', (key) => {
                onKeyDown(key, upHandler, downHandler, leftHandler, rightHandler);
            });
        } catch (e) {
            console.error('Error:', e);
        }
    }
}

/**
 * Initializes the ticker for the given scene and instance within the application.
 *
 * This method performs the following actions:
 * - Checks whether a `setup` method is defined in the scene.
 * - If the ticker is enabled and no `setup` method is defined, it tries to add a game loop function
 *   from the instance or scene to the application's ticker.
 * - If a custom game loop function is provided, it will attempt to add it to the ticker.
 * - If the scene implements a default `gameLoop`, it will add it to the ticker's execution.
 * - Updates the scene's `state` if a valid `stateFunction` is defined in the instance.
 *
 * @param {Application} app The application instance managing the game loop and tickers.
 * @param {SceneContent} instance The current scene content instance which holds configuration
 *                                for ticker, game loop, or state function.
 * @param {SceneLoopHandler} scene The scene that may contain custom or default game loop and state logic.
 * @return {void} No value is returned from this method. It modifies the app's ticker and scene configuration directly.
 */
export function initTicker(app: Application, instance: SceneContent, scene: SceneLoopHandler): void
{
    /**
     * If Either custom gameLoop function is presented
     * Or scene is implementing SceneLoopHandler then add one of it to the Ticker.
     * But custom gameLoop function is preferable
     */
    if (instance.gameLoopFunction || scene.gameLoop) {
        const gameLoopFunctionName = instance.gameLoopFunction;
        const gameLoopFunction = scene[gameLoopFunctionName as keyof object] as unknown as (delta: Ticker) => void;

        if (gameLoopFunction || scene.gameLoop) {
            addGameLoopToTicker(app, (gameLoopFunction ?? scene.gameLoop).bind(scene))
        }
    } else {
        throw new Error('gameLoop function is missing')
    }
}

/**
 * Updates the state function of a given scene handler based on the provided instance's state function or a default.
 *
 * @param {SceneContent} instance - The instance containing the state function configuration.
 * @param {SceneLoopHandler} scene - The scene loop handler to set the state function for.
 * @return {void} Does not return a value.
 */
export function setStateFunction(instance: SceneContent, scene: SceneLoopHandler): void {
    const stateFunctionName = instance.stateFunction ?? 'play';
    const stateFunction = scene[stateFunctionName as keyof object] as unknown as (delta: Ticker) => void;

    if (stateFunction) {
        scene.state = stateFunction.bind(scene);
    } else {
        throw new Error('state function is missing')
    }
}

/**
 * Adds a game loop function to the application's ticker, ensuring it is called on each tick of the application.
 *
 * @param {Application} app - The application that contains the ticker to which the game loop will be added.
 * @param {function(delta: Ticker): void} gameLoop - The game loop function to be executed on each tick. Receives the delta time as a parameter.
 * @return {void} This method does not return a value.
 */
function addGameLoopToTicker(app: Application, gameLoop: (delta: Ticker) => void): void {
    app.ticker.add((delta: Ticker) => gameLoop(delta));
}