import {build} from 'vite';
import path from 'path';
// import { validateGameModule } from './validate';
// import config from 'pixi-framework.json';
// const config = JSON.parse(
//     require('fs').readFileSync(path.resolve(process.cwd(), 'pixi-framework.json'), 'utf-8')
// );
// // const { GameModule } = await import(path.resolve(process.cwd(), config.entryModule));
// async function bootstrap() {
//     return await import(path.resolve(process.cwd(), config.entryModule));
//     // ... далі ініціалізація
// }
// let { GameModule } = null

// bootstrap().then(module =>  = module);

export async function buildCommand(GameModule: any) {
    try {

        const result = await build({
            root: process.cwd(),
            configFile: path.resolve(__dirname, '../vite/vite.config.js'),
            mode: 'production',
        });

        console.log('\x1b[32m✔ Game built successfully.\x1b[0m');

        if (Array.isArray(result)) {
            result.forEach(output => {
                console.log('  → Output dir:', output.output?.[0]?.fileName);
            });
        }
    } catch (err: any) {
        console.error('[Pixi CLI] ❌ Fatal error:', err.message);
        process.exit(1);
    }
}