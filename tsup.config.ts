import { defineConfig } from 'tsup'

export default defineConfig([
  // Main library builds (ESM + CJS)
  {
    entry: ['src/index.ts'],
    format: ['esm', 'cjs'],
    dts: true,
    clean: true,
    sourcemap: true,
    minify: false,
    splitting: false,
    treeshake: true,
  },
  // CLI bundle
  {
    entry: { cli: 'src/cli/main.ts' },
    format: ['esm'],
    platform: 'node',
    target: 'node20',
    banner: { js: '#!/usr/bin/env node' },
    clean: false, // Don't clean dist, shared with main lib
    sourcemap: true,
    minify: false,
    external: ['beautiful-mermaid'], // Treat self-import as external if needed, or bundle it in
  },
  // Browser bundle (IIFE for <script> tag usage)
  {
    entry: { 'beautiful-mermaid.browser': 'src/browser.ts' },
    format: ['iife'],
    globalName: 'beautifulMermaid',
    platform: 'browser',
    sourcemap: true,
    minify: true,
    splitting: false,
    treeshake: true,
    noExternal: [/.*/], // Bundle all dependencies
  },
])
