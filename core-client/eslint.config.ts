import eslintConfigBase from 'tapestry-core/eslint.config-base.ts'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'
import { type Config, defineConfig } from 'eslint/config'

export const config: Config = {
  plugins: {
    // Only the rules are registered: the plugin's `configs` typing is incompatible with ESLint's
    // `Plugin` type.
    'react-hooks': { rules: reactHooks.rules },
  },
  rules: {
    ...reactHooks.configs.flat.recommended.rules,
    // React Compiler rules added in eslint-plugin-react-hooks v7 that the code doesn't satisfy yet.
    // TODO: fix the violations and enable them one by one.
    'react-hooks/refs': 'off',
    'react-hooks/set-state-in-effect': 'off',
    'react-hooks/immutability': 'off',
    'react-hooks/purity': 'off',
    'react-hooks/exhaustive-deps': [
      'warn',
      {
        additionalHooks: '(^useAsync$)',
      },
    ],
    'no-console': ['warn', { allow: ['warn', 'error'] }],
    'no-restricted-imports': [
      'error',
      {
        paths: [
          {
            name: 'react-select',
            importNames: ['default'],
            message: 'Please use Select from client/src/components/select/',
          },
        ],
      },
    ],
    'no-fallthrough': 'off',
  },
}

export default defineConfig({
  extends: [...eslintConfigBase],
  languageOptions: {
    parser: tseslint.parser,
    ecmaVersion: 2020,
    globals: globals.browser,
    parserOptions: {
      tsconfigRootDir: import.meta.dirname,
    },
  },
  ...config,
})
