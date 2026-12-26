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
  nameQuestion: 'Chi gioca?',
  nameLabel: 'Nome del bambino',
  next: 'Avanti',
  emptyName: 'Scrivi un nome per continuare.',
  chooseAvatar: 'Scegli il personaggio',
  chooseStyle: 'Scegli la scatola',
  back: 'Indietro',
  leaveBox: 'Torna alla scelta del giocatore',
  addProfile: 'Aggiungi un bambino',
  emptySlot: 'Posto libero',
  storageProblems: {
    'not-saved': 'Attenzione: su questo dispositivo non si riesce a salvare. Chiudendo l’app le novità andranno perse.',
    unreadable: 'Attenzione: i dati salvati non si leggono. Ne è stata tenuta una copia e si riparte da capo.',
  },
} as const;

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
