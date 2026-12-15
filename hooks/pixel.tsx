import type { BoxProps, ElementConstructor, TextProps } from 'claude-code'

import type { MonkeyMode, Pet } from '../types'

// La scimmietta in pixel art. Le pose sono griglie di 16 × 14 pixel, cioè
// 16 colonne × 7 righe di schermo. Nel terminale ogni carattere è due pixel
// impilati (mezzi blocchi ▀ ▄); nelle app la stessa posa è ingrandita al
// doppio (32 × 28) con bordi arrotondati, luci e ombre, e ogni pixel è un
// riquadro colorato.

const PAL: Record<string, string> = {
  o: '#3b2210', // contorno
  b: '#8a5527', // pelo
  l: '#f0c49a', // muso e pancia
  e: '#1b1b1b', // occhi
  n: '#5a3520', // occhi chiusi
  p: '#e8a3a3', // interno delle orecchie
  m: '#a0442f', // bocca
  r: '#f2a0a0', // guance
  t: '#66ccff', // lacrima
  y: '#ffd84a', // banana
  Y: '#d9a800', // banana in ombra
  k: '#5c4a12', // punta della banana
  // Solo in alta definizione:
  h: '#ad6e36', // pelo in luce
  d: '#68401d', // pelo in ombra
  s: '#d9a47a', // muso in ombra
  L: '#f7d4b0', // muso in luce
  w: '#ffffff', // riflesso negli occhi
}

export const SW = 16
const SH = 14
export const ROWS = 7 // righe di schermo della sola scimmietta

const pad = (rows: string[]) => rows.map(r => `.${r}.`)
const over = (base: readonly string[], art: readonly string[]) =>
  base.map((row, y) => [...row].map((c, x) => (art[y]?.[x] ?? '.') !== '.' ? art[y]![x]! : c).join(''))
const blank = (n: number) => Array.from({ length: n }, () => '.'.repeat(SW))

const HEAD = pad([
  '....oooooo....',
  '...obbbbbbo...',
  '.oobllbbllboo.',
  'opbllellellbpo',
  'oobllllllllboo',
  '..oblllllbo...',
  '...obmmmbo....',
])
const HEAD_BLINK = over(HEAD, ['', '', '', '......n..n......'])
const HEAD_HAPPY = pad([
  '....oooooo....',
  '...obbbbbbo...',
  '.oobllbbllboo.',
  'opblnllllnlbpo',
  'oobrllllllrboo',
  '..oblmmmlbo...',
  '...oblmlbo....',
])
const HEAD_SAD = (tear: number) =>
  over(
    pad([
      '....oooooo....',
      '...obbbbbbo...',
      '.oobllbbllboo.',
      'opbllellellbpo',
      'oobllllllllboo',
      '..oblllllbo...',
      '...oblmlbo....',
    ]),
    [...blank(4 + tear), '......t.........'],
  )
const HEAD_SLEEP = over(HEAD_BLINK, ['', '', '', '', '', '', '....oblllbo.....'])

const WALK_1 = pad([
  '...obbbbbbo...',
  '..obbllllbbo..',
  '.obobllllbobo.',
  '.oo.obllbo.oo.',
  '....obbbbo..o.',
  '....ob..bo.o..',
  '...oo....oo...',
])
const WALK_2 = pad([
  '...obbbbbbo...',
  '..obbllllbbo..',
  '.obobllllbob..',
  '.oo.obllbo.oo.',
  '....obbbbo...o',
  '.....obbo...o.',
  '....oo.oo.oo..',
])
const SIT = pad([
  '...obbbbbbo...',
  '..obbllllbbo..',
  '.obobllllbobo.',
  '.oo.obllbo.oo.',
  '...obbbbbbo...',
  '..oobbbbbboo.o',
  '..ooo....ooooo',
])
const ARMS_UP_BODY = pad([
  '..obbbbbbbbo..',
  '..obbllllbbo..',
  '...obllllbo...',
  '...obllllbo...',
  '....obbbbo..o.',
  '....ob..bo.o..',
  '...oo....oo...',
])
const ONE_ARM_BODY = [
  '....obbbbbbo....',
  '...obbllllbbo...',
  '..obobllllbo....',
  '..oo.obllbo.....',
  '.....obbbbo..o..',
  '.....ob..bo.o...',
  '....oo....oo....',
]
const ARMS_UP = [
  '.o............o.',
  'ob............bo',
  'ob............bo',
  '.ob..........bo.',
  '.ob..........bo.',
  '..ob........bo..',
  '..ob........bo..',
  '...o........o...',
]
const ARM_RAISED = [
  '',
  '..............o.',
  '.............bo.',
  '.............bo.',
  '............bo..',
  '............bo..',
  '...........bo...',
  '..........o.....',
]
const SCRATCH = [
  [
    '...........ooo..',
    '..........obbbo.',
    '..............bo',
    '..............bo',
    '..............bo',
    '.............bo.',
    '............bo..',
    '...........o....',
  ],
  [
    '..........ooo...',
    '.........obbbbo.',
    '..............bo',
    '..............bo',
    '..............bo',
    '.............bo.',
    '............bo..',
    '...........o....',
  ],
]
const BANANA = ['...k', '..yY', '.yyY', 'yyY.']
const rotate = (b: readonly string[]) =>
  [...b[0]!].map((_, r) => b.map((_, c) => b[b.length - 1 - c]![r]).join(''))
