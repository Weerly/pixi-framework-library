import {Type} from "../../types/general.ts";
// import {MetadataProvider} from "../../helpers/metadata-provider.ts";

export function validateGameModule(module: Type<any>) {
    console.log(module);
    // const content = MetadataProvider.getGameModuleContent(module);
    // if (!content) {
    //     throw new Error('Missing @PxModule metadata');
    // }
    //
    // if (content.providers?.some(p => p == null)) {
    //     throw new Error('Null/undefined in providers');
    // }
}
