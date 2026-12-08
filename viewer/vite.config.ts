import babel, { defineRolldownBabelPreset } from '@rolldown/plugin-babel'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { patchCssModules } from 'vite-css-modules'
import svgr from 'vite-plugin-svgr'

// Vite 8 transforms code with Oxc, which can't lower standard (TC39) decorators, so Babel handles
// them (stripping TypeScript first, so Oxc gets plain JS). It only runs on files that apply a decorator.
const decoratorsPreset = defineRolldownBabelPreset({
  preset: () => ({
    plugins: [
      '@babel/plugin-transform-typescript',
      ['@babel/plugin-proposal-decorators', { version: '2023-11' }],
    ],
  }),
  rolldown: { filter: { code: /^\s*@\w+\(/m } },
})

export default defineConfig({
  // Relative asset URLs so the built app can be served from any path
  base: './',
  plugins: [
    babel({ presets: [decoratorsPreset] }),
    react(),
    svgr(),
    patchCssModules({ generateSourceTypes: true }),
  ],
  build: {
    assetsInlineLimit: 0,
  },
  oxc: {
    target: 'es2020',
  },
  server: {
    port: 5174,
  },
  css: {
    modules: {
      localsConvention: 'camelCaseOnly',
    },
  },
})
