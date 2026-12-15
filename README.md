# Scimmietta 🐒

Una piccola scimmietta in pixel art che gira per la pagina di Claude Code. È 16×14 pixel
(nel terminale con mezzi blocchi ▀ ▄ colorati); nelle app si può accendere l'alta definizione
(32×28 pixel, con luci e ombre sul pelo) con `/scimmietta hd`.

- Ogni tanto si arrampica e va in un altro punto della pagina, più in alto o più in basso.
- A riposo passeggia (camminata in quattro fasi, coda che ondeggia, sbatte le palpebre), ogni tanto
  si siede, si gratta la testa con un "?" o cambia idea e torna indietro.
- Dopo un minuto senza lavoro si siede e si addormenta (z Z z); si sveglia appena Claude riparte.
- Mentre Claude risponde o usa strumenti saltella facendo girare una banana e mostra
  "Sto lavorando…", con il nome dello strumento in uso (es. "Sto lavorando… · Bash").
- Quando Claude ha finito esulta a braccia in alto con "Fatto!" e stelline colorate.
- Se la risposta viene interrotta o finisce in errore fa il broncio con "Ops!".

Cammina solo dove non c'è testo sotto (se non trova spazio sparisce), non toglie spazio al prompt
e non ha gestori di clic. Compare nel terminale (layout a schermo intero) e nella scheda Code
dell'app desktop.

Comando: `/scimmietta` (alterna), `/scimmietta nascondi`, `/scimmietta mostra`. La scelta viene ricordata.
Nelle app `/scimmietta hd` accende o spegne l'alta definizione (32×28 pixel); di base è spenta,
perché è molto più pesante da disegnare.

## Installazione

Nel terminale (Claude Code):

```
/plugin install scimmietta --marketplace bennychef/scimmietta-animata-per-claude
```

oppure da riga di comando:

```bash
claude plugin install scimmietta --marketplace bennychef/scimmietta-animata-per-claude
```

Nell'app desktop: tasto **+** accanto al riquadro del prompt → **Plugins** → **Add marketplace**,
scrivi `bennychef/scimmietta-animata-per-claude`, poi **Add plugin** su *scimmietta*.

Per disinstallarla: `/plugin uninstall scimmietta` (o `claude plugin uninstall scimmietta`).
