import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { patchSource } from '../scripts/patch-zml.mjs'

// The watch's qjsc rejects a class field named `set` ("invalid property name").
const ORIGINAL = 'J=class{set=/* @__PURE__ */ new Set;add(e){this.set.add(e)}}'

test('class field `set` becomes a constructor assignment', () => {
  const out = patchSource(ORIGINAL)
  assert.equal(out, 'J=class{constructor(){this.set=new Set}add(e){this.set.add(e)}}')
})

test('already patched source is left unchanged', () => {
  const once = patchSource(ORIGINAL)
  assert.equal(patchSource(once), once)
})

test('installed zml-app.js no longer has the field', async () => {
  const src = await readFile(new URL('../node_modules/@zeppos/zml/dist/zml-app.js', import.meta.url), 'utf8')
  assert.equal(src.includes('class{set='), false)
})

test('patches when the project is reached through a linked folder', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'patch-zml-'))
  const project = join(dir, 'project')
  const bundle = join(project, 'node_modules/@zeppos/zml/dist/zml-app.js')
  try {
    await mkdir(join(bundle, '..'), { recursive: true })
    await mkdir(join(project, 'scripts'))
    await writeFile(bundle, ORIGINAL)
    await copyFile(fileURLToPath(new URL('../scripts/patch-zml.mjs', import.meta.url)), join(project, 'scripts/patch-zml.mjs'))
    await symlink(project, join(dir, 'link'), 'junction')
    execFileSync(process.execPath, [join(dir, 'link/scripts/patch-zml.mjs')])
    assert.equal(await readFile(bundle, 'utf8'), patchSource(ORIGINAL))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})
