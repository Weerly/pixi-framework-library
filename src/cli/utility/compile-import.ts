import { build } from 'esbuild';
import { Buffer } from 'buffer';

export async function compileAndImport(entryTsPath: string): Promise<any> {
    const result = await build({
        entryPoints: [entryTsPath],
        bundle: true,
        write: false,               // 💡 НЕ записуємо на диск
        platform: 'node',
        format: 'esm',
        target: 'node18',
        sourcemap: false,
        logLevel: 'silent',
        metafile: true
    });

    const output = result.outputFiles?.[0];
    console.log(result.metafile?.outputs);


    if (!output) {
        throw new Error('Build output not found');
    }

    const jsCode = output.text;
    console.log(jsCode.slice(0, 500));

    // Конвертуємо JS у base64 + data URI для імпорту
    const base64 = Buffer.from(jsCode).toString('base64');
    const dataUri = `data:application/javascript;base64,${base64}`;

    return await import(dataUri);
}