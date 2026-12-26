# La scatola dei giochi

Giochi da tavolo senza pubblicità per bambini di 3-6 anni.

È un'app web scritta in Preact e TypeScript, pensata per chi non sa ancora leggere.

## Requisiti

Node 22.24.0 (indicata in `.nvmrc`).

## Comandi

| Comando | Cosa fa |
| --- | --- |
| `npm ci` | installa le dipendenze |
| `npm run dev` | avvia il server di sviluppo, raggiungibile anche dalla rete locale |
| `npm test` | esegue i test |
| `npm run lint` | controlla il codice con ESLint |
| `npm run typecheck` | controlla i tipi |
| `npm run build` | crea la versione da pubblicare in `dist/` |
| `npm run preview` | serve in locale la versione creata |
| `npm run images:prepare` | ritaglia e alleggerisce le immagini originali e le mette in `src/assets/art/` |

La variabile `PUBLISH_BASE_PATH` imposta il percorso sotto cui viene pubblicata l'app (predefinito `/`).
