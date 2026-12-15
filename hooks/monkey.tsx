import type { Beneath, ClientModule, ClientSurface } from 'claude-code'

import type { MonkeyMode, Pet } from '../types'
import type { Area } from './pixel'
import { drawScene, HEADROOM, initialPet, ROWS, scene, stepPet, SW } from './pixel'

// Il riquadro animato completo: copre la pagina sopra il prompt, gira sulla
// superficie a 120 ms il battito e sa dove c'è testo sotto (`beneath`), così
// la scimmietta gira per la pagina senza coprirlo mai.
// `surface`: dove gira, per scegliere tra mezzi blocchi (terminale) e riquadri (app).
type Props = { mode: MonkeyMode; tool?: string | null; surface?: string; hd?: boolean }

const TICK_MS = 120

const overlaps = (b: Beneath, x: number, y: number, w: number, h: number) =>
  b.x < x + w && x < b.x + b.columns && b.y < y + h && y < b.y + b.rows

const isFree = (s: ClientSurface<Pet>, x: number, y: number, w: number, h: number) =>
  x >= 0 && y >= 0 && x + w <= s.columns && y + h <= s.rows && !s.beneath.some(b => overlaps(b, x, y, w, h))

// La pagina: la scimmietta sta a `x` con i piedi `y` righe sopra il fondo, e
// serve libero il suo corpo più una riga sopra la testa.
const areaOf = (s: ClientSurface<Pet>): Area => ({
  cols: s.columns,
  rows: s.rows,
  fits: (x, y) => y >= 0 && y <= s.rows - ROWS - HEADROOM && isFree(s, x, s.rows - y - ROWS - 1, SW, ROWS + 1),
})

let latest: { props: Props; surface: ClientSurface<Pet> } | undefined

const step = () => {
  if (latest === undefined) return
  const { props, surface: s } = latest
  const st = s.state
  // Nessuno guarda, o chi guarda preferisce meno movimento: resta ferma.
  if (st === undefined || !s.isWindowFocused || s.isMotionReduced) return
  // Al primo battito con le misure, si mette in basso a destra.
  const from = st.x < 0 && s.columns > 0 ? { ...st, x: Math.max(0, s.columns - SW - 2) } : st
  s.setState(stepPet(from, props.mode, TICK_MS, areaOf(s)))
}

const Monkey: ClientModule<Props, Pet> = (props, surface) => {
  latest = { props, surface }
  const { Box, Text } = surface.elements
  const st = surface.state

  if (st === undefined) {
    surface.every(TICK_MS, step)
    surface.setState(initialPet(surface.columns))

    return <Box />
  }

  const area = areaOf(surface)
  const x = st.x < 0 ? surface.columns - SW - 2 : st.x
  if (!area.fits(x, st.y)) {
    // Il testo è arrivato fin sotto di lei: sparisce finché il prossimo passo
    // non la porta in un posto libero.
    return <Box />
  }

  const region = { cols: surface.columns, rows: surface.rows }
  const sc = scene({ ...st, x }, props.mode, props.tool, region, surface.isMotionReduced)
  // Ogni tratto (corpo, fumetto, zeta, stelline) si disegna solo dove sotto è libero.
  const skip = (row: number, col: number, len: number) => !isFree(surface, col, row, len, 1)

  return (
    <Box width={surface.columns} height={surface.rows}>
      {drawScene({ Box, Text }, sc, props.surface ?? 'terminal', skip, props.hd === true)}
    </Box>
  )
}

export default Monkey
