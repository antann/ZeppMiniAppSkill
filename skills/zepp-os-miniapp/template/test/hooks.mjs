// The watch bundler accepts extensionless imports, Node does not. The modules
// that only exist on the watch are replaced by test/fake-watch.mjs.
const FAKE_WATCH = new URL('./fake-watch.mjs', import.meta.url).href

export function resolve(specifier, context, next) {
  if (/^(@zos\/|@zeppos\/zml\/|zosLoader:)/.test(specifier)) return { url: FAKE_WATCH, shortCircuit: true }
  if (/^\.\.?\//.test(specifier) && !/\.m?js$/.test(specifier)) return next(`${specifier}.js`, context)
  return next(specifier, context)
}
