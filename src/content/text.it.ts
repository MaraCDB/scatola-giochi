import type { SoundId } from '../audio/synth';
import type { AvatarId, BoxStyle, ItemId } from '../data/model';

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

export const TEXT = {
  appName: 'La scatola dei giochi',
  developmentNotice: 'Gioco in sviluppo! Se vuoi saperne di più o commissionarmene uno, vai su www.maramelchiori.it',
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
  muteSound: 'Togli il suono',
  unmuteSound: 'Rimetti il suono',
  turnUpright: 'Gira il telefono in verticale',
  snakesName: 'Scale e Serpenti',
  memoryName: 'Memory',
  seatTable: 'Al tavolo',
  guest: 'Ospite',
  robot: 'Robot',
  addGuest: 'Aggiungi un ospite',
  removeSeat: 'Togli',
  boardSizes: { small: 'Tabellone piccolo', medium: 'Tabellone medio', large: 'Tabellone grande' },
  memorySizes: { small: '6 carte', medium: '12 carte', large: '16 carte' },
  lockedSize: (size: string) => `${size}, chiuso`,
  startGame: 'Comincia la partita',
  resumeGame: 'Continua la partita',
  newGame: 'Nuova partita',
  rollDie: 'Tira il dado',
  backToBox: 'Torna alla scatola',
  playAgain: 'Gioca ancora',
  turnResult: (name: string, roll: number, cell: number) => `${name} fa ${roll} e arriva alla casella ${cell}.`,
  ladderJump: (cell: number) => `Scala! Sali alla casella ${cell}.`,
  slideJump: (cell: number) => `Scivolo! Scendi alla casella ${cell}.`,
  gooseFinish: 'ARRIVO',
  restingMark: 'zZz',
  nextPlayer: (name: string) => `Ora gioca ${name}.`,
  congratulations: (names: string[]) => `Congratulazioni, ${new Intl.ListFormat('it').format(names)}!`,
  robotWon: 'Ha vinto il robot!',
  anotherGame: 'Facciamo un’altra partita?',
  starsWon: (stars: number) => (stars === 1 ? 'Una stella in più!' : `${stars} stelle in più!`),
  levelStatus: (level: number, earned: number, needed: number) => `Livello ${level}. Stelle: ${earned} di ${needed}.`,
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
  frames: { plain: 'Semplice', rope: 'Corda', dots: 'Pois' },
  backgrounds: { plain: 'Semplice', meadow: 'Prato', night: 'Notte' },
  items: ITEM_NAMES,
} as const;
