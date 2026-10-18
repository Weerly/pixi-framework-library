import {application, initApplication} from "./application.ts";
import {InjectorProvider} from "../../boot/injector.ts";
import {IAppService, Type} from "../../types/general.ts";
import {ApplicationOptions} from "pixi.js";

/**
 * A wrapper instance of AppService that provides an abstraction layer
 * to interact with application services. It simplifies access and management of
 * underlying service operations, potentially including configuration,
 * lifecycle management, logging, and error handling.
 *
 * @type {AppServiceWrapper}
 */
let appServiceWrapper: AppServiceWrapper;

/**
 * AppServiceWrapper class is a utility for managing the lifecycle and registration
 * of an application service (AppService) within a dependency injection system.
 * It provides functionality to register, unregister, and initialize the service
 * while maintaining the overall application configuration.
 */
class AppServiceWrapper {
    /**
     * Retrieves an instance of the application service.
     *
     * @return {Type<IAppService>} The application service instance.
     */
    public get AppService(): Type<IAppService> {
        return InjectorProvider.getProvider('AppService');
    }

    /**
     * Initializes the application service by unregistering the current service injector,
     * initializing the application with the provided configuration, and registering
     * the new application service injector.
     *
     * @param {Type<IAppService>} appService - The application service class to be initialized and registered.
     * @param {Partial<ApplicationOptions>} config - Partial configuration options for initializing the application.
     * @return {Promise<void>} A promise that resolves when the initialization and registration are complete.
     */
    public async initAppService(appService: Type<IAppService>, config: Partial<ApplicationOptions>): Promise<void> {
        const self = await this.unRegisterAppServiceInjector();
        (await self.initializeApplication(config)).registerAppServiceInjector(appService);
    }

    /**
     * Initializes the application with the provided configuration options.
     *
     * @param {Partial<ApplicationOptions>} config - A partial set of application configuration options.
     * @return {Promise<AppServiceWrapper>} A promise that resolves to the current application service wrapper instance.
     */
    private async initializeApplication(config: Partial<ApplicationOptions>): Promise<AppServiceWrapper> {
        await initApplication(config);
        return this;
    }

    /**
     * Registers the application service injector.
     *
     * This method initializes and registers the application service, ensuring it
     * is properly instantiated and set within the injector provider.
     *
     * @param {Type<IAppService>} appService - The class or instance of the application service to register.
     * @return {void} This method does not return a value.
     */
    private registerAppServiceInjector(appService: Type<IAppService>): void {
        const initService = (appService: Type<IAppService>) => {
            const service = typeof appService === 'function' ? new appService() : appService;
            service.initialize(application());
            return service;
        }
        InjectorProvider.setAppService(() => initService(appService));
    }


    /**
     * Unregisters the AppService injector by removing the AppService instance
     * from the InjectorProvider if it exists.
     *
     * @return {Promise<AppServiceWrapper>} A promise that resolves to the current instance of AppServiceWrapper.
     */
    private async unRegisterAppServiceInjector(): Promise<AppServiceWrapper> {
        let appInstance = InjectorProvider.getProvider('AppService');
        if (appInstance) {
            await InjectorProvider.removeAppService();
        }
        return this;
    }
}

/**
 * Initializes the application service with the provided configuration.
 *
 * @param {Type<IAppService>} appService - The application service to initialize.
 * @param {Partial<ApplicationOptions>} config - Partial configuration options for the application.
 * @returns {Promise<void>} A promise that resolves when the application service has been successfully initialized.
 */
export const initAppService =
    async (appService: Type<IAppService>, config: Partial<ApplicationOptions>): Promise<void> => {
        appServiceWrapper = new AppServiceWrapper();
        await appServiceWrapper
            .initAppService(appService, config);

    }
/**
 * Retrieves an instance of the IAppService interface.
 *
 * This function returns the IAppService type, utilizing the AppService
 * implementation provided by the appServiceWrapper. It ensures a single,
 * consistent method for accessing the application service within the
 * application context, enabling centralized management and dependency
 * injection of the service.
 *
 * @function getAppService
 * @returns {Type<IAppService>} An instance of the IAppService type.
 */
export const getAppService: () => Type<IAppService> = () => appServiceWrapper.AppService;