// The watch bundler accepts extensionless imports and picks the layout of the
// screen shape; Node does neither. The @zos modules only exist on the watch and
// are replaced by test/fake-watch.mjs. The layouts are the real ones.
const FAKE_WATCH = new URL('./fake-watch.mjs', import.meta.url).href

export function resolve(specifier, context, next) {
  if (specifier.startsWith('@zos/')) return { url: FAKE_WATCH, shortCircuit: true }
  if (specifier.startsWith('zosLoader:')) {
    const shape = new URL(context.parentURL).searchParams.get('shape')
    return next(specifier.slice('zosLoader:'.length).replace('[pf]', shape), context)
  }
  if (/^\.\.?\//.test(specifier) && !/\.m?js$/.test(specifier)) return next(`${specifier}.js`, context)
  return next(specifier, context)
}
