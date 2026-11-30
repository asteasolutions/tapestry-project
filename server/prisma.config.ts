import { defineConfig } from 'prisma/config'

const isGenerate = process.argv.includes('generate') && process.argv[1]?.endsWith('prisma')

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: isGenerate ? '' : (await import('./src/config')).config.db.connectionString,
  },
})