const SPINS = [BANANA, rotate(BANANA), rotate(rotate(BANANA)), rotate(rotate(rotate(BANANA)))]

const mirror = (rows: readonly string[]) => rows.map(r => [...r].reverse().join(''))

// --- L'alta definizione ----------------------------------------------------

// Scale2x: ogni pixel diventa quattro, e gli scalini dei bordi si arrotondano.
const scale2x = (g: readonly string[]): string[][] => {
  const H = g.length
  const W = g[0]?.length ?? 0
  const at = (x: number, y: number) => (x >= 0 && x < W && y >= 0 && y < H ? g[y]![x]! : '.')
  const out = Array.from({ length: H * 2 }, () => Array<string>(W * 2).fill('.'))
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const P = at(x, y)
      const A = at(x, y - 1)
      const B = at(x + 1, y)
      const C = at(x - 1, y)
      const D = at(x, y + 1)
      out[2 * y]![2 * x] = C === A && C !== D && A !== B ? A : P
      out[2 * y]![2 * x + 1] = A === B && A !== C && B !== D ? B : P
      out[2 * y + 1]![2 * x] = D === C && D !== B && C !== A ? C : P
      out[2 * y + 1]![2 * x + 1] = B === D && B !== A && D !== C ? D : P
    }
  }

  return out
}

// Luce dall'alto: il pelo è più chiaro sotto il contorno e più scuro sopra;
// il muso si scurisce dove finisce; ogni occhio ha il suo riflesso bianco.
const shade = (g: string[][]): string[] => {
  const H = g.length
  const W = g[0]?.length ?? 0
  const at = (x: number, y: number) => (x >= 0 && x < W && y >= 0 && y < H ? g[y]![x]! : '.')
  const dark = (c: string) => c === 'o' || c === '.'

  return g.map((row, y) =>
    row
      .map((c, x) => {
        const up = at(x, y - 1)
        const down = at(x, y + 1)
        const left = at(x - 1, y)
        const right = at(x + 1, y)
        if (c === 'b') return dark(up) ? 'h' : dark(down) || dark(right) ? 'd' : c
        if (c === 'l') return down === 'b' || down === 'o' || down === 'm' ? 's' : up === 'b' && (left === 'l' || left === 'b') ? 'L' : c
        if (c === 'e' && up !== 'e' && left !== 'e') return 'w'

        return c
      })
      .join(''),
  )
}

export const hiRes = (rows: readonly string[]) => shade(scale2x(rows))

// --- Il comportamento, uguale per le due versioni -------------------------

// La zona in cui si muove: `fits(x, y)` dice se la scimmietta sta con il
// fianco sinistro a colonna `x` e i piedi `y` righe sopra il fondo, senza
// coprire nulla.
export type Area = { cols: number; rows: number; fits: (x: number, y: number) => boolean }

// Righe intorno al corpo per banana, salti, fumetto e zeta.
export const HEADROOM = 3
const LOCAL_ROWS = ROWS + HEADROOM
const LOCAL_COLS = SW + 4
const maxY = (a: Area) => Math.max(0, a.rows - LOCAL_ROWS)

