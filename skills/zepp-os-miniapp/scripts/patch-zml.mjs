// Only for projects that use ZML: copy it to the project's `scripts/` and call it
// from `postinstall` in package.json. @zeppos/zml 0.0.50 ships a class with a field named
// `set` (`class{set=new Set;...}`). The qjsc used by `zeus preview` rejects it
// with "SyntaxError: invalid property name", so the field becomes a constructor
// assignment. Idempotent: patched files no longer match.
import { realpathSync } from 'node:fs'
import { readFile, writeFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const FIELD = /class\{set=(?:\/\* @__PURE__ \*\/ )?new Set;/g

export function patchSource(source) {
  return source.replace(FIELD, 'class{constructor(){this.set=new Set}')
}

async function* jsFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) yield* jsFiles(path)
    else if (entry.name.endsWith('.js')) yield path
  }
}

async function main() {
  const dist = fileURLToPath(new URL('../node_modules/@zeppos/zml/dist', import.meta.url))
  let patched = 0
  for await (const file of jsFiles(dist)) {
    const source = await readFile(file, 'utf8')
    const output = patchSource(source)
    if (output !== source) {
      await writeFile(file, output)
      patched++
    }
  }
  console.log(`patch-zml: ${patched} file(s) patched`)
}

// Node resolves links in import.meta.url, not in argv[1].
if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1])) await main()
