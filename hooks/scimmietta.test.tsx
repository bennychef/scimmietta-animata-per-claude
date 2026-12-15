import { expect, mock, test } from 'claude-code/testing'

const BESIDE = (isWorking: boolean) =>
  ({
    plugin: 'scimmietta',
    component: 'BesidePrompt',
    props: { maxColumns: 20, floatRows: 12, floatColumns: 60, isWorking, view: {} },
  }) as const

const SIZE = { columns: 58, rows: 10 }

const run = (args: string) => ({
  command: 'scimmietta',
  args,
  origin: { kind: 'composer' as const },
  presentation: { isFullscreen: true, columns: 80 },
})

// Fa trovare ai test uno stato già scritto: la modalità, lo strumento, ecc.
const seed =
  (mode: string, hidden = false, tool: string | null = null, broken: string[] = []) =>
  (_: unknown, e: { key: string }) => {
    const values: Record<string, unknown> = { mode, tool, broken, isHidden: hidden }

    return e.key in values ? { value: { value: values[e.key], version: 1 } } : { value: { value: undefined, version: 0 } }
  }

// Il testo di tutto ciò che la scimmietta ha disegnato, per cercarci dentro.
type Node = { type?: string; props?: Record<string, unknown>; children?: unknown[] }
// Il pelo c'è: come mezzi blocchi (terminale) o come riquadri colorati (app).
const hasMonkey = (tree: unknown, surface: string) =>
  surface === 'terminal' ? /[▀▄█]/.test(textOf(tree)) : JSON.stringify(tree).includes('"backgroundColor":"#8a5527"')

const textOf = (node: unknown): string => {
  if (typeof node === 'string') return node
  if (Array.isArray(node)) return node.map(textOf).join('')
  const n = node as Node
  if (n === null || typeof n !== 'object') return ''
  const kids = n.children ?? (n.props?.children as unknown[] | undefined) ?? []
  const inner = textOf(kids)

  return n.type === 'Box' && n.props?.height === 1 ? `${inner}\n` : inner
}

test('a riposo cammina in pixel art, sui due surface che la disegnano', async $ => {
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...BESIDE(false), surface })
    await ui.resize(SIZE)
    await ui.advance(120)
    const first = await ui.drawn({ in: 'scimmietta' })
    expect(hasMonkey(first, surface)).toBe(true)
    expect(textOf(first)).not.toMatch(/lavorando/)
    // Si muove: in qualche istante cambiano i margini (la posizione) o la posa.
    const seen = new Set([JSON.stringify(first)])
    for (let i = 0; i < 20; i++) {
      await ui.advance(240)
      seen.add(JSON.stringify(await ui.drawn({ in: 'scimmietta' })))
    }
    expect(seen.size).toBeGreaterThan(1)
    await ui.unmount()
  }
})

test('mentre Claude lavora mostra il fumetto e la banana', async $ => {
  const ui = await $.ui.mount({ ...BESIDE(true), surface: 'terminal' })
  await ui.resize(SIZE)
  await ui.advance(120)
  expect(await ui.find({ type: 'Text', text: /Sto lavorando/, in: 'scimmietta' })).toBeDefined()
  const tree = JSON.stringify(await ui.drawn({ in: 'scimmietta' }))
  expect(tree).toContain('#ffd84a')
  await ui.unmount()
})

test('a fine risposta esulta', async ($, on) => {
  on('state.get', seed('done'))
  const ui = await $.ui.mount({ ...BESIDE(false), surface: 'desktop' })
  await ui.resize(SIZE)
  await ui.advance(120)
  expect(await ui.find({ type: 'Text', text: /Fatto!/, in: 'scimmietta' })).toBeDefined()
  await ui.unmount()
})

test('non copre il testo: se tutto è occupato sparisce', async $ => {
  const ui = await $.ui.mount({ ...BESIDE(false), surface: 'terminal' })
  await ui.resize(SIZE)
  await ui.setBeneath([{ x: 0, y: 0, columns: 58, rows: 10, kind: 'conversation' }])
  await ui.advance(120)
  expect(await ui.findAll({ type: 'Text', in: 'scimmietta' })).toHaveLength(0)
  await ui.unmount()
})

test('una riga di testo sotto: si sposta e non la copre', async $ => {
  const ui = await $.ui.mount({ ...BESIDE(false), surface: 'terminal' })
  await ui.resize(SIZE)
  // Testo sulle ultime righe, a destra: la scimmietta parte proprio lì.
  await ui.setBeneath([{ x: 30, y: 4, columns: 28, rows: 6, kind: 'conversation' }])
  await ui.advance(240)
  const drawn = textOf(await ui.drawn({ in: 'scimmietta' }))
  expect(drawn).toMatch(/[▀▄█]/)
  await ui.unmount()
})

test('nascosta non disegna niente', async ($, on) => {
  on('state.get', seed('idle', true))
  const ui = await $.ui.mount({ ...BESIDE(false), surface: 'terminal' })
  expect(await ui.find({ type: 'Client' })).toBeUndefined()
  await ui.unmount()
})