export const initialPet = (cols: number): Pet => ({
  // Senza misure ancora (-1), si mette a destra appena il riquadro le ha.
  x: cols > 0 ? Math.max(0, cols - SW - 2) : -1,
  y: 0,
  dir: -1,
  act: 'walk',
  left: 0,
  t: 0,
  idle: 0,
  blink: 0,
  tx: 0,
  ty: 0,
})

const chance = (p: number) => Math.random() < p
const between = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo))

// Il posto libero più vicino, preferendo restare alla stessa altezza.
const nearestSpot = (a: Area, x: number, y: number) => {
  let best: { x: number; y: number } | undefined
  let cost = Infinity
  for (let yy = 0; yy <= maxY(a); yy++) {
    for (let xx = 0; xx <= a.cols - SW; xx++) {
      const c = Math.abs(xx - x) + 3 * Math.abs(yy - y)
      if (c < cost && a.fits(xx, yy)) {
        cost = c
        best = { x: xx, y: yy }
      }
    }
  }

  return best
}

// Una meta a caso in un punto libero della pagina, di solito a un'altra
// altezza: ogni tanto torna giù, vicino al prompt.
const pickSpot = (a: Area, fromY: number) => {
  for (let i = 0; i < 24; i++) {
    const x = between(0, Math.max(1, a.cols - SW + 1))
    const y = fromY > 0 && chance(0.3) ? 0 : between(0, maxY(a) + 1)
    if ((y !== fromY || maxY(a) === 0) && a.fits(x, y)) return { x, y }
  }

  return undefined
}

export const stepPet = (p: Pet, mode: MonkeyMode, tickMs: number, a: Area): Pet => {
  const next: Pet = { ...p, t: p.t + 1, blink: Math.max(0, p.blink - 1) }
  if (next.blink === 0 && chance(0.025)) next.blink = 2
  // Il testo è arrivato fin sotto di lei: si sposta nel posto libero più vicino.
  if (next.y > maxY(a)) next.y = maxY(a)
  if (!a.fits(next.x, next.y)) {
    const spot = nearestSpot(a, next.x, next.y)
    if (spot) {
      next.x = spot.x
      next.y = spot.y
      if (next.act === 'travel') next.act = 'walk'
    }
  }
  if (mode !== 'idle') {
    // Qualcosa da fare: si ferma dov'è, sveglia.
    return { ...next, idle: 0, act: 'walk' }
  }
  next.idle += 1
  const sleepAfter = Math.round(60_000 / tickMs)

  if (next.act === 'sleep') {
    // Dorme finché non c'è di nuovo lavoro.
  } else if (next.idle >= sleepAfter) {
    next.act = 'sleep'
  } else if (next.act === 'travel') {
    // In viaggio: prima si arrampica (o scende), poi cammina fino alla meta.
    if (next.t % 2 === 0) {
      const dy = Math.sign(next.ty - next.y)
      const dx = Math.sign(next.tx - next.x)
      if (dy !== 0) {
        if (a.fits(next.x, next.y + dy)) next.y += dy
        else next.act = 'walk'
      } else if (dx !== 0) {
        next.dir = dx > 0 ? 1 : -1
        if (a.fits(next.x + dx, next.y)) next.x += dx
        else next.act = 'walk'
      } else {
        next.act = 'walk'
      }
    }
  } else if (next.act !== 'walk') {
    next.left -= 1
    if (next.left <= 0) next.act = 'walk'
  } else if (chance(0.01)) {
    next.act = 'sit'
    next.left = between(25, 60)
  } else if (chance(0.01)) {
    next.act = 'scratch'
    next.left = between(14, 24)
  } else if (chance(0.02)) {
    // Ogni tanto parte per un altro punto della pagina.
    const spot = pickSpot(a, next.y)
    if (spot) {
      next.act = 'travel'
      next.tx = spot.x
      next.ty = spot.y
    }
  } else if (chance(0.004)) {
    next.dir = next.dir === 1 ? -1 : 1
  } else if (next.t % 2 === 0) {
    const to = next.x + next.dir
    if (a.fits(to, next.y)) next.x = to
    else next.dir = next.dir === 1 ? -1 : 1
  }

  return next
}

// --- La scena: un riquadro intorno alla scimmietta -------------------------

export type Label = { row: number; col: number; text: string; color: string; bg?: string }

// `art`: i pixel della zona intorno alla scimmietta (lettere della tavolozza,
// '.' vuoto), `left`/`top` dove sta nel riquadro, `labels` in coordinate del riquadro.
export type Scene = { left: number; top: number; cols: number; rows: number; art: string[]; labels: Label[] }

