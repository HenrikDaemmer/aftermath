import { describe, expect, it } from 'vitest';
import { resolveWorlds } from './resolve';
import { chronicle, evaluateHistory, matches } from './history';
import { level as lost } from '../levels/defs/02-the-lost-masterpiece';
import { level as crossing } from '../levels/defs/01-the-crossing';
import type { HistoryState, Intervention, Revisions } from '../shared/types';

const KEY_IN_GUARDIAN: Intervention = { id: 'k', itemId: 'bronze-key', x: 560, y: 236, facing: 1, order: 0 };
const KEY_IN_LION: Intervention = { id: 'k', itemId: 'bronze-key', x: 1240, y: 252, facing: 1, order: 0 };
const KEY_ON_STREET: Intervention = { id: 'k', itemId: 'bronze-key', x: 900, y: 270, facing: 1, order: 0 };

// war: 0 left | 1 crypt · recon: 0 modern | 1 preserve · owner: 0 private | 1 public
const combos: Revisions[] = [0, 1].flatMap((war) => [0, 1].flatMap((recon) => [0, 1].map((owner) => ({ war, recon, owner }))));
const ids = (w: { entities: { id: string }[] }) => w.entities.map((e) => e.id).sort();

describe('history conditions', () => {
  const s: HistoryState = { facts: { a: true }, choices: { v: 'x', r: '1' }, fates: { f: 'up' } };
  it('matches choices by option id or record index, facts, fates, any and not', () => {
    expect(matches({ choice: { v: 'x', r: 1 } }, s)).toBe(true);
    expect(matches({ choice: { v: ['y', 'x'] } }, s)).toBe(true);
    expect(matches({ fact: { a: true, missing: false } }, s)).toBe(true);
    expect(matches({ fate: { f: 'down' } }, s)).toBe(false);
    expect(matches({ any: [{ fate: { f: 'down' } }, { fact: { a: true } }] }, s)).toBe(true);
    expect(matches({ not: { choice: { v: 'x' } } }, s)).toBe(false);
  });
});

describe('The Lost Masterpiece: outcome mapping', () => {
  it('maps every combination of history onto a handful of fates', () => {
    const table = combos.map((r) => {
      const { fates } = resolveWorlds(lost, [], r).history;
      return `${r.war}${r.recon}${r.owner}:${fates.guardian}/${fates.lion}`;
    });
    expect(table).toEqual([
      '000:destroyed/melted', '001:destroyed/melted',
      '010:fragments/melted', '011:fragments/melted',
      '100:vault/vault', '101:public/public',
      '110:vault/vault', '111:public/public',
    ]);
  });

  it('history choices never change the past (the past player’s world is fact)', () => {
    const base = ids(resolveWorlds(lost, [KEY_IN_GUARDIAN]).past);
    for (const r of combos) expect(ids(resolveWorlds(lost, [KEY_IN_GUARDIAN], r).past)).toEqual(base);
  });

  it('derives facts from where the key was used', () => {
    const facts = (iv: Intervention) => evaluateHistory(lost, [iv], {}, resolveWorlds(lost, [iv]).past.entities).facts;
    expect(facts(KEY_IN_GUARDIAN)).toEqual({ keyInGuardian: true, keyInLion: false });
    expect(facts(KEY_IN_LION)).toEqual({ keyInGuardian: false, keyInLion: true });
    expect(facts(KEY_ON_STREET)).toEqual({ keyInGuardian: false, keyInLion: false });
  });

  it('the key is retrievable only in combination: hidden in a sculpture AND that sculpture kept public', () => {
    const pickups = (ivs: Intervention[], r: Revisions) => resolveWorlds(lost, ivs, r).future.entities.filter((e) => e.kind === 'corvani-key').map((e) => e.id);
    const solved = { war: 1, owner: 1 };
    expect(pickups([KEY_IN_GUARDIAN], solved)).toEqual(['key-guardian']);
    expect(pickups([KEY_IN_LION], solved)).toEqual(['key-lion']); // alternative solution
    expect(pickups([KEY_IN_GUARDIAN], {})).toEqual([]); // item alone: nothing
    expect(pickups([], solved)).toEqual([]); // history alone: nothing
    expect(pickups([KEY_IN_GUARDIAN], { war: 1 })).toEqual(['key-guardian-vault']); // visible, behind bars
    expect(pickups([KEY_IN_GUARDIAN], { recon: 1 })).toEqual([]); // fragments: the base is lost
  });

  it('a hidden key leaves no trace in the future by itself (hidden consequences)', () => {
    expect(ids(resolveWorlds(lost, [KEY_IN_GUARDIAN]).future)).toEqual(ids(resolveWorlds(lost, []).future));
  });

  it('every fate state only references entities that exist', () => {
    const all = new Set(lost.entities.map((e) => e.id));
    for (const fate of lost.history!.fates!) for (const st of Object.values(fate.states)) for (const id of st.remove ?? []) expect(all.has(id)).toBe(true);
  });
});

describe('chronicle', () => {
  it('is vague during play and complete at the end, with year templates filled in', () => {
    const w = resolveWorlds(lost, [KEY_IN_GUARDIAN], { war: 1, owner: 1 });
    const vague = chronicle(lost, w.history, false).map((l) => l.text);
    const full = chronicle(lost, w.history, true);
    expect(vague.join(' ')).not.toMatch(/apprentice|crypt|key/i);
    expect(full.map((l) => l.text).join(' ')).toMatch(/hides the workshop key inside the Guardian/);
    expect(full.map((l) => l.text).join(' ')).toMatch(/cathedral crypt/);
    expect(full[full.length - 1]).toEqual({ year: '2026', text: 'Corvani’s key is found where his apprentice hid it. After 522 years, the workshop opens.' });
  });

  it('tells a different, understandable story for a wrong choice', () => {
    const w = resolveWorlds(lost, [KEY_IN_GUARDIAN], { war: 1 });
    expect(chronicle(lost, w.history, true).map((l) => l.text)).toContain('Corvani’s key lies in the bank’s vault, out of everyone’s reach.');
  });

  it('level 1 chronicles the tutorial timeline', () => {
    const ivs = crossing.exampleSolution!.items.map((it, i) => ({ id: `s${i}`, order: i, ...it }));
    const w = resolveWorlds(crossing, ivs, crossing.exampleSolution!.revisions);
    expect(chronicle(crossing, w.history, true).map((l) => l.year)).toEqual(['1926', '1926', '1926', '1958', '2026', '2026']);
  });
});
