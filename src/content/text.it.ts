import type { SoundId } from '../audio/synth';
import type { AvatarId, BackgroundId, BoxStyle, FrameId, ItemId, PawnFigure, PawnId, PawnMaterial } from '../data/model';
import type { GooseSpecial } from './goose-boards';

export const ITEM_NAMES: Readonly<Record<ItemId, string>> = {
  die: 'Dado',
  cat: 'Gatto',
  yarn: 'Gomitolo',
  cow: 'Mucca',
  dragon: 'Drago',
  crown: 'Corona',
  rocket: 'Razzo',
  fish: 'Pesce',
  car: 'Macchina',
  hen: 'Gallina',
  castle: 'Castello',
  rainbow: 'Arcobaleno',
};

export const AVATAR_NAMES: Readonly<Record<AvatarId, string>> = {
  cat: 'Gatto',
  cow: 'Mucca',
  dragon: 'Drago',
  rabbit: 'Coniglio',
};

export const STYLE_NAMES: Readonly<Record<BoxStyle, string>> = {
  tin: 'Scatola di latta',
  cardboard: 'Scatola di cartone',
  print: 'Gioco stampato',
};

export const FRAME_NAMES: Readonly<Record<FrameId, string>> = {
  plain: 'Semplice',
  rope: 'Corda',
  dots: 'Pois',
};

export const BACKGROUND_NAMES: Readonly<Record<BackgroundId, string>> = {
  plain: 'Semplice',
  meadow: 'Prato',
  night: 'Notte',
};

const PAWN_FIGURE_NAMES: Readonly<Record<PawnFigure, string>> = { ...ITEM_NAMES, ...AVATAR_NAMES };

const PAWN_MATERIAL_NAMES: Readonly<Record<PawnMaterial, string>> = { wood: 'di legno', silver: 'd’argento' };

/**
 * Name of a pawn: its figure and what it is made of.
 */
export function pawnName(pawn: PawnId): string {
  const [material, figure] = pawn.split('-') as [PawnMaterial, PawnFigure];
  return `${PAWN_FIGURE_NAMES[figure]} ${PAWN_MATERIAL_NAMES[material]}`;
}

const GOOSE_EXCLAMATIONS: Readonly<Record<GooseSpecial['kind'], string>> = {
  goose: 'Un’oca!',
  bridge: 'Il ponte!',
  barn: 'Che bel fieno!',
  well: 'Sei nel pozzo!',
  fence: 'Sei nel recinto!',
  maze: 'Che labirinto!',
  puddle: 'Splash!',
};

function gooseInstruction(special: GooseSpecial, roll: number): string {
  if (special.kind === 'goose') return `Avanti ancora di ${roll}.`;
  if (!('to' in special)) return 'Riposa un turno.';
  return `${special.kind === 'bridge' ? 'Vai' : 'Torna'} alla casella ${special.to}.`;
}

