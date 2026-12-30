import { describe, expect, it } from 'vitest';
import { SHEET_IDS } from '../data/model';
import { SHEETS } from './sheets';

const filled = (texts: readonly string[]) => texts.filter((text) => text.trim());

describe('SHEETS', () => {
  it.each(SHEET_IDS)('has complete content for every sheet: %s', (id) => {
    const sheet = SHEETS[id];

    expect(id.startsWith(`${sheet.kind}-`)).toBe(true);
    expect(sheet.title.trim()).not.toBe('');
    if (sheet.kind === 'coloring') return;
    expect(filled([sheet.facts, sheet.note])).toHaveLength(2);
    for (const list of [sheet.needs, sheet.steps]) {
      expect(list.length).toBeGreaterThanOrEqual(3);
      expect(filled(list)).toEqual(list);
    }
  });

  it('lists allergens for every recipe', () => {
    const recipes = Object.values(SHEETS).filter((sheet) => sheet.kind === 'recipe');

    expect(recipes).toHaveLength(2);
    for (const { allergens, allergenNote } of recipes) {
      expect(filled(allergens).length).toBeGreaterThan(0);
      expect(allergenNote.trim()).not.toBe('');
    }
  });

  it('asks for an adult with scissors only in the crafts', () => {
    const withScissors = SHEET_IDS.filter((id) => {
      const sheet = SHEETS[id];
      return 'scissors' in sheet && sheet.scissors;
    });

    expect(withScissors).toEqual(['craft-1', 'craft-2']);
  });
});
