import { mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { build } from 'vite';

const root = resolve(import.meta.dirname, '..');
const distDir = resolve(root, 'dist');

/**
 * Guard Svelte's top-level init_operations() so importing the bundled package
 * in Node / SSR environments does not crash with ReferenceError: window is not defined,
 * while ensuring init_operations() runs lazily inside mount() when DOM is present.
 */
function ssrSafeSvelteInit() {
  const patched = new Set();

  /**
   * Replace exactly one occurrence of `search`, or fail the build. Svelte is not pinned
   * to an exact version, so a silent no-op here would ship a bundle that crashes in Node.
   */
  function replaceOnce(code, search, replacement, file) {
    const index = code.indexOf(search);
    if (index === -1) {
      throw new Error(
        `[ssr-safe-svelte-init] Could not find ${JSON.stringify(search)} in ${file}. ` +
          'Svelte internals changed; update the patch in scripts/build.js.'
      );
    }
    if (code.indexOf(search, index + search.length) !== -1) {
      throw new Error(
        `[ssr-safe-svelte-init] Found ${JSON.stringify(search)} more than once in ${file}. ` +
          'Svelte internals changed; update the patch in scripts/build.js.'
      );
    }
    return code.slice(0, index) + replacement + code.slice(index + search.length);
  }

  return {
    name: 'ssr-safe-svelte-init',
    transform(code, id) {
      const normalizedId = id.replace(/\\/g, '/');
      if (normalizedId.endsWith('/svelte/src/internal/init-operations.js')) {
        patched.add('init-operations');
        return {
          code: replaceOnce(
            code,
            'init_operations();',
            "if (typeof window !== 'undefined' && typeof document !== 'undefined') init_operations();",
            id
          ),
          map: { mappings: '' },
        };
      }
      if (normalizedId.endsWith('/svelte/src/internal/client/render.js')) {
        patched.add('render');
        let next = replaceOnce(
          code,
          "from './dom/operations.js';",
          "from './dom/operations.js';\nimport { init_operations as __maildo_init_ops } from './dom/operations.js';",
          id
        );
        next = replaceOnce(
          next,
          'export function mount(component, options) {\n\treturn _mount(component, options);',
          'export function mount(component, options) {\n\t__maildo_init_ops();\n\treturn _mount(component, options);',
          id
        );
        return { code: next, map: { mappings: '' } };
      }
      return null;
    },
    buildEnd(error) {
      if (error) return;
      for (const file of ['init-operations', 'render']) {
        if (!patched.has(file)) {
          this.error(
            `[ssr-safe-svelte-init] Svelte's ${file}.js was never transformed. ` +
              'Its path may have changed; update the patch in scripts/build.js.'
          );
        }
      }
    },
  };
}

async function buildAll() {
  await rm(distDir, { recursive: true, force: true });
  await mkdir(distDir, { recursive: true });

  // 1. ESM & CJS library build (CSS inlined for loadCSS support)
  await build({
    root,
    configFile: false,
    css: { transformer: 'lightningcss' },
    plugins: [ssrSafeSvelteInit(), svelte()],
    build: {
      outDir: distDir,
      emptyOutDir: false,
      copyPublicDir: false,
      sourcemap: true,
      lib: {
        entry: resolve(root, 'src/index.js'),
        name: 'maildo',
        formats: ['es', 'cjs'],
        fileName: (format) => (format === 'es' ? 'maildo.js' : 'maildo.cjs'),
      },
      rolldownOptions: {
        output: {
          exports: 'named',
        },
      },
    },
  });

  // 2. Backwards-compatible auto-init bundle (dist/index.js + dist/index.css)
  await build({
    root,
    configFile: false,
    css: { transformer: 'lightningcss' },
    plugins: [ssrSafeSvelteInit(), svelte()],
    build: {
      outDir: distDir,
      emptyOutDir: false,
      copyPublicDir: false,
      sourcemap: true,
      lib: {
        entry: resolve(root, 'src/main.js'),
        formats: ['es'],
        fileName: () => 'index.js',
      },
      rolldownOptions: {
        output: {
          exports: 'named',
          assetFileNames: (assetInfo) => {
            if (assetInfo.name?.endsWith('.css')) return 'index.css';
            return '[name][extname]';
          },
        },
      },
    },
  });

  // 3. Standalone CDN IIFE bundles (default, dark, nocss)
  const cdnTargets = [
    { entry: 'src/entries/cdn.js', file: 'maildo.min.js' },
    { entry: 'src/entries/cdn-dark.js', file: 'maildo.dark.min.js' },
    { entry: 'src/entries/cdn-nocss.js', file: 'maildo.nocss.min.js' },
  ];

  for (const target of cdnTargets) {
    await build({
      root,
      configFile: false,
      css: { transformer: 'lightningcss' },
      plugins: [ssrSafeSvelteInit(), svelte()],
      build: {
        outDir: distDir,
        emptyOutDir: false,
        copyPublicDir: false,
        sourcemap: true,
        minify: true,
        lib: {
          entry: resolve(root, target.entry),
          name: 'maildoBundle',
          formats: ['iife'],
          fileName: () => target.file,
        },
      },
    });
  }

  // 4. Standalone CSS stylesheets (unminified + minified)
  const cssTargets = [
    { entry: 'src/app.css', out: 'maildo.css', minify: false },
    { entry: 'src/app.css', out: 'maildo.min.css', minify: true },
    { entry: 'src/neumorphism.css', out: 'maildo.neumorphism.css', minify: false },
    { entry: 'src/neumorphism.css', out: 'maildo.neumorphism.min.css', minify: true },
  ];

  for (const cssTarget of cssTargets) {
    await build({
      root,
      configFile: false,
      css: { transformer: 'lightningcss' },
      build: {
        outDir: distDir,
        emptyOutDir: false,
        copyPublicDir: false,
        sourcemap: true,
        cssMinify: cssTarget.minify,
        rolldownOptions: {
          input: resolve(root, cssTarget.entry),
          output: {
            assetFileNames: cssTarget.out,
          },
        },
      },
    });
  }
}

buildAll().catch((err) => {
  console.error(err);
  process.exit(1);
});
