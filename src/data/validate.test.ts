import { describe, expect, it } from 'vitest';
import { CURRENT_VERSION, emptyAppData, type AppData, type GameSize, type Profile } from './model';
import { upgradeAndValidate } from './validate';

function createProfile(id: string): Profile {
  return {
    id,
    name: 'Sofia',
    avatar: 'cat',
    pawn: 'wood-cat',
    startStyle: 'tin',
    secondStyle: null,
    boxStyle: 'tin',
    frame: 'plain',
    background: 'plain',
    slots: ['die', null, null, null, null, null],
    stars: 3,
    celebratedLevel: 2,
    celebratedRewards: ['cat'],
    savedGames: {
      snakes: {
        size: 'small',
        seats: [
          { kind: 'profile', profileId: id, avatar: 'cat', pawn: 'wood-cat' },
          { kind: 'bot', avatar: 'cow', pawn: 'wood-cow' },
        ],
        positions: [1, 36],
        turn: 0,
        winner: 1,
      },
      memory: {
        size: 'small',
        seats: [
          { kind: 'profile', profileId: id, avatar: 'cat', pawn: 'wood-cat' },
          { kind: 'guest', avatar: 'dragon', pawn: 'wood-dragon' },
        ],
        cards: ['cat', 'die', 'cat', 'die', 'cow', 'cow'],
        matchedBy: [0, null, 0, null, null, null],
        faceUp: [1],
        turn: 1,
      },
    },
    createdAt: '2026-12-25T10:00:00.000Z',
  };
}

function createDocument(): AppData {
  return { ...emptyAppData(), profiles: [createProfile('first')] };
}

function createVersion1Document(): unknown {
  const withoutPawns = JSON.stringify(createDocument(), (key, value) => (key === 'pawn' ? undefined : value));
  return { ...JSON.parse(withoutPawns), version: 1 };
}

function createDocumentWith(path: string, value: unknown, document: unknown = createDocument()): unknown {
  const keys = path.split('.');
  const lastKey = keys.pop()!;
  const parent = keys.reduce(
    (node, key) => node[key] as Record<string, unknown>,
    document as Record<string, unknown>,
  );
  parent[lastKey] = value;
  return document;
}

const snakes = 'profiles.0.savedGames.snakes';
const memory = 'profiles.0.savedGames.memory';
const guest = { kind: 'guest', avatar: 'cat', pawn: 'wood-cat' };

function createSnakesEntry(size: unknown, positions: unknown, winner: number | null = null): unknown {
  return { ...createProfile('first').savedGames.snakes, size, positions, winner };
}

function createVersion2Document(entry: unknown): unknown {
  return createDocumentWith(snakes, entry, { ...createDocument(), version: 2 });
}

