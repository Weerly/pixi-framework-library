import {ContainerManager} from "../helpers/reflections.ts";
import {Provider} from "../types/di.ts";
import {Token} from "../types/general.ts";
// import AppService from "../core/Application/AppService.ts";


export class InjectorProvider {
    public static setProviders(providers: Provider[]) {
        providers?.forEach(p => {
            ContainerManager.register(p.name, p);
        })
    }

    public static getProvider<T>(token: Token): T {
        return ContainerManager.resolve(token) as T;
    }

    public static setAppService(factory: () => object) {
        ContainerManager.factory('AppService', factory as never);
    }

    public static async removeAppService() {
        await ContainerManager.unregister('AppService');
    }
}