test('mentre usa uno strumento il fumetto lo nomina', async ($, on) => {
  on('state.get', seed('working', false, 'Bash'))
  const ui = await $.ui.mount({ ...BESIDE(true), surface: 'terminal' })
  await ui.resize(SIZE)
  await ui.advance(120)
  expect((await ui.find({ type: 'Text', text: /lavorando/, in: 'scimmietta' }))?.text).toContain('Bash')
  await ui.unmount()
})

test("dopo un'interruzione fa il broncio, con la lacrima", async ($, on) => {
  on('state.get', seed('oops'))
  const ui = await $.ui.mount({ ...BESIDE(false), surface: 'terminal' })
  await ui.resize(SIZE)
  await ui.advance(120)
  expect(await ui.find({ type: 'Text', text: /Ops!/, in: 'scimmietta' })).toBeDefined()
  expect(JSON.stringify(await ui.drawn({ in: 'scimmietta' }))).toContain('#66ccff')
  await ui.unmount()
})

test('dopo un minuto senza lavoro si addormenta', async $ => {
  const ui = await $.ui.mount({ ...BESIDE(false), surface: 'desktop' })
  await ui.resize(SIZE)
  await ui.advance(61_000)
  await ui.advance(600)
  expect(textOf(await ui.drawn({ in: 'scimmietta' }))).toMatch(/z/i)
  await ui.unmount()
})

test('il comando la nasconde e la rimostra', async ($, on) => {
  mock.store(on)
  on('command.register', () => ({ value: { command: 'scimmietta' } }))
  on('command.run', () => ({ text: '' }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  const hid = await $.command.run(run('nascondi'))
  expect(JSON.stringify(hid)).toContain('nascosta')
  const ui = await $.ui.mount({ ...BESIDE(false), surface: 'terminal' })
  expect(await ui.find({ type: 'Client' })).toBeUndefined()
  await ui.unmount()
  await $.command.run(run('mostra'))
  const back = await $.ui.mount({ ...BESIDE(false), surface: 'terminal' })
  expect(await back.find({ type: 'Client' })).toBeDefined()
  await back.unmount()
})

test('se il riquadro animato non parte, usa la scimmietta di riserva', async ($, on) => {
  on('state.get', seed('working', false, 'Bash', ['desktop']))
  const ui = await $.ui.mount({ ...BESIDE(true), surface: 'desktop' })
  expect(await ui.find({ type: 'Client' })).toBeUndefined()
  const tree = await ui.drawn()
  expect(textOf(tree)).toContain('Bash')
  expect(hasMonkey(tree, 'desktop')).toBe(true)
  await ui.unmount()
  // Sul terminale, dove funziona, resta quella animata.
  const term = await $.ui.mount({ ...BESIDE(true), surface: 'terminal' })
  expect(await term.find({ type: 'Client' })).toBeDefined()
  await term.unmount()
})

test('gira per la pagina: prima o poi sale più in alto', async $ => {
  const ui = await $.ui.mount({
    plugin: 'scimmietta',
    component: 'BesidePrompt',
    props: { maxColumns: 20, floatRows: 40, floatColumns: 80, isWorking: false, view: {} },
    surface: 'terminal',
  })
  await ui.resize({ columns: 78, rows: 36 })
  const tops = new Set<number>()
  for (let i = 0; i < 480; i++) {
    await ui.advance(120)
    const tree = JSON.stringify(await ui.drawn({ in: 'scimmietta' }))
    // Quanto spazio vuoto c'è sopra di lei: cambia quando sale o scende.
    const space = /"key":"space"[^}]*?"height":(\d+)|"height":(\d+)[^}]*?"key":"space"/.exec(tree)
    tops.add(space ? Number(space[1] ?? space[2]) : 0)
  }
  expect(tops.size).toBeGreaterThan(1)
  await ui.unmount()
})

test('con poco spazio sopra il prompt (8 righe) si vede lo stesso', async ($, on) => {
  on('state.get', seed('idle', false, null, ['desktop']))
  const ui = await $.ui.mount({
    plugin: 'scimmietta',
    component: 'BesidePrompt',
    props: { maxColumns: 20, floatRows: 8, floatColumns: 60, isWorking: false, view: {} },
    surface: 'desktop',
  })
  expect(hasMonkey(await ui.drawn(), 'desktop')).toBe(true)
  await ui.unmount()
})

test('la riserva sale spostando il riquadro, che resta basso', async ($, on) => {
  const pet = { x: 4, y: 12, dir: 1, act: 'walk', left: 0, t: 0, idle: 0, blink: 0, tx: 0, ty: 0 }
  on('state.get', (_: unknown, e: { key: string }) =>
    e.key === 'pet'
      ? { value: { value: { shape: 'pet-2', value: pet }, version: 1 } }
      : seed('idle', false, null, ['desktop'])(_, e),
  )
  const ui = await $.ui.mount({
    plugin: 'scimmietta',
    component: 'BesidePrompt',
    props: { maxColumns: 20, floatRows: 40, floatColumns: 60, isWorking: false, view: {} },
    surface: 'desktop',
  })
  const tree = JSON.stringify(await ui.drawn())
  expect(tree).toContain('"height":10')
  expect(tree).toContain('"bottom":15')
  expect(hasMonkey(await ui.drawn(), 'desktop')).toBe(true)
  await ui.unmount()
})
