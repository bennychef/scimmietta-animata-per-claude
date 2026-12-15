import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, Timer } from 'claude-code'

import type { MonkeyMode, Pet } from '../types'
import { drawFlat, drawScene, HEADROOM, initialPet, ROWS, scene, stepPet, SW } from './pixel'

// Lo stato che il disegno legge: cosa fa Claude e se la scimmietta è nascosta.
const mode = atom({ plugin: 'scimmietta', key: 'mode' } as const, 'idle' as MonkeyMode)
const isHidden = atom({ plugin: 'scimmietta', key: 'isHidden' } as const, false)
// Nelle app, l'alta definizione: spenta finché non la si accende con /scimmietta hd.
const hd = atom({ plugin: 'scimmietta', key: 'hd' } as const, false)
// Lo strumento in corso, mostrato nel fumetto mentre lavoro.
const tool = atom({ plugin: 'scimmietta', key: 'tool' } as const, null as string | null)

// Dove il riquadro animato non è partito, e il passo della scimmietta di riserva.
const broken = atom({ plugin: 'scimmietta', key: 'broken' } as const, [] as string[])
// La riserva gira in una fascia alta quanto la pagina sul bordo destro, dove
// di solito non c'è testo (lì non sa dove sia il testo).
const STRIP = 36
const pet = atom({ plugin: 'scimmietta', key: 'pet' } as const, initialPet(STRIP) as Pet, { shape: 'pet-2' })
const STEP_MS = 150
// L'altezza della pagina, come l'ha misurata l'ultimo disegno.
// La riserva si disegna in un riquadro basso (come nella 0.3.1, che le app
// mostrano bene) e sale o scende spostando tutto il riquadro: `maxLift` è
// quante righe può salire, come l'ha misurato l'ultimo disegno.
const BOX_ROWS = ROWS + HEADROOM
const MAX_LIFT = 30
let maxLift = 0
// Righe lasciate libere sopra il riquadro dei messaggi: lì l'app mette i suoi
// pulsanti (come "Pubblica su GitHub") e taglia tutto quello che c'è sotto.
const CLEAR = 3
const stripArea = () => ({
  cols: STRIP,
  rows: BOX_ROWS + maxLift,
  fits: (x: number, y: number) => x >= 0 && x <= STRIP - SW && y >= 0 && y <= maxLift,
})

// `mcp__server__strumento` diventa `strumento`; i nomi lunghi vengono accorciati.
const shortName = (name: string) => {
  const last = name.split('__').pop() ?? name

  return last.length > 16 ? `${last.slice(0, 15)}…` : last
}

// Quanto dura l'esultanza dopo una risposta, e il broncio dopo un'interruzione.
const CHEER_MS = 4000
const OOPS_MS = 3000
// La zona in cui gira: tutta l'altezza disponibile, fino a un massimo; al
// minimo il corpo con lo spazio sopra.
const PAGE_ROWS = 80
// Basta lo spazio del corpo: fumetto e banana si tagliano se manca posto.
const MIN_ROWS = ROWS

// Diagnosi per /scimmietta stato: cosa ha fatto l'ultimo disegno.
let diag = { renders: 0, surface: '-', rows: 0, cols: 0, branch: 'nessun disegno', fault: '-' }
// /scimmietta prova: al posto della scimmietta una scritta semplice, per vedere
// se il riquadro fluttuante compare.
let probe = false

// Il timer della riserva: parte solo se serve, una volta per caricamento.
let ticking: Timer | undefined

function tick($: EngineInterface) {
  ticking ??= $.clock.every(STEP_MS, () => {
    void (async () => {
      if (await read($, isHidden)) return
      const now = await read($, mode)
      await update($, pet, p => stepPet(p, now, STEP_MS, stripArea()))
    })()
  })
}

