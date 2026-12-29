import { createServer } from 'vite';
import path from 'path';
// import { validateGameModule } from './validate';
// import config from 'pixi-framework.json';
// const config = JSON.parse(
//     require('fs').readFileSync(path.resolve(process.cwd(), 'pixi-framework.json'), 'utf-8')
// );
// const { GameModule } = await import(path.resolve(process.cwd(), config.entryModule));

export async function devCommand(GameModule: any) {
    try {
        // validateGameModule(GameModule);

        const server = await createServer({
            root: process.cwd(),
            configFile: path.resolve(__dirname, '../vite/vite.config.js'),
            server: {
                port: 3700,
                strictPort: true,
                open: true,
            },

        });

        await server.listen(3700);
        // server.printUrls();
    } catch (err: unknown) {
        const errorMessage = err instanceof Error ? err.message : String(err);
        console.error('[Pixi CLI] ❌ Fatal error:', errorMessage);
        process.exit(1);
    }
}