import { defineConfig } from "tsup";

export default defineConfig(
    {
        entry: ["src/cli"],
        format: ["cjs"],
        outDir: "cli_dist",
        clean: true,
        publicDir: true,
        external: [
            "lightningcss",
            "vite",
            "fsevents",
            "esbuild"
        ]
    });
