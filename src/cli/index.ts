#!/usr/bin/env node
import { Command } from 'commander';
import { devCommand } from './commands/dev';
import { buildCommand } from './commands/build';
import path from "path";
import fs from "fs";
import {compileAndImport} from "./utility/compile-import.ts";

async function bootstrap() {
    const config = JSON.parse(
        fs.readFileSync(path.resolve(process.cwd(), 'pixi-framework.json'), 'utf-8')
    );

    const entryPath = path.resolve(process.cwd(), config.entryModule);
    // const entryURL = pathToFileURL(entryPath).href;

    return await compileAndImport(entryPath);
}

bootstrap().then(({ GameModule }) => {
    CommandRunner(GameModule);
})


const CommandRunner = (gameModule: any)=> {
    const program = new Command();

    program.name('pxc').description('Pixi Framework CLI');

    program
        .command('dev')
        .description('Run dev server')
        .action(() => devCommand(gameModule));

    program
        .command('build')
        .description('Build for production')
        .action(() => buildCommand(gameModule));

    program.parse(process.argv);

}