describe('upgradeAndValidate', () => {
  it('accepts a full document', () => {
    const document = createDocument();

    expect(upgradeAndValidate(document)).toEqual({ status: 'ok', data: document });
  });

  it.each<[string, string, unknown]>([
    ['a seat of a deleted profile', `${snakes}.seats.0.profileId`, 'deleted'],
    ['an unknown celebrated reward', 'profiles.0.celebratedRewards', ['from-the-future']],
    ['a name of 20 characters', 'profiles.0.name', 'a'.repeat(20)],
    ['six profiles', 'profiles', ['a', 'b', 'c', 'd', 'e', 'f'].map(createProfile)],
    ['a second style', 'profiles.0.secondStyle', 'print'],
    ['no saved games', 'profiles.0.savedGames', { snakes: null, memory: null }],
    ['a game without winner', `${snakes}.winner`, null],
    ['the last cell of the large board', snakes, { size: 'large', seats: [guest, guest], positions: [1, 80], turn: 1, winner: null }],
    ['a memory game of one player', memory, { size: 'small', seats: [guest], cards: ['cat', 'cat', 'die', 'die', 'cow', 'cow'], matchedBy: [null, null, null, null, null, null], faceUp: [0, 1], turn: 0 }],
    ['the lowest volume', 'settings.volume', 0],
    ['the highest volume', 'settings.volume', 1],
    ['a last export date', 'lastExportAt', '2026-12-25T10:00:00.000Z'],
  ])('accepts %s', (_, path, value) => {
    expect(upgradeAndValidate(createDocumentWith(path, value)).status).toBe('ok');
  });

  it.each([7, '', null, {}])('drops a last child of %j and keeps the profiles', (lastProfileId) => {
    const document = createDocument();

    expect(upgradeAndValidate({ ...document, lastProfileId })).toEqual({ status: 'ok', data: document });
  });

  it('keeps the last child who played', () => {
    const document = { ...createDocument(), lastProfileId: 'first' };

    expect(upgradeAndValidate(document)).toEqual({ status: 'ok', data: document });
  });

  it('reports a newer version', () => {
    expect(upgradeAndValidate(createDocumentWith('version', CURRENT_VERSION + 1))).toEqual({ status: 'newer' });
  });

  it('upgrades a version 1 document with a pawn for every profile and saved seat', () => {
    expect(upgradeAndValidate(createVersion1Document())).toEqual({ status: 'ok', data: createDocument() });
  });

  it.each<[GameSize, number[], number[]]>([
    ['small', [1, 36], [1, 36]],
    ['medium', [48, 64], [45, 60]],
    ['medium', [1, 63], [1, 59]],
    ['large', [99, 100], [79, 80]],
  ])('moves a saved %s game of version 2 from %j to %j', (size, before, after) => {
    expect(upgradeAndValidate(createVersion2Document(createSnakesEntry(size, before)))).toEqual({
      status: 'ok',
      data: createDocumentWith(snakes, createSnakesEntry(size, after)),
    });
  });

  it('keeps a won game won, on the last cell of its new board', () => {
    expect(upgradeAndValidate(createVersion2Document(createSnakesEntry('medium', [64, 12], 0)))).toEqual({
      status: 'ok',
      data: createDocumentWith(snakes, createSnakesEntry('medium', [60, 11], 0)),
    });
  });

  it('keeps a child without a saved game of version 2', () => {
    expect(upgradeAndValidate(createVersion2Document(null))).toEqual({
      status: 'ok',
      data: createDocumentWith(snakes, null),
    });
  });

  it('keeps the silver pawns of a version 2 document', () => {
    const withSilverPawns = (document: unknown) =>
      createDocumentWith(
        `${snakes}.seats.0.pawn`,
        'silver-cat',
        createDocumentWith('profiles.0.pawn', 'silver-cat', document),
      );

    expect(upgradeAndValidate(withSilverPawns({ ...createDocument(), version: 2 }))).toEqual({
      status: 'ok',
      data: withSilverPawns(createDocument()),
    });
  });

  it('does not move a saved large game of the current version a second time', () => {
    const createLargeDocument = () => createDocumentWith(snakes, createSnakesEntry('large', [79, 80]));

    expect(upgradeAndValidate(createLargeDocument())).toEqual({ status: 'ok', data: createLargeDocument() });
  });

  it.each<[GameSize, number[], number[]]>([
    ['medium', [48, 64], [45, 60]],
    ['large', [99, 100], [79, 80]],
  ])('takes a version 1 %s game through both steps', (size, before, after) => {
    const raw = createDocumentWith(`${snakes}.positions`, before, createVersion1Document());

    expect(upgradeAndValidate(createDocumentWith(`${snakes}.size`, size, raw))).toEqual({
      status: 'ok',
      data: createDocumentWith(snakes, createSnakesEntry(size, after, 1)),
    });
  });

  it.each<[string, unknown, unknown]>([
    ['a position before the board', 'medium', [0, 1]],
    ['a position beyond the old medium board', 'medium', [65, 1]],
    ['a position beyond the old small board', 'small', [37, 1]],
    ['a position beyond the old large board', 'large', [101, 1]],
    ['a fractional position', 'medium', [12.5, 1]],
    ['positions that are not a list', 'medium', 'lost'],
    ['an unknown size', 'huge', [1, 1]],
    ['a size that cannot become a text', { toString: 1, valueOf: 1 }, [1, 1]],
  ])('keeps wrong data of version 2 wrong without throwing: %s', (_, size, positions) => {
    const raw = createVersion2Document(createSnakesEntry(size, positions));

    expect(upgradeAndValidate(raw)).toEqual({ status: 'invalid' });
    expect(upgradeAndValidate(raw, { canDropBrokenGames: true })).toEqual({
      status: 'ok',
      data: createDocumentWith(snakes, null),
    });
  });

  it.each<[string, string, unknown]>([
    ['profiles that are not a list', 'profiles', 'lost'],
    ['a profile that is not an object', 'profiles.0', null],
    ['an unknown avatar', 'profiles.0.avatar', 'wolf'],
    ['saved games that are not a record', 'profiles.0.savedGames', 'lost'],
    ['a saved game that is not an object', snakes, 7],
    ['seats that are not a list', `${snakes}.seats`, {}],
    ['a seat that is not an object', `${memory}.seats.0`, null],
    ['an unknown seat avatar', `${snakes}.seats.0.avatar`, 'wolf'],
  ])('rejects without throwing a broken version 1 document: %s', (_, path, value) => {
    const raw = createDocumentWith(path, value, createVersion1Document());

    expect(upgradeAndValidate(raw)).toEqual({ status: 'invalid' });
  });

  it('drops a broken game of a version 1 document and keeps the upgraded child', () => {
    const raw = createDocumentWith(`${snakes}.seats.0`, null, createVersion1Document());
    const profile = createProfile('first');

    expect(upgradeAndValidate(raw, { canDropBrokenGames: true })).toEqual({
      status: 'ok',
      data: { ...createDocument(), profiles: [{ ...profile, savedGames: { ...profile.savedGames, snakes: null } }] },
    });
  });

  it.each<[string, string, unknown]>([
    ['a profile with an unknown pawn', 'profiles.0.pawn', 'silver-wolf'],
    ['a profile with a pawn of an unknown material', 'profiles.0.pawn', 'gold-cat'],
    ['a profile without pawn', 'profiles.0.pawn', undefined],
    ['a seat with an unknown pawn', `${snakes}.seats.0.pawn`, 'silver-wolf'],
    ['a seat without pawn', `${memory}.seats.1.pawn`, undefined],
  ])('rejects an unknown pawn: %s', (_, path, value) => {
    expect(upgradeAndValidate(createDocumentWith(path, value))).toEqual({ status: 'invalid' });
  });

  it('accepts a silver pawn', () => {
    expect(upgradeAndValidate(createDocumentWith('profiles.0.pawn', 'silver-dragon')).status).toBe('ok');
  });

  it.each<[string, unknown]>([
    ['nothing', undefined],
    ['null', null],
    ['a text', 'data'],
    ['a list', []],
    ['an empty object', {}],
  ])('rejects %s as a document', (_, raw) => {
    expect(upgradeAndValidate(raw)).toEqual({ status: 'invalid' });
  });

  it.each<[string, string, unknown]>([
    ['a missing version', 'version', undefined],
    ['a version of zero', 'version', 0],
    ['a fractional version', 'version', 1.5],
    ['a text version', 'version', '1'],
    ['profiles that are not a list', 'profiles', {}],
    ['a profile that is not an object', 'profiles.0', null],
    ['more than six profiles', 'profiles', ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(createProfile)],
    ['a repeated profile id', 'profiles', [createProfile('a'), createProfile('a')]],
    ['an empty id', 'profiles.0.id', ''],
    ['an empty name', 'profiles.0.name', ''],
    ['a name of spaces', 'profiles.0.name', '   '],
    ['a name over 20 characters', 'profiles.0.name', 'a'.repeat(21)],
    ['an unknown avatar', 'profiles.0.avatar', 'wolf'],
    ['an unknown start style', 'profiles.0.startStyle', 'wood'],
    ['an unknown second style', 'profiles.0.secondStyle', 'wood'],
    ['an unknown box style', 'profiles.0.boxStyle', 'wood'],
    ['an unknown frame', 'profiles.0.frame', 'gold'],
    ['an unknown background', 'profiles.0.background', 'sea'],
    ['an unknown item', 'profiles.0.slots.1', 'ball'],
    ['five slots', 'profiles.0.slots', [null, null, null, null, null]],
    ['seven slots', 'profiles.0.slots', [null, null, null, null, null, null, null]],
    ['the same item in two slots', 'profiles.0.slots.1', 'die'],
    ['negative stars', 'profiles.0.stars', -1],
    ['fractional stars', 'profiles.0.stars', 1.5],
    ['a celebrated level of zero', 'profiles.0.celebratedLevel', 0],
    ['a celebrated reward that is not a text', 'profiles.0.celebratedRewards', [1]],
    ['missing saved games', 'profiles.0.savedGames', undefined],
    ['a missing snakes entry', snakes, undefined],
    ['an invalid creation date', 'profiles.0.createdAt', 'yesterday'],
    ['missing settings', 'settings', undefined],
    ['a muted flag that is not a boolean', 'settings.muted', 'no'],
    ['a volume below 0', 'settings.volume', -0.1],
    ['a volume above 1', 'settings.volume', 1.1],
    ['an invalid export date', 'lastExportAt', 'never'],
    ['an unknown snakes size', `${snakes}.size`, 'huge'],
    ['one snakes seat', snakes, { size: 'small', seats: [guest], positions: [1], turn: 0, winner: null }],
    ['five snakes seats', snakes, { size: 'small', seats: Array(5).fill(guest), positions: [1, 1, 1, 1, 1], turn: 0, winner: null }],
    ['an unknown seat kind', `${snakes}.seats.0.kind`, 'robot'],
    ['an unknown seat avatar', `${snakes}.seats.0.avatar`, 'wolf'],
    ['a profile seat without id', `${snakes}.seats.0.profileId`, undefined],
    ['fewer positions than seats', `${snakes}.positions`, [1]],
    ['a position before the board', `${snakes}.positions.0`, 0],
    ['a position beyond the board', `${snakes}.positions.0`, 41],
    ['a snakes turn beyond the seats', `${snakes}.turn`, 2],
    ['a winner beyond the seats', `${snakes}.winner`, 2],
    ['an unknown memory size', `${memory}.size`, 'huge'],
    ['no memory seats', `${memory}.seats`, []],
    ['five memory seats', `${memory}.seats`, Array(5).fill(guest)],
    ['a bot in a memory game', `${memory}.seats.1.kind`, 'bot'],
    ['cards that do not match the size', `${memory}.size`, 'medium'],
    ['an unknown card', `${memory}.cards`, ['ball', 'die', 'ball', 'die', 'cow', 'cow']],
    ['cards that are not in pairs', `${memory}.cards.5`, 'fish'],
    ['an item on four cards', `${memory}.cards`, ['cat', 'die', 'cat', 'die', 'cat', 'cat']],
    ['fewer matches than cards', `${memory}.matchedBy`, [0, null, 0, null, null]],
    ['a match of a missing seat', `${memory}.matchedBy`, [2, null, 2, null, null, null]],
    ['a half matched pair', `${memory}.matchedBy.2`, null],
    ['a pair matched by two seats', `${memory}.matchedBy.2`, 1],
    ['three cards face up', `${memory}.faceUp`, [1, 3, 4]],
    ['the same card face up twice', `${memory}.faceUp`, [1, 1]],
    ['a matched card face up', `${memory}.faceUp`, [0]],
    ['a face up card beyond the deck', `${memory}.faceUp`, [6]],
    ['a memory turn beyond the seats', `${memory}.turn`, 2],
  ])('rejects wrong content: %s', (_, path, value) => {
    expect(upgradeAndValidate(createDocumentWith(path, value))).toEqual({ status: 'invalid' });
  });

  it.each<[string, string, unknown, AppData['profiles'][number]['savedGames']]>([
    ['a broken snakes game', `${snakes}.turn`, 9, { snakes: null, memory: createProfile('first').savedGames.memory }],
    ['a broken memory game', `${memory}.cards`, ['cat'], { snakes: createProfile('first').savedGames.snakes, memory: null }],
    ['a snakes game of the wrong shape', snakes, 'lost', { snakes: null, memory: createProfile('first').savedGames.memory }],
    ['a memory game of the wrong shape', memory, [], { snakes: createProfile('first').savedGames.snakes, memory: null }],
    ['missing saved games', 'profiles.0.savedGames', undefined, { snakes: null, memory: null }],
    ['saved games that are not a record', 'profiles.0.savedGames', 'lost', { snakes: null, memory: null }],
  ])('keeps every child when one saved game is broken: %s', (_, path, value, savedGames) => {
    const second = createProfile('second');
    const raw = createDocumentWith(path, value) as AppData;
    raw.profiles.push(second);

    expect(upgradeAndValidate(raw)).toEqual({ status: 'invalid' });
    expect(upgradeAndValidate(raw, { canDropBrokenGames: true })).toEqual({
      status: 'ok',
      data: { ...createDocument(), profiles: [{ ...createProfile('first'), savedGames }, second] },
    });
  });

  it('stays strict about the rest of the document when broken games can be dropped', () => {
    const raw = createDocumentWith('profiles.0.stars', -1);

    expect(upgradeAndValidate(raw, { canDropBrokenGames: true })).toEqual({ status: 'invalid' });
  });
});
