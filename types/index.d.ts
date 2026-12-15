export type MonkeyMode = 'idle' | 'working' | 'done' | 'oops'
export type Act = 'walk' | 'sit' | 'scratch' | 'sleep' | 'travel'
// Dove sta e cosa fa la scimmietta: lo stato che il suo timer fa avanzare.
export type Pet = {
  x: number
  y: number // righe tra i piedi e il fondo del riquadro
  dir: 1 | -1
  act: Act
  left: number // battiti rimasti della posa corrente
  t: number
  idle: number // battiti passati a riposo, per addormentarsi
  blink: number // battiti rimasti a occhi chiusi
  tx: number // la meta di un viaggio ('travel')
  ty: number
}

declare module 'claude-code' {
  interface PluginState {
    scimmietta: {
      mode: MonkeyMode
      isHidden: boolean
      tool: string | null
      // Le superfici dove il riquadro animato non è partito: lì si usa la riserva.
      broken: string[]
      pet: Shaped<Pet>
      // Nelle app: alta definizione accesa con /scimmietta hd.
      hd: boolean
    }
  }
}