export const TEXT = {
  appName: 'La scatola dei giochi',
  developmentNotice: 'Gioco in sviluppo!',
  developmentInvitation: 'Se vuoi saperne di più o commissionarmene uno, vai su',
  developmentSite: 'www.maramelchiori.it',
  nameQuestion: 'Chi gioca?',
  nameLabel: 'Nome del bambino',
  next: 'Avanti',
  emptyName: 'Scrivi un nome per continuare.',
  chooseAvatar: 'Scegli il personaggio',
  chooseStyle: 'Scegli la scatola',
  back: 'Indietro',
  leaveBox: 'Esci',
  backToLab: 'Torna al Lab',
  myProfile: 'Il mio profilo',
  myFavourites: 'I miei preferiti',
  closeProfile: 'Chiudi il profilo',
  boxOf: (name: string) => `La scatola di ${name}`,
  addProfile: 'Aggiungi un bambino',
  emptySlot: 'Posto libero',
  emptySlotOpensBackpack: 'Posto libero, apri lo zaino',
  myBackpack: 'Il mio zaino',
  myDrawer: 'Il mio cassetto',
  prizeTabs: {
    box: 'Scatole',
    item: 'Oggetti',
    frame: 'Cornici',
    background: 'Sfondi',
    avatar: 'Personaggi',
    pawn: 'Pedine',
  },
  lockedPrize: (name: string, level: number) => `${name}, si vince al livello ${level}`,
  slotsFull: 'Posti pieni: tocca quello da cambiare',
  muteSound: 'Togli il suono',
  unmuteSound: 'Rimetti il suono',
  turnUpright: 'Gira il telefono in verticale',
  snakesName: 'Scale e Serpenti',
  gooseName: 'Gioco dell’oca',
  memoryName: 'Memory',
  playersQuestion: 'Chi gioca?',
  guest: 'Ospite',
  robot: 'Robot',
  addPlayer: 'Aggiungi un giocatore',
  removeSeat: 'Togli',
  seatQuestion: 'Chi si siede?',
  close: 'Chiudi',
  boardQuestion: 'Quale tabellone?',
  cardsQuestion: 'Quante carte?',
  boardSizes: { small: 'Corto', medium: 'Medio', large: 'Lungo' },
  memorySizes: { small: '6 carte', medium: '12 carte', large: '16 carte' },
  lockedSize: (size: string) => `${size}, chiuso`,
  level: 'Livello',
  startGame: 'Gioca',
  resumeGame: 'Continua',
  newGame: 'Nuova partita',
  rollDie: 'Tira il dado',
  backToBox: 'Torna alla scatola',
  playAgain: 'Gioca ancora',
  turnResult: (name: string, roll: number, cell: number) => `${name} fa ${roll} e arriva alla casella ${cell}.`,
  ladderJump: (cell: number) => `Scala! Sali alla casella ${cell}.`,
  slideJump: (cell: number) => `Scivolo! Scendi alla casella ${cell}.`,
  gooseSpecial: (special: GooseSpecial, roll: number): [exclamation: string, instruction: string] => [
    GOOSE_EXCLAMATIONS[special.kind],
    gooseInstruction(special, roll),
  ],
  arrivesAt: (cell: number) => `Arriva alla casella ${cell}.`,
  restsTurn: (name: string) => `${name} riposa.`,
  restingName: (name: string) => `${name} riposa`,
  gooseFinish: 'ARRIVO',
  restingMark: 'zZz',
  nextPlayer: (name: string) => `Ora gioca ${name}.`,
  congratulations: (names: string[]) => `Congratulazioni, ${new Intl.ListFormat('it').format(names)}!`,
  robotWon: 'Ha vinto il robot!',
  anotherGame: 'Facciamo un’altra partita?',
  starsWon: (stars: number) => (stars === 1 ? 'Una stella in più!' : `${stars} stelle in più!`),
  levelStatus: (level: number, earned: number, needed: number) => `Livello ${level}. Stelle: ${earned} di ${needed}.`,
  levelParty: (name: string, level: number) => `${name}, livello ${level}!`,
  openParty: (level: number) => `Livello ${level}! Apri la festa`,
  prizesIntoBackpack: 'I premi vanno nello zaino',
  sheetIntoDrawer: 'Il foglio va nel cassetto',
  prizesAndSheetPutAway: 'I premi vanno nello zaino e il foglio nel cassetto',
  openParcel: (number: number) => `Apri il pacchetto ${number}`,
  wonFrame: (name: string) => `Cornice ${name}`,
  wonBackground: (name: string) => `Sfondo ${name}`,
  eitherPrize: (names: string[]) => new Intl.ListFormat('it', { type: 'disjunction' }).format(names),
  printableSheet: 'Foglio da stampare',
  print: 'Stampa',
  sheetNeeds: 'Che cosa serve',
  sheetSteps: 'Come si fa',
  allergens: (allergens: readonly string[]) => `Allergeni: ${allergens.join(', ')}`,
  adultNeeded: 'Serve un adulto',
  adultScissors: 'Le forbici le usa l’adulto.',
  gameAddress: 'lab.maramelchiori.it/scatola-giochi',
  openInSafari: 'Se la stampa non parte, apri questo indirizzo in Safari',
  copy: 'Copia',
  copied: 'Copiato',
  copyByHand: 'Tieni premuto sull’indirizzo per copiarlo',
  coveredCard: (row: number, column: number) => `Carta coperta, riga ${row}, colonna ${column}`,
  foundCard: (item: string, name: string) => `${item}, coppia di ${name}`,
  turnedCard: (item: string) => `${item}.`,
  pairFound: 'Coppia!',
  playsAgain: (name: string) => `${name} gioca ancora.`,
  storageProblems: {
    'not-saved': 'Attenzione: su questo dispositivo non si riesce a salvare. Chiudendo l’app le novità andranno perse.',
    unreadable: 'Attenzione: i dati salvati non si leggono. Ne è stata tenuta una copia e si riparte da capo.',
  },
} as const;

export const SOUND_PREVIEW_TEXT: Readonly<{ title: string; sounds: Record<SoundId, string> }> = {
  title: 'Prova dei suoni',
  sounds: {
    die: 'Dado',
    step: 'Passo',
    flip: 'Carta',
    pop: 'Coppia',
    applause: 'Applausi',
    tada: 'Ta-da',
    open: 'Scatola che si apre',
  },
};

export const PREVIEW_TEXT = {
  title: 'Prova dei tre stili',
  frame: 'Cornice',
  background: 'Sfondo',
  selected: 'in uso',
  emptySlot: TEXT.emptySlot,
  styles: STYLE_NAMES,
  items: ITEM_NAMES,
} as const;
