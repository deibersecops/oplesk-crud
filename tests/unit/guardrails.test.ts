import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = process.cwd()

function sourceFiles(dir: string): string[] {
  if (!existsSync(dir)) return []

  const found: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.vercel') continue
      found.push(...sourceFiles(full))
    } else if (/\.(ts|js|mjs|cjs)$/.test(entry.name)) {
      found.push(full)
    }
  }
  return found
}

const sources = [...sourceFiles(join(root, 'api')), ...sourceFiles(join(root, 'lib'))]

describe('soft delete', () => {
  it('no llama a .delete() en api/ ni lib/', () => {
    const offenders = sources.filter((file) => /\.delete\s*\(/.test(readFileSync(file, 'utf8')))
    expect(offenders).toEqual([])
  })

  it('no ejecuta DELETE FROM usuarios', () => {
    const offenders = sources.filter((file) =>
      /delete\s+from\s+usuarios/i.test(readFileSync(file, 'utf8')),
    )
    expect(offenders).toEqual([])
  })
})

describe('.env.example', () => {
  it('existe en la raíz', () => {
    expect(existsSync(join(root, '.env.example'))).toBe(true)
  })

  it('declara los nombres de variables sin valores', () => {
    const lines = readFileSync(join(root, '.env.example'), 'utf8')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !line.startsWith('#'))

    expect(lines).toContain('SUPABASE_URL=')
    expect(lines).toContain('SUPABASE_SECRET_KEY=')

    for (const line of lines) {
      expect(line.endsWith('=')).toBe(true)
    }
  })
})

describe('Sentry', () => {
  it('no incluye un DSN en el código ni en la vista', () => {
    const archivos = [
      ...sources,
      ...sourceFiles(join(root, 'public')),
      join(root, 'public', 'index.html'),
    ]
    const offenders = archivos.filter((file) =>
      /https:\/\/[0-9a-f]{32}@/i.test(readFileSync(file, 'utf8')),
    )
    expect(offenders).toEqual([])
  })
})