export const register: Register = on => {
  // Ogni fine turno riceve un numero: un timer vecchio non spegne un'esultanza nuova.
  let cheer = 0

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'scimmietta',
      description: 'Mostra o nasconde la scimmietta (argomenti: mostra, nascondi, hd, stato, prova)',
    })
    const saved = await $.store.get('isHidden')
    await update($, isHidden, () => saved === true)
    const savedHd = await $.store.get('hd')
    await update($, hd, () => savedHd === true)
    if ((await read($, broken)).length > 0) tick($)

    return next(e)
  })

  on('command.run', { command: 'scimmietta' }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()
    if (arg === 'hd') {
      const isHd = !(await read($, hd))
      await update($, hd, () => isHd)
      await $.store.set('hd', isHd)

      return {
        text: isHd
          ? '🔍 Alta definizione accesa (nelle app). Se la scimmietta non si vede bene, scrivi di nuovo /scimmietta hd.'
          : '🐒 Alta definizione spenta: disegno leggero.',
      }
    }
    if (arg === 'stato' || arg === 'status') {
      const d = diag
      return {
        text: [
          'scimmietta 0.4.5',
          `nascosta: ${await read($, isHidden)} · hd: ${await read($, hd)} · prova: ${probe}`,
          `disegni: ${d.renders} · superficie: ${d.surface} · spazio: ${d.rows} righe × ${d.cols} colonne`,
          `ultimo esito: ${d.branch}`,
          `riserva su: ${(await read($, broken)).join(', ') || 'nessuna'} · errore: ${d.fault}`,
        ].join('\n'),
      }
    }
    if (arg === 'prova' || arg === 'test') {
      probe = !probe
      // Cambiare lo stato fa ridisegnare subito.
      cheer += 1
      const mine = cheer
      await update($, mode, () => 'done')
      $.clock.after(CHEER_MS, () => {
        if (mine === cheer) void update($, mode, () => 'idle')
      })
      return { text: probe ? 'Prova accesa: sopra il prompt, a destra: A (scritta gialla), B (rettangolo metà rosso e metà blu) e sotto la scimmietta ferma.' : 'Prova spenta.' }
    }
    const wasHidden = await read($, isHidden)
    const hide =
      arg === 'nascondi' || arg === 'hide' || arg === 'off'
        ? true
        : arg === 'mostra' || arg === 'show' || arg === 'on'
          ? false
          : !wasHidden
    await update($, isHidden, () => hide)
    await $.store.set('isHidden', hide)

    return {
      text: hide
        ? '🙈 Scimmietta nascosta. Scrivi /scimmietta per farla tornare.'
        : '🐒 Scimmietta di nuovo in giro!',
    }
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      cheer += 1
      await update($, mode, () => 'working')
    }

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      cheer += 1
      const mine = cheer
      // Una risposta si festeggia; un'interruzione o un errore fanno il broncio.
      const isCheer = e.reason === 'answer'
      await update($, tool, () => null)
      await update($, mode, () => (isCheer ? 'done' : 'oops'))
      $.clock.after(isCheer ? CHEER_MS : OOPS_MS, () => {
        if (mine === cheer) {
          void update($, mode, () => 'idle')
        }
      })
    }

    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    if (e.agentId !== undefined) {
      return next(e)
    }
    const name = shortName(e.tool)
    await update($, tool, () => name)
    try {
      return await next(e)
    } finally {
      await update($, tool, current => (current === name ? null : current))
    }
  })

  // Il riquadro animato non è partito su una superficie (per esempio l'app che
  // non riesce a scaricarne il modulo): da lì in poi si usa la riserva, e lo si dice.
  on('ui.fault', async ($, e, next) => {
    if (e.element === 'scimmietta') {
      const list = await read($, broken)
      diag.fault = `${e.surface} ${e.phase}: ${e.reason}`
      if (!list.includes(e.surface)) {
        await update($, broken, l => [...l, e.surface])
        $.ui.log(
          `scimmietta: animazione completa non disponibile su ${e.surface} (${e.phase}: ${e.reason}); uso la versione semplice`,
        )
      }
      tick($)
    }

    return next(e)
  })

  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    diag.renders += 1
    diag.surface = e.surface
    diag.rows = e.props.floatRows
    diag.cols = e.props.floatColumns
    if (await read($, isHidden)) {
      diag.branch = 'nascosta'
      return next(e)
    }
    const height = Math.min(PAGE_ROWS, e.props.floatRows)
    const width = e.props.floatColumns - 2
    if (probe) {
      diag.branch = 'prova'
      const { Box, Text } = $.ui.resolve(e)
      return (
        <Box position="absolute" anchor="above" bottom={CLEAR} right={0} width={STRIP} height={2 + BOX_ROWS} flexDirection="column">
          <Text color="#000000" backgroundColor="#ffd84a">A testo</Text>
          <Box flexDirection="row" height={1}>
            <Text>B </Text>
            <Box flexDirection="column" width={10} height={1}>
              <Box height="50%" width={10} backgroundColor="#ff4444" />
              <Box height="50%" width={10} backgroundColor="#4488ff" />
            </Box>
          </Box>
          {drawFlat({ Box, Text }, scene(initialPet(STRIP), 'idle', null, { cols: STRIP, rows: BOX_ROWS }, true), STRIP, BOX_ROWS)}
        </Box>
      )
    }
    if (height < MIN_ROWS || width < SW + 2) {
      diag.branch = 'spazio troppo piccolo'
      return next(e)
    }

    // Il riquadro fluttuante esiste nel terminale e nell'app desktop.
    if (e.surface !== 'terminal' && e.surface !== 'desktop') {
      diag.branch = 'superficie non supportata'
      return next(e)
    }
    const stored = await read($, mode)
    const now: MonkeyMode = e.props.isWorking ? 'working' : stored === 'working' ? 'idle' : stored
    const running = now === 'working' ? await read($, tool) : null
    const { Box, Text, Client } = $.ui.resolve(e)
    if ((await read($, broken)).includes(e.surface)) {
      const cols = Math.min(width, STRIP)
      const rows = Math.min(BOX_ROWS, height)
      maxLift = Math.max(0, Math.min(MAX_LIFT, e.props.floatRows - rows - CLEAR))
      const p = await read($, pet)
      const lift = CLEAR + Math.max(0, Math.min(p.y, maxLift))
      const sc = scene({ ...p, y: 0 }, now, running, { cols, rows }, false)
      diag.branch = `riserva (${cols}×${rows}, su di ${lift})`

      return (
        <Box position="absolute" anchor="above" bottom={lift} right={0} width={cols} height={rows}>
          {e.surface === 'desktop' && !(await read($, hd))
            ? drawFlat({ Box, Text }, sc, cols, rows)
            : drawScene({ Box, Text }, sc, e.surface, undefined, await read($, hd))}
        </Box>
      )
    }

    // Una cella di larghezza 0: non toglie spazio al prompt. Il riquadro
    // fluttuante copre la pagina sopra il prompt, e la scimmietta al suo
    // interno gira solo dove non c'è testo sotto.
    diag.branch = `animazione completa (${width}×${height})`
    return (
      <Box position="absolute" anchor="above" right={0} width={width} height={height}>
        <Client
          key="scimmietta"
          module="./monkey.tsx"
          width={width}
          height={height}
          props={{ mode: now, tool: running, surface: e.surface, hd: await read($, hd) }}
        />
      </Box>
    )
  })
}
