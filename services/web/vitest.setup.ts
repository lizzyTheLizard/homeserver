import type * as Access from '@/app/shared/_external/db/access'
import { beforeAll, vi } from 'vitest'
import { PGlite } from '@electric-sql/pglite'
import { TYPE_MAPPINGS } from './app/shared/_external/db/setup'
import { promises as fs } from 'fs'
import path from 'path'
import { splitSql } from './app/shared/_external/db/splitSql'

const pglite = await PGlite.create({
  parsers: TYPE_MAPPINGS,
})

vi.mock('@/app/shared/_external/db/access', async (importOriginal: () => Promise<typeof Access>) => {
  const actual = await importOriginal()
  return {
    ...actual,
    async nontransactional(fn: (client: PGlite) => Promise<unknown>) {
      return fn(pglite)
    },
    async transactional(fn: (client: PGlite) => Promise<unknown>) {
      return fn(pglite)
    },
  }
})

beforeAll(async () => {
  const migrationsDir = path.join(process.cwd(), 'db')
  const names = (await fs.readdir(migrationsDir)).filter(n => n.endsWith('.sql')).sort()
  for (const name of names) {
    const content = await fs.readFile(`${migrationsDir}/${name}`, 'utf-8')
    for (const command of splitSql(content)) await pglite.query(command)
  }
})