export const scene = (
  p: Pet,
  mode: MonkeyMode,
  tool: string | null | undefined,
  region: { cols: number; rows: number },
  still: boolean,
): Scene => {
  const cols = Math.min(LOCAL_COLS, region.cols)
  const rows = Math.min(LOCAL_ROWS, region.rows)
  const px = Math.max(0, Math.min(p.x < 0 ? region.cols - SW - 2 : p.x, region.cols - SW))
  const left = Math.max(0, Math.min(px - 2, region.cols - cols))
  const top = Math.max(0, region.rows - Math.min(p.y, maxY({ ...region, fits: () => true })) - rows)
  const sx = px - left
  const beat = still ? 0 : Math.floor(p.t / 3) % 2
  const labels: Label[] = []
  let art: string[]
  let lift = 0
  let banana: readonly string[] | undefined
  let bubble: string | undefined
  let flip = false

  if (mode === 'working') {
    art = over([...HEAD, ...ONE_ARM_BODY], ARM_RAISED)
    if (p.blink > 0) art = over(art, ['', '', '', '......n..n......'])
    lift = still ? 0 : p.t % 4 < 2 ? 1 : 0
    banana = SPINS[still ? 0 : p.t % SPINS.length]
    bubble = tool ? ` Sto lavorando… · ${tool} ` : ' Sto lavorando… '
  } else if (mode === 'done') {
    art = over([...HEAD_HAPPY, ...ARMS_UP_BODY], ARMS_UP)
    lift = still ? 0 : beat * 2
    bubble = ' Fatto! '
    const colors = ['#ff6fae', '#ffd23f', '#5ec8ff']
    const base = top + rows
    labels.push(
      { row: base - 3 + beat, col: left - 1, text: beat ? '+' : '*', color: colors[p.t % 3]! },
      { row: base - 2 - beat, col: left + cols, text: beat ? '*' : '+', color: colors[(p.t + 1) % 3]! },
      { row: base - 9 + beat, col: left + cols, text: '*', color: colors[(p.t + 2) % 3]! },
    )
  } else if (mode === 'oops') {
    art = [...HEAD_SAD(still ? 0 : beat), ...SIT]
    bubble = ' Ops! '
  } else if (p.act === 'sleep') {
    art = [...HEAD_SLEEP, ...SIT]
    flip = p.dir === -1
    const z = still ? 2 : Math.floor(p.t / 5) % 4
    const zx = left + sx + (flip ? 2 : SW - 3)
    const base = top + rows
    const zs = [
      { row: base - 8, col: zx, text: 'z' },
      { row: base - 9, col: zx + (flip ? -1 : 1), text: 'Z' },
      { row: base - 10, col: zx + (flip ? -2 : 2), text: 'z' },
    ]
    zs.slice(0, z).forEach(l => labels.push({ ...l, color: '#9db0ff' }))
  } else if (p.act === 'scratch') {
    art = over([...HEAD, ...ONE_ARM_BODY], SCRATCH[Math.floor(p.t / 2) % 2]!)
    flip = p.dir === -1
    labels.push({ row: top + rows - 8, col: left + sx + (flip ? 3 : SW - 4), text: '?', color: '#dddddd' })
  } else if (p.act === 'sit') {
    art = [...(p.blink > 0 ? HEAD_BLINK : HEAD), ...SIT]
    flip = p.dir === -1
  } else if (p.act === 'travel' && p.ty !== p.y) {
    // Si arrampica: un braccio su, poi l'altro.
    art = over([...(p.blink > 0 ? HEAD_BLINK : HEAD), ...ONE_ARM_BODY], ARM_RAISED)
    flip = Math.floor(p.t / 2) % 2 === 1
  } else {
    const second = !still && Math.floor(p.t / 2) % 2 === 1
    art = [...(p.blink > 0 ? HEAD_BLINK : HEAD), ...(second ? WALK_2 : WALK_1)]
    lift = second ? 0 : 1
    flip = p.dir === -1
  }
  if (flip) art = mirror(art)

  // I pixel della zona: la scimmietta poggia sul fondo, `lift` più su.
  const H = rows * 2
  const grid = Array.from({ length: H }, () => Array<string>(cols).fill('.'))
  const paint = (piece: readonly string[], x0: number, y0: number) =>
    piece.forEach((row, dy) =>
      [...row].forEach((c, dx) => {
        const X = x0 + dx
        const Y = y0 + dy
        if (c !== '.' && X >= 0 && X < cols && Y >= 0 && Y < H) grid[Y]![X] = c
      }),
    )
  const topPx = H - SH - lift
  paint(art, sx, topPx)
  if (banana !== undefined) paint(banana, sx + 12, topPx - 2)

  // Il fumetto sta sopra la testa, centrato e dentro il riquadro.
  const headRow = top + Math.floor((topPx - (banana ? 2 : 0)) / 2)
  if (bubble !== undefined && headRow >= 1) {
    const text = bubble.length > region.cols ? `${bubble.slice(0, region.cols - 2)}… ` : bubble
    const col = Math.max(0, Math.min(region.cols - text.length, left + sx + SW / 2 - Math.floor(text.length / 2)))
    labels.push({ row: headRow - 1, col, text, color: '#1b1b1b', bg: '#fff4c2' })
  }

  return { left, top, cols, rows, art: grid.map(r => r.join('')), labels: labels.filter(l => l.row >= 0 && l.row < region.rows) }
}

