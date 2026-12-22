import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const root = join(process.cwd())
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) walk(p, out)
    else if (/\.(jsx?|md)$/.test(name)) out.push(p)
  }
  return out
}
const sources = [...walk(join(root, 'src')), join(root, 'README.md')]
const all = sources.map((f) => readFileSync(f, 'utf8')).join('\n')

describe('security: no demo credentials in repo', () => {
  it('contains no hard-coded demo passwords', () => {
    expect(all).not.toMatch(/admin123|demo123/)
    expect(all).not.toMatch(/DEMO_ADMIN\s*=\s*\{[^}]*password/)
  })
  it('demo login is hard-blocked when Firebase is configured', () => {
    const store = readFileSync(join(root, 'src/store.jsx'), 'utf8')
    expect(store).toMatch(/demoLogin[\s\S]{0,200}firebaseConfigured/)
    expect(store).toMatch(/Demo accounts have no password/)
    // Live mode must ignore any stale local session
    expect(store).toMatch(/firebaseConfigured \? state\.firebaseUser/)
  })
  it('.gitignore blocks env and key files', () => {
    const gi = readFileSync(join(root, '.gitignore'), 'utf8')
    for (const pat of ['.env', '*.pem', '*.key']) expect(gi).toContain(pat)
  })
})
