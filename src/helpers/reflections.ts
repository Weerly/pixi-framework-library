import { Container, inject, injectable, unmanaged } from 'inversify';
import {Token} from "../types/general.ts";

/**
 * A constant variable representing an injectable entity.
 *
 * Typically used in dependency injection contexts to mark a class, function,
 * or value as eligible for injection into other components or services.
 *
 * This variable can be utilized in frameworks or systems that support
 * dependency injection patterns to promote modularization and decoupling
 * of dependencies.
 */
export const Injectable = injectable;
/**
 * Inject is a dependency injection utility that provides a mechanism
 * to dynamically resolve and supply the required dependencies for a given
 * module, service, or function. It helps decouple components and promotes
 * better code modularity and testability by enabling flexibility in how
 * dependencies are managed and replaced, particularly in different
 * environments or contexts (e.g., testing vs production).
 *
 * It is typically used in frameworks and applications to achieve
 * inversion of control and manage lifecycle events for injected
 * dependencies.
 */
export const Inject = inject;
/**
 * Represents the unmanaged state or entity.
 * The `Unmanaged` variable refers to an object, value, or process
 * that is not actively managed, controlled, or monitored.
 *
 * It is typically used in scenarios where explicit management
 * of resources, memory, or external dependencies is not performed.
 */
export const Unmanaged = unmanaged;


export class ContainerManager {
    /**
     * Represents an instance of the Container class.
     *
     * This variable is used to manage and encapsulate a set of related objects
     * or components. It typically provides functionality for storing, retrieving,
     * and managing dependencies or other related operations within the application.
     *
     * The `_container` variable serves as an essential component for maintaining
     * organized and modular code, promoting dependency injection and loose coupling
     * within the system. The specific behavior and responsibilities of the container
     * are determined by the implementation of the `Container` class.
     */
    private static _container: Container = new Container();

    /**
     * Retrieves the current instance of the container.
     *
     * @return {Container} The current container instance.
     */
    public static get container(): Container {
        return this._container;
    }

    /**
     * Registers a class implementation to a specified identifier in the container.
     *
     * @param {Token} identifier - The unique token or key used to identify the binding in the container.
     * @param {new (...args: any[]) => T} implementation - The class implementation to be bound to the identifier.
     * @return {void} - Does not return a value.
     */
    public static register<T>(identifier: Token, implementation: new (...args: any[]) => T): void {
        this._container.bind<T>(identifier).to(implementation);
    }

    /**
     * Unregisters a token from the container.
     *
     * @param {Token} identifier - The token to be unregistered from the container.
     * @return {Promise<void>} A promise that resolves when the token is successfully unregistered.
     */
    public static async unregister(identifier: Token): Promise<void> {
        await this._container.unbind(identifier);
    }

    /**
     * Associates a factory function with a given identifier in the container.
     *
     * @param {Token} identifier - The unique key or identifier to associate with the factory.
     * @param {() => object} factory - The factory function that creates instances of the type.
     * @return {void} No value is returned by this method.
     */
    public static factory<T>(identifier: Token, factory: () => object): void {
        this._container.bind<T>(identifier).toFactory(factory as never);
    }

    /**
     * Resolves and retrieves an instance of the specified type using the provided identifier.
     *
     * @param {Token} identifier The token used to identify and resolve the instance.
     * @return {T | undefined} The resolved instance of type T if available, or undefined if not found.
     */
    public static resolve<T>(identifier: Token): T | undefined {
        return this._container.get<T>(identifier, {optional: true});
    }
}