// --- Il disegno ------------------------------------------------------------
//
// Solo forme che ogni superficie disegna allo stesso modo: righe una sotto
// l'altra, spostate con margini, larghezze in colonne intere o al 50%, altezze
// in righe intere o in percentuale. Nessuna coordinata assoluta.

type Elements = { Box: ElementConstructor<BoxProps>; Text: ElementConstructor<TextProps> }
// `skip(row, col, len)`: true dove sotto c'è testo, in coordinate del riquadro.
type Skip = (row: number, col: number, len: number) => boolean
const never: Skip = () => false

type Glyph = { ch: string; color: string; bg?: string }

// Terminale: una riga di mezzi blocchi, due pixel per carattere; i vuoti
// sono margini, così lasciano vedere ciò che c'è sotto.
const termRow = ({ Box, Text }: Elements, sc: Scene, rr: number, hidden: (c: number) => boolean) => {
  const cells: (Glyph | undefined)[] = []
  for (let c = 0; c < sc.cols; c++) {
    const t = sc.art[rr * 2]![c]!
    const u = sc.art[rr * 2 + 1]![c]!
    const top = t === '.' ? undefined : PAL[t]
    const bottom = u === '.' ? undefined : PAL[u]
    cells.push(
      hidden(c)
        ? undefined
        : top && bottom
          ? top === bottom
            ? { ch: '█', color: top }
            : { ch: '▀', color: top, bg: bottom }
          : top
            ? { ch: '▀', color: top }
            : bottom
              ? { ch: '▄', color: bottom }
              : undefined,
    )
  }
  if (cells.every(c => c === undefined)) return undefined
  // Tratti contigui; dentro un tratto, celle dello stesso colore fuse.
  const segs: { col: number; runs: (Glyph & { n: number })[] }[] = []
  cells.forEach((cell, c) => {
    if (cell === undefined) return
    const seg = segs[segs.length - 1]
    const end = seg ? seg.col + seg.runs.reduce((n, r) => n + r.n, 0) : -1
    if (seg && end === c) {
      const last = seg.runs[seg.runs.length - 1]!
      if (last.ch === cell.ch && last.color === cell.color && last.bg === cell.bg) last.n += 1
      else seg.runs.push({ ...cell, n: 1 })
    } else {
      segs.push({ col: c, runs: [{ ...cell, n: 1 }] })
    }
  })
  let at = 0

  return (
    <Box flexDirection="row" width={sc.cols} height={1}>
      {segs.map((seg, i) => {
        const margin = seg.col - at
        at = seg.col + seg.runs.reduce((n, r) => n + r.n, 0)

        return (
          <Box key={`s${i}`} flexDirection="row" marginLeft={margin}>
            {seg.runs.map(run => (
              <Text color={run.color} backgroundColor={run.bg}>
                {run.ch.repeat(run.n)}
              </Text>
            ))}
          </Box>
        )
      })}
    </Box>
  )
}

// App: quattro file di pixel per riga (25% ciascuna) e due per colonna; un
// tratto di un colore è largo colonne intere, una colonna con due colori è
// divisa in due metà al 50%.
type Piece = { kind: 'run'; cells: number; color?: string } | { kind: 'split'; left?: string; right?: string }

