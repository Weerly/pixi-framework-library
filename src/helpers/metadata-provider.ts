import {Type} from "../types/general.ts";
import {GameModuleContent, SceneContent} from "../types/decorators.ts";

/**
 * Indicates whether a property is writable or not.
 * It is set to `false`, meaning the property cannot be modified.
 * Typically used to define or enforce immutability in an object.
 * Changing this value is not permitted within the scope of the program.
 */
const NON_WRITABLE_PROPERTY = false;
/**
 * A boolean flag indicating whether a property is writable.
 * Setting this variable to `true` allows modification of the associated property.
 * If set to `false`, the property becomes read-only.
 */
const WRITABLE_PROPERTY = true;

/**
 * A utility class for managing metadata associated with game entities, such as scenes and game modules.
 * This class provides methods to define and set specific properties on given classes related to their metadata.
 */
export class MetadataProvider {
    /**
     * Sets the scene content for the specified class type.
     *
     * @param _class The class type for which the scene content is being set.
     * @param value The scene content to assign to the specified class type.
     * @return void
     */
    public static setSceneContent<T>(_class: Type<T>, value: SceneContent): void {
        this.setProperties(_class, 'sceneContent', value);
    }

    /**
     * Sets the game module content for the specified class.
     *
     * @param {_class} _class - The class for which the game module content is being set.
     * @param {GameModuleContent} value - The game module content to be assigned to the specified class.
     * @return {void} This method does not return a value.
     */
    public static setGameModuleContent<T>(_class: Type<T>, value: GameModuleContent): void {
        this.setProperties(_class, 'gameModuleContent', value);
    }

    /**
     * Sets a blocked key-value pair on a class. The specified property is non-writable,
     * ensuring that its value cannot be modified after being defined.
     *
     * @param _class - The class on which the key-value pair will be set.
     * @param value - The value to assign to the specified property key.
     * @param propertyKey - The key of the property to define on the class.
     * @return void - This method does not return any value.
     */
    public static setBlockedKeyValueContent<T, V>(_class: Type<T>, value: V, propertyKey: string): void {
        Object.defineProperty(_class, propertyKey, {
            value,
            writable: NON_WRITABLE_PROPERTY,
        });
    }

    /**
     * Defines a static property on the specified class with a given value.
     *
     * @param {Type<T>} _class - The class on which the property will be defined.
     * @param {string} propertyKey - The name of the property to define.
     * @param {V} value - The value to assign to the property.
     * @return {void} Returns nothing.
     */
    private static setProperties<T, V>(_class: Type<T>, propertyKey: string, value: V): void {
        Object.defineProperty(_class, propertyKey, {
            value,
            writable: WRITABLE_PROPERTY,
        });
    };
}