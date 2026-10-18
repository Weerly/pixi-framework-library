import {Runner} from "@pixi/runner";
/**
 * An interface representing an update runner.
 *
 * The IUpdateRunner is responsible for defining a contract that includes
 * a mechanism to perform update operations.
 *
 * @interface
 */
interface IUpdateRunner {
    update: Runner<string>;
}

/**
 * A type definition for an EmitListener, which maps specific events (keys) to their corresponding listener functions.
 *
 * @template T Specifies the type of keys the listener will accept. Can be a string, number, or symbol.
 *
 * The listener functions associated with each key are expected to take a single argument, `arg`, of any type.
 * This is commonly used in event-driven architectures where events are emitted and captured by corresponding listeners.
 */
export type EmitListener<T extends string | number | symbol> = Record<T, (arg: any) => void>;

/**
 * Represents an abstract class `stateObservable` which implements the `IUpdateRunner` interface.
 * This class is designed to manage a state change observable and provide a mechanism for
 * running updates. It is abstract and must be extended by a subclass to provide specific
 * implementations.
 *
 * The purpose of this class is to encapsulate the concept of performing updates through a
 * defined runner mechanism. Subclasses are expected to define the behavior of the `update` runner.
 *
 * Members:
 * - `update`: A property representing a `Runner` instance. This property must be initialized
 *   and defined by the subclass. It is expected to manage and perform update actions.
 */
abstract class stateObservable implements IUpdateRunner {
    public update!: Runner;
}

/**
 * An abstract class that serves as a mediator for managing state updates and event emission.
 * The `stateMediator` class provides a foundation for registering listeners and updating state data.
 * Implementations of this class define the specific behavior for state management.
 *
 * @class StateMediator
 * @abstract
 */
abstract class StateMediator {
    /**
     * Constructs an instance of the class with a given update runner.
     *
     * @param {IUpdateRunner} runner - The update runner instance used to manage updates.
     * @return an instance.
     */
    protected constructor(public runner: IUpdateRunner) {}
    /**
     * Registers an event listener to be notified when an event occurs.
     *
     * @param listener - The callback function to be executed when the event is emitted.
     *                   It receives a string parameter containing the event data.
     * @return void
     */
    public abstract register(listener: EmitListener<string>): void
    public abstract update<T>(data: T): void;
}
/**
 * Represents an observable class designed to handle and update game navigation state.
 * Extends the `stateObservable` class, providing specialized functionality for observing
 * and managing state related to scene navigation within a game.
 *
 * This class utilizes the `Runner` mechanism to handle updates about game scene navigation,
 * enabling other components or systems to react to navigation changes efficiently.
 *
 * @extends stateObservable
 */
class gameNavigationObservable extends stateObservable {
    public update: Runner = new Runner('sceneNavigation');
}

/**
 * Represents a mediator for managing game updates and events, extending from stateMediator.
 * The GameMediator facilitates event registration and data updates through a provided update runner.
 *
 * @class
 * @extends StateMediator
 */
export class GameMediator extends StateMediator {
    public constructor(runner: IUpdateRunner) {
        super(runner);
    }

    /**
     * Registers a listener for the update event.
     *
     * @param {EmitListener<string>} listener - The listener to be registered for the update event.
     * @return {void} This method does not return a value.
     */
    public register(listener: EmitListener<string>): void {
        this.runner.update.add(listener);
    }
    public update<T>(data: T): void {
        this.runner.update.emit(data);
    }
}

/**
 * Represents an instance of GameNavigatorMediator, responsible for handling the
 * navigation logic within the game. This variable initializes a mediator object
 * configured with a gameNavigationObservable to facilitate communication between
 * different parts of the application during gameplay navigation.
 *
 * The GetGameNavigatorMediator serves as a central point of control that listens
 * to navigation-related updates and ensures proper interaction flow between
 * components that require game state or navigation synchronization.
 *
 * @type {GameMediator}
 */
export const GetGameNavigatorMediator: GameMediator = new GameMediator(new gameNavigationObservable());