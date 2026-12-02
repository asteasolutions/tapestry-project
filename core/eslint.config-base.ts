import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import { defineConfig } from 'eslint/config'
import path from 'node:path'

export const allowDefaultProject = ['eslint.config*.ts', '.prettierrc.cjs']

// The eslint config files are type-checked by the root tsconfig.node.json. The project service
// doesn't search ancestor tsconfigs, so it uses that tsconfig for the files in allowDefaultProject.
export const defaultProject = path.join(import.meta.dirname, '../tsconfig.node.json')

export default defineConfig({
  extends: [
    js.configs.recommended,
    ...tseslint.configs.recommendedTypeChecked,
    ...tseslint.configs.stylisticTypeChecked,
  ],
  languageOptions: {
    parserOptions: {
      projectService: {
        allowDefaultProject,
        defaultProject,
      },
    },
  },
  files: ['**/*.{ts,tsx}'],
  plugins: {
    '@typescript-eslint': tseslint.plugin,
  },
  rules: {
    'object-shorthand': 'warn',
    '@typescript-eslint/no-unnecessary-condition': 'warn',
    '@typescript-eslint/no-unused-vars': [
      'error',
      { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
    ],
    '@typescript-eslint/consistent-type-definitions': 'off',
    '@typescript-eslint/switch-exhaustiveness-check': [
      'error',
      { considerDefaultExhaustiveForUnions: true },
    ],
    '@typescript-eslint/no-misused-promises': 'off',
    '@typescript-eslint/prefer-nullish-coalescing': [
      'warn',
      {
        ignorePrimitives: true,
      },
    ],
  },
})
