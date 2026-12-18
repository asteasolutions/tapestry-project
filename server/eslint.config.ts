import eslintConfigBase, {
  allowDefaultProject,
  defaultProject,
} from 'tapestry-core/eslint.config-base.ts'
import globals from 'globals'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig(globalIgnores(['dist']), {
  extends: [...eslintConfigBase],
  languageOptions: {
    parser: tseslint.parser,
    ecmaVersion: 2023,
    globals: globals.es2023,
    parserOptions: {
      tsconfigRootDir: import.meta.dirname,
      projectService: {
        allowDefaultProject: [...allowDefaultProject, 'prisma/scripts/*.ts', 'prisma.config.ts'],
        defaultProject,
      },
    },
  },
})