const appRow = ({ Box }: Elements, hi: readonly string[], sc: Scene, rr: number, hidden: (c: number) => boolean) => {
  const colorAt = (line: string, x: number) => {
    const ch = line[x] ?? '.'

    return ch === '.' ? undefined : PAL[ch]
  }
  const lines = [0, 1, 2, 3].map(q => {
    const line = hi[rr * 4 + q] ?? ''
    const pieces: Piece[] = []
    for (let c = 0; c < sc.cols; c++) {
      const off = hidden(c)
      const left = off ? undefined : colorAt(line, c * 2)
      const right = off ? undefined : colorAt(line, c * 2 + 1)
      const last = pieces[pieces.length - 1]
      if (left === right) {
        if (last?.kind === 'run' && last.color === left) last.cells += 1
        else pieces.push({ kind: 'run', cells: 1, color: left })
      } else {
        pieces.push({ kind: 'split', left, right })
      }
    }

    return pieces
  })
  if (lines.every(pieces => pieces.every(pc => pc.kind === 'run' && pc.color === undefined))) return undefined

  return (
    <Box flexDirection="column" width={sc.cols} height={1}>
      {lines.map((pieces, q) => (
        <Box key={`q${q}`} flexDirection="row" width={sc.cols} height="25%">
          {pieces.map((pc, i) =>
            pc.kind === 'run' ? (
              <Box key={`p${i}`} width={pc.cells} height="100%" backgroundColor={pc.color} />
            ) : (
              <Box key={`p${i}`} flexDirection="row" width={1} height="100%">
                <Box key="a" width="50%" height="100%" backgroundColor={pc.left} />
                <Box key="b" width="50%" height="100%" backgroundColor={pc.right} />
              </Box>
            ),
          )}
        </Box>
      ))}
    </Box>
  )
}

// App, disegno leggero (quello della versione 0.3.1, che le app mostrano
// bene): due file di pixel per riga (50% ciascuna), un pixel per colonna; i
// tratti hanno larghezze intere e i vuoti sono margini. Pochi riquadri a riga.
const appRowLo = ({ Box }: Elements, sc: Scene, rr: number, hidden: (c: number) => boolean) => {
  const halves = [0, 1].map(q => {
    const line = sc.art[rr * 2 + q] ?? ''
    const runs: { col: number; len: number; color: string }[] = []
    for (let c = 0; c < sc.cols; c++) {
      const ch = line[c] ?? '.'
      if (ch === '.' || hidden(c)) continue
      const color = PAL[ch]!
      const last = runs[runs.length - 1]
      if (last && last.color === color && last.col + last.len === c) last.len += 1
      else runs.push({ col: c, len: 1, color })
    }

    return runs
  })
  if (halves.every(runs => runs.length === 0)) return undefined

  return (
    <Box flexDirection="column" width={sc.cols} height={1}>
      {halves.map((runs, q) => {
        let at = 0

        return (
          <Box key={`h${q}`} flexDirection="row" height="50%">
            {runs.map((run, i) => {
              const margin = run.col - at
              at = run.col + run.len

              return <Box key={`p${i}`} marginLeft={margin} width={run.len} height="100%" backgroundColor={run.color} />
            })}
          </Box>
        )
      })}
    </Box>
  )
}

