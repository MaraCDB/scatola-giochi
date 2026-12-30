import type { SheetId } from '../data/model';

interface Instructions {
  title: string;
  facts: string;
  needs: readonly string[];
  steps: readonly string[];
  note: string;
}

export type Sheet =
  | { kind: 'coloring'; title: string }
  | (Instructions & { kind: 'recipe'; allergens: readonly [string, ...string[]]; allergenNote: string })
  | (Instructions & { kind: 'craft' | 'together'; scissors: boolean });

/**
 * Texts of the printable sheets, written for the adult. The level that wins a sheet comes from `prizeLevel`.
 */
export const SHEETS: Readonly<Record<SheetId, Sheet>> = {
  'coloring-1': { kind: 'coloring', title: 'Il gatto con il gomitolo' },
  'coloring-2': { kind: 'coloring', title: 'Il drago e il castello' },
  'recipe-1': {
    kind: 'recipe',
    title: 'Palline al cocco',
    facts: 'Circa 15 palline · 20 minuti, più 1 ora in frigo · niente fornello',
    allergens: ['glutine', 'latte'],
    allergenNote: 'Leggi l’etichetta dei biscotti: possono contenere anche uova, soia, sesamo e frutta a guscio.',
    needs: ['250 g di ricotta', '150 g di biscotti secchi', '50 g di zucchero', '100 g di cocco grattugiato'],
    steps: [
      'Chiudete i biscotti in un sacchetto e sbriciolateli con le mani.',
      'In una ciotola mescolate ricotta, zucchero, briciole e metà del cocco.',
      'Con le mani pulite fate palline grandi come una noce.',
      'Rotolate le palline nel cocco rimasto.',
      'Mettetele in frigo per almeno 1 ora.',
    ],
    note: 'Per i più piccoli schiaccia le palline e servile a pezzetti. Tienile in frigo e finitele entro il giorno dopo.',
  },
  'recipe-2': {
    kind: 'recipe',
    title: 'Yogurt arcobaleno',
    facts: '2 bicchieri · 15 minuti · niente fornello',
    allergens: ['latte'],
    allergenNote: 'Leggi le etichette e fai attenzione alle allergie alla frutta.',
    needs: [
      '300 g di yogurt bianco',
      '4 fragole',
      'Mezza banana',
      '1 kiwi maturo',
      'Una manciata di mirtilli',
      '2 bicchieri trasparenti infrangibili',
      'Un coltello a punta tonda',
      'Una forchetta',
      'Un cucchiaino',
    ],
    steps: [
      'Lavate la frutta e sbucciate la banana.',
      'L’adulto taglia la frutta a pezzetti piccoli e sbuccia il kiwi; i bambini schiacciano i mirtilli con la forchetta.',
      'Mettete in ogni bicchiere uno strato di fragole e uno di yogurt.',
      'Continuate con banana, kiwi e mirtilli, sempre con lo yogurt in mezzo.',
      'Guardate l’arcobaleno di lato e mangiatelo subito.',
    ],
    note: 'Resta vicino mentre i bambini mangiano.',
  },
  'craft-1': {
    kind: 'craft',
    title: 'Il gatto di cartone',
    facts: 'Un gatto · 20 minuti',
    scissors: true,
    needs: ['1 rotolo di carta igienica finito', '1 foglio di carta', 'Pennarelli', 'Colla stick', 'Forbici'],
    steps: [
      'Piegate verso l’interno il bordo in alto del rotolo, prima davanti e poi dietro: le due punte sono le orecchie.',
      'Colorate il rotolo come il pelo del gatto.',
      'Disegnate occhi, naso, bocca e baffi.',
      'L’adulto ritaglia una striscia di carta: è la coda.',
      'Colorate la coda e incollatela dietro.',
    ],
    note: 'Con altri rotoli potete fare tutta la famiglia.',
  },
  'craft-2': {
    kind: 'craft',
    title: 'Il memory di cartone',
    facts: '16 tessere · 30 minuti',
    scissors: true,
    needs: ['Cartoncino di un solo colore', 'Forbici', 'Colla stick', 'Righello', 'Matite colorate'],
    steps: [
      'L’adulto ritaglia 16 quadrati di 6 cm.',
      'Disegnate la stessa figura su due quadrati, fino ad avere 8 coppie.',
      'Mescolate le tessere e mettetele a faccia in giù.',
      'A turno giratene due: se sono uguali si tengono, se sono diverse si rigirano.',
      'Vince chi ha più coppie.',
    ],
    note: 'Se usi il cartone di una scatola, incolla carta bianca sul lato stampato, altrimenti le tessere si riconoscono. Con i più piccoli comincia con 4 coppie.',
  },
  'together-1': {
    kind: 'together',
    title: 'Il sentiero del serpente',
    facts: 'Da 2 giocatori in su · 15 minuti',
    scissors: false,
    needs: ['Da 8 a 10 cuscini', '1 dado', '2 calzini'],
    steps: [
      'Mettete i cuscini in fila sul pavimento, con tante curve come un serpente.',
      'Appoggiate due calzini accanto a due cuscini, uno per cuscino: sono i cuscini del serpente.',
      'A turno tirate il dado e andate avanti di altrettanti cuscini.',
      'Chi si ferma su un cuscino del serpente torna indietro di due.',
      'Chi arriva in fondo fa il verso del serpente e aiuta gli altri ad arrivare.',
    ],
    note: 'Usate un tappeto o un pavimento che non scivola, lontano dagli spigoli.',
  },
  'together-2': {
    kind: 'together',
    title: 'Caccia ai colori',
    facts: 'Da 2 giocatori in su · 15 minuti',
    scissors: false,
    needs: ['4 fogli di carta', 'Matite rossa, gialla, verde e blu', 'Oggetti di casa'],
    steps: [
      'Colorate ogni foglio di un colore e metteteli a terra.',
      'Uno dice un colore.',
      'Gli altri cercano un oggetto di quel colore e lo posano sul foglio.',
      'Chi lo trova per primo sceglie il colore dopo.',
      'Finite quando ogni foglio ha 3 oggetti, poi rimettete tutto a posto insieme.',
    ],
    note: 'Prima togli dalla stanza gli oggetti piccoli, fragili o pericolosi.',
  },
};
