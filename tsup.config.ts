import { defineConfig } from "tsup";

export default defineConfig([
    // TODO: тимчасово вимкнено, доки src/cli не закомічено — повернути разом із CLI
    // {
    //     entry: ["src/cli"],
    //     format: ["cjs"], // 👈 тільки CommonJS для CLI
    //     outDir: "dev_dist/cli",
    //     clean: true,
    //     publicDir: true,
    //     external: [
    //         "lightningcss",           // ← основна причина
    //         "vite",                   // теж можна винести, якщо хочеш "runtime require"
    //         "fsevents",               // (якщо виникне ще)
    //         "esbuild"
    //     ]
    // },
    {
    entry: ["src/boot", "src/helpers", "src/types", "src/vite"],
    clean: true,
    format: ["cjs", "esm"],
    outDir: "./dev_dist",
    dts: true,
    publicDir: true,
    external: [
        "lightningcss",           // ← основна причина
        "vite",                   // теж можна винести, якщо хочеш "runtime require"
        "fsevents",               // (якщо виникне ще)
    ]
}]);
