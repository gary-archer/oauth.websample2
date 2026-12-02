import tailwind from '@tailwindcss/postcss';
import cssnano from 'cssnano';
import path from 'node:path';
import {defineConfig, type RolldownOptions} from 'rolldown';
import postcss from 'rollup-plugin-postcss';
import {copyFiles, notifyBrowser} from './plugins.js';

// Set base values and use the watch flag to distinguish between development v production builds
const isDevelopment = process.env.ROLLDOWN_WATCH === 'true';
const outputFolder = 'dist';

// dprint-ignore
const options: RolldownOptions = {

    platform: 'browser',

    // Prevents Rolldown from throwing UNSUPPORTED_FEATURE on .css imports
    moduleTypes: {
        '.css': 'js',
    },

    transform: {
        target: 'es2020',
        define: {
            IS_DEBUG: JSON.stringify(isDevelopment),
        },
    },

    input: 'src/index.ts',
    output: {

        // Output ECMAScript modules
        dir: outputFolder,
        format: 'esm',
        minify: !isDevelopment,

        // Define chunks names for the entry point app chunk, and any initial chunks referenced in index.html
        entryFileNames: 'app.bundle.js',
        chunkFileNames: '[name].bundle.js',
        manualChunks: (id: string) => {

            if (!id.includes('node_modules')) {
                return null;
            }

            return 'vendor';
        },

        // Enable source maps and us correct paths to support debugging
        sourcemap: true,
        sourcemapPathTransform: (relativeSourcePath: string, sourcemapPath: string) => {
            return path.resolve(path.dirname(sourcemapPath), relativeSourcePath);
        },
    },

    watch: {
        clearScreen: false,
    },

    plugins: [

        // Copy these static files to the output folder when a build completes
        copyFiles(outputFolder, [
            'favicon.ico',
            'index.html',
            'spa.config.json',
        ]),

        ...(isDevelopment ? [

            // Build development CSS, and implement live reloading
            postcss({
                extract: 'app.css',
                plugins: [
                    tailwind(),
                ]
            }),
            notifyBrowser(),

        ] : [

            // Minify CSS and JavaScript for release builds
            postcss({
                extract: 'app..css',
                plugins: [
                    tailwind(),
                    cssnano(),
                ]
            }),
        ]),
    ],
};

export default defineConfig(options);