// La scena intera, come una colonna di righe: uno spazio vuoto sopra, poi
// ogni riga con la scimmietta (spostata di `left` colonne) e le scritte.
// `hd`: nelle app, l'alta definizione (32 × 28) al posto del disegno leggero.
export const drawScene = ({ Box, Text }: Elements, sc: Scene, surface: string, skip: Skip = never, hd = false) => {
  const els = { Box, Text }
  const hi = surface !== 'terminal' && hd ? hiRes(sc.art) : []
  const labels = sc.labels.filter(l => !skip(l.row, l.col, l.text.length))
  const rowsUsed = [sc.top, sc.top + sc.rows - 1, ...labels.map(l => l.row)]
  const first = Math.max(0, Math.min(...rowsUsed))
  const last = Math.max(...rowsUsed)
  const rows = []

  for (let r = first; r <= last; r++) {
    const rr = r - sc.top
    const block =
      rr >= 0 && rr < sc.rows
        ? surface === 'terminal'
          ? termRow(els, sc, rr, c => skip(r, sc.left + c, 1))
          : hd
            ? appRow(els, hi, sc, rr, c => skip(r, sc.left + c, 1))
            : appRowLo(els, sc, rr, c => skip(r, sc.left + c, 1))
        : undefined
    // Le scritte della riga; dove c'è la scimmietta, solo quelle ai suoi lati.
    const items: { col: number; width: number; el: unknown }[] = []
    if (block) items.push({ col: sc.left, width: sc.cols, el: block })
    for (const l of labels.filter(x => x.row === r)) {
      const width = [...l.text].length
      const clash = items.some(it => l.col < it.col + it.width && it.col < l.col + width)
      if (clash) continue
      items.push({
        col: l.col,
        width,
        el: (
          <Text color={l.color} backgroundColor={l.bg}>
            {l.text}
          </Text>
        ),
      })
    }
    items.sort((a, b) => a.col - b.col)
    let at = 0
    rows.push(
      <Box key={`row${r}`} flexDirection="row" height={1}>
        {items.map((it, i) => {
          const margin = it.col - at
          at = it.col + it.width

          return (
            <Box key={`i${i}`} flexDirection="row" marginLeft={margin} width={it.width} height={1}>
              {it.el as never}
            </Box>
          )
        })}
      </Box>,
    )
  }

  return (
    <Box flexDirection="column">
      {first > 0 && <Box key="space" height={first} />}
      {rows}
    </Box>
  )
}

// App desktop, disegno semplice: ogni riga è una fila di scritte affiancate,
// senza margini né mezze altezze (l'app le mostra in modo poco affidabile).
// Due pixel dello stesso colore diventano uno spazio colorato; due diversi
// un mezzo blocco ▀; i vuoti sono spazi senza colore, che lasciano vedere sotto.
export const drawFlat = ({ Box, Text }: Elements, sc: Scene, width: number, height: number) => {
  const grid: (Glyph | undefined)[][] = []
  for (let r = 0; r < height; r++) grid.push(new Array<Glyph | undefined>(width).fill(undefined))
  for (let rr = 0; rr < sc.rows; rr++) {
    const r = sc.top + rr
    if (r < 0 || r >= height) continue
    for (let c = 0; c < sc.cols; c++) {
      const x = sc.left + c
      if (x < 0 || x >= width) continue
      const t = sc.art[rr * 2]?.[c] ?? '.'
      const u = sc.art[rr * 2 + 1]?.[c] ?? '.'
      const top = t === '.' ? undefined : PAL[t]
      const bottom = u === '.' ? undefined : PAL[u]
      grid[r]![x] =
        top && bottom
          ? top === bottom
            ? { ch: ' ', color: top, bg: top }
            : { ch: '▀', color: top, bg: bottom }
          : top
            ? { ch: '▀', color: top }
            : bottom
              ? { ch: '▄', color: bottom }
              : undefined
    }
  }
  for (const l of sc.labels) {
    if (l.row < 0 || l.row >= height) continue
    const chars = [...l.text]
    if (chars.some((_, i) => grid[l.row]![l.col + i] !== undefined)) continue
    chars.forEach((ch, i) => {
      const x = l.col + i
      if (x >= 0 && x < width) grid[l.row]![x] = { ch, color: l.color, bg: l.bg }
    })
  }
  const first = grid.findIndex(row => row.some(g => g !== undefined))
  if (first < 0) return <Box flexDirection="column" />

  return (
    <Box flexDirection="column" width={width} height={height}>
      {grid.map((row, r) => {
        const runs: { text: string; color?: string; bg?: string }[] = []
        const end = row.reduce((n, g, i) => (g ? i + 1 : n), 0)
        for (let x = 0; x < end; x++) {
          const g = row[x]
          const last = runs[runs.length - 1]
          if (last && last.color === g?.color && last.bg === g?.bg) last.text += g?.ch ?? ' '
          else runs.push({ text: g?.ch ?? ' ', color: g?.color, bg: g?.bg })
        }

        return (
          <Box key={`r${r}`} flexDirection="row" height={1}>
            {runs.map((run, i) => (
              <Box key={`t${i}`} flexDirection="row" height={1}>
                <Text color={run.color} backgroundColor={run.bg}>
                  {run.text}
                </Text>
              </Box>
            ))}
          </Box>
        )
      })}
    </Box>
  )
}
