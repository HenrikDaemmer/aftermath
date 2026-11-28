import type { LevelDef, LevelEntity } from '../../shared/types';
import { block, ground } from '../helpers';

/**
 * LEVEL 2 – THE LOST MASTERPIECE. Montevale, 1504 -> 2026.
 *
 * Past (1504): Matteo Corvani's apprentice hides the workshop key inside one
 * of his sculptures: the marble Guardian (piazza) or the bronze Lion (harbour).
 * Future (2026): the workshop is sealed. The key can only be retrieved if the
 * sculpture holding it survived AND is publicly accessible.
 *
 * History variables (future player, lecterns spread over the level):
 *   war    1944: treasures left in place | carried into the cathedral crypt
 *   recon  reconstruction: modernisation | cultural preservation
 *   owner  1961: sold to the Banca Severi | bequeathed to the city
 *
 * Fates (every combination maps onto a few hand-made states):
 *   Guardian  left+modern = destroyed · left+preserve = fragments · crypt+sold = vault · crypt+city = public
 *   Lion      left = melted for shells · crypt+sold = vault · crypt+city = public
 *
 * Clues in the world, not the book: empty plinths with plaques, graffiti that
 * contradicts the chronicle ("THEY HID THEM IN THE CRYPT"), the key glinting
 * behind the bank's bars when the works were sold.
 */
const H = 336;
const TOP = 270;
const W = 1600;

const plaque = (id: string, x: number, y: number, w: number, h: number, text: string, style: string, era?: LevelEntity['era'], size = 11): LevelEntity =>
  block('plaque', x, y, w, h, { id, props: { text, style, size }, ...(era ? { era } : {}) });
const facade = (id: string, x: number, y: number, w: number, style: string, era?: LevelEntity['era']): LevelEntity =>
  block('facade', x, y, w, TOP - y, { id, props: { style }, ...(era ? { era } : {}) });
const key = (id: string, x: number, y: number): LevelEntity => block('corvani-key', x, y, 16, 16, { id });

export const level: LevelDef = {
  id: 'lost-masterpiece',
  order: 2,
  name: '2 · The Lost Masterpiece',
  hint: 'Montevale, 1504. Five centuries later, a door that has never been opened.',
  years: { past: 1504, future: 2026 },
  revealConsequences: false,
  grants: ['bronze-key'],
  tutorial: {
    past: 'Corvani’s last wish: hide his workshop key where it will survive the centuries.',
    future: 'Corvani’s workshop has been sealed since 1504. Find the key. The chronicles may help.',
  },
  width: W,
  height: H,
  spawns: { past: { x: 170, y: TOP }, future: { x: 170, y: TOP } },
  exits: {
    past: { x: 1530, y: TOP - 72, w: 48, h: 72 },
    future: { x: 40, y: TOP - 72, w: 48, h: 72 },
  },
  exitRequires: {
    future: { pickup: 'corvani-key', lockedText: 'Corvani’s workshop. Sealed since 1504; it needs his key.' },
  },
  entities: [
    ground('cobbles', 0, W, TOP, H, { id: 'street' }),

    // The workshop (stone lasts) and the city gate.
    facade('workshop', 10, 96, 240, 'workshop'),
    plaque('workshop-sign', 52, 106, 156, 22, 'BOTTEGA DI M. CORVANI', 'stone'),
    facade('gate', 1460, 110, 140, 'gate'),

    // The two sculptures, as Corvani left them.
    block('plinth', 520, 236, 80, 34, { id: 'guardian-plinth' }),
    block('statue-guardian', 535, 126, 50, 110, { id: 'guardian' }),
    block('plinth', 1180, 252, 120, 18, { id: 'lion-plinth' }),
    block('statue-lion', 1190, 192, 100, 60, { id: 'lion' }),

    // 1504 only: market houses where the bank will stand.
    facade('market', 720, 120, 280, 'old', 'past'),

    // 2026 baseline: plaques, the plaza roofs, the bank and its vault.
    plaque('guardian-plaque', 524, 244, 72, 18, 'IL GUARDIANO', 'brass', 'future', 10),
    plaque('lion-plaque', 1312, 204, 96, 36, 'LEONE DI BRONZO · 1503', 'brass', 'future'),
    plaque('sealed', 96, 240, 112, 20, 'SEALED SINCE 1504', 'stone', 'future'),
    plaque('graffiti', 590, 98, 156, 46, 'THEY HID THEM IN THE CRYPT  ’44', 'graffiti', 'future', 15),
    block('stone-ledge', 300, 210, 60, 10, { id: 'plaza-ledge', era: 'future' }),
    block('stone-ledge', 370, 150, 120, 10, { id: 'plaza-roof', era: 'future' }),
    facade('bank', 750, 100, 240, 'bank', 'future'),
    plaque('bank-sign', 800, 108, 140, 22, 'BANCA SEVERI · 1961', 'brass', 'future'),
    // Each outer face of the bank is ONE body from roof to street, so a jump along it never snags on a seam.
    block('bars', 760, 140, 10, TOP - 140, { id: 'vault-bars', era: 'future' }),
    block('masonry', 770, 140, 208, 12, { id: 'vault-roof', era: 'future' }),
    block('masonry', 978, 140, 12, TOP - 140, { id: 'vault-wall', era: 'future' }),
    block('stone-ledge', 690, 205, 55, 10, { id: 'bank-ledge-left', era: 'future' }),
    block('stone-ledge', 1000, 205, 60, 10, { id: 'bank-ledge-right', era: 'future' }),
  ],
  history: {
    variables: [
      {
        id: 'war',
        options: [
          { id: 'left', text: 'left where they stood' },
          { id: 'crypt', text: 'carried down into the cathedral crypt' },
        ],
      },
      {
        id: 'recon',
        options: [
          { id: 'modern', text: 'modernisation' },
          { id: 'preserve', text: 'cultural preservation' },
        ],
      },
      {
        id: 'owner',
        options: [
          { id: 'private', text: 'sold to the Banca Severi' },
          { id: 'public', text: 'bequeathed to the city' },
        ],
      },
    ],
    passages: [
      {
        id: 'p-war',
        title: 'Diocesan Archive, 1944',
        x: 268,
        y: TOP,
        text: 'As the front neared Montevale in 1944, the city’s treasures were {war}.',
        note: 'Records of the city’s treasures after 1944 are incomplete.',
      },
      {
        id: 'p-recon',
        title: 'Reconstruction Plan, 1946',
        x: 440,
        y: 150,
        text: 'Post-war reconstruction prioritised {recon}.',
        note: 'Much of the old town was rebuilt after the war.',
      },
      {
        id: 'p-owner',
        title: 'Notarial Deed, 1961',
        x: 660,
        y: TOP,
        text: 'In 1961 the Corvani estate was {owner}.',
        note: 'The estate changed hands in 1961.',
      },
    ],
    facts: [
      { id: 'keyInGuardian', item: 'bronze-key', inside: 'guardian' },
      { id: 'keyInLion', item: 'bronze-key', inside: 'lion' },
    ],
    fates: [
      {
        id: 'guardian',
        rules: [
          { when: { choice: { war: 'left', recon: 'modern' } }, state: 'destroyed' },
          { when: { choice: { war: 'left' } }, state: 'fragments' },
          { when: { choice: { owner: 'private' } }, state: 'vault' },
          { state: 'public' },
        ],
        states: {
          destroyed: { remove: ['guardian'] },
          fragments: { remove: ['guardian'], add: [block('statue-fragments', 528, 204, 64, 32, { id: 'guardian-fragments' })] },
          vault: { remove: ['guardian'], add: [block('statue-guardian', 790, 160, 50, 110, { id: 'guardian-vault' })] },
          public: {},
        },
      },
      {
        id: 'lion',
        rules: [
          { when: { choice: { war: 'left' } }, state: 'melted' },
          { when: { choice: { owner: 'private' } }, state: 'vault' },
          { state: 'public' },
        ],
        states: {
          melted: { remove: ['lion'] },
          vault: { remove: ['lion'], add: [block('statue-lion', 862, 210, 100, 60, { id: 'lion-vault' })] },
          public: {},
        },
      },
    ],
    effects: [
      // Reconstruction shapes the plaza.
      { when: { choice: { recon: 'modern' } }, change: { add: [facade('plaza', 290, 120, 200, 'modern'), plaque('plaza-poster', 300, 228, 124, 32, 'NUOVA MONTEVALE · 1955', 'poster')] } },
      { when: { choice: { recon: 'preserve' } }, change: { add: [facade('plaza', 290, 120, 200, 'old'), plaque('plaza-restored', 300, 230, 92, 22, 'RESTORED 1952', 'stone')] } },
      // Ownership shapes the bank and the street.
      { when: { choice: { owner: 'private' } }, change: { add: [plaque('vault-sign', 810, 156, 146, 18, 'COLLEZIONE PRIVATA', 'brass', undefined, 10)] } },
      { when: { choice: { owner: 'public' } }, change: { add: [plaque('home-poster', 1080, 176, 88, 50, 'CORVANI · BACK HOME · FREE ENTRY', 'poster')] } },
      // The key: only where the past hid it AND history kept that sculpture.
      { when: { fact: { keyInGuardian: true }, fate: { guardian: 'public' } }, change: { add: [key('key-guardian', 552, 220)] } },
      { when: { fact: { keyInGuardian: true }, fate: { guardian: 'vault' } }, change: { add: [key('key-guardian-vault', 806, 254)] } },
      { when: { fact: { keyInLion: true }, fate: { lion: 'public' } }, change: { add: [key('key-lion', 1276, 206)] } },
      { when: { fact: { keyInLion: true }, fate: { lion: 'vault' } }, change: { add: [key('key-lion-vault', 904, 254)] } },
    ],
    chronicle: [
      { year: 1504, text: 'Matteo Corvani completes the Guardian, a marble sentinel for the piazza, and casts a bronze Lion for the harbour.', vague: 'Matteo Corvani completes his works for Montevale.' },
      { year: 1504, when: { fact: { keyInGuardian: true } }, text: 'Before leaving the city, his apprentice hides the workshop key inside the Guardian’s hollow base.' },
      { year: 1504, when: { fact: { keyInLion: true } }, text: 'Before leaving the city, his apprentice hides the workshop key in the bronze Lion’s jaws.' },
      { year: 1504, when: { fact: { keyInGuardian: false, keyInLion: false } }, text: 'The workshop key is lost, and Corvani’s workshop is sealed.' },
      { year: 1944, when: { choice: { war: 'left' } }, text: 'The front reaches Montevale. Corvani’s works stay where they stand.', vague: 'The front reaches Montevale.' },
      { year: 1944, when: { choice: { war: 'crypt' } }, text: 'As the front nears, townspeople carry Corvani’s works into the cathedral crypt.', vague: 'The front reaches Montevale.' },
      { year: 1944, when: { fate: { lion: 'melted' } }, text: 'The occupiers melt the bronze Lion down for shell casings.' },
      { year: 1944, when: { fate: { guardian: ['destroyed', 'fragments'] } }, text: 'Shelling shatters the Guardian.', vague: 'The Guardian’s fate after 1944 is uncertain.' },
      { year: 1953, when: { fate: { guardian: 'destroyed' } }, text: 'Reconstruction clears the rubble. The Guardian’s remains are carted away with it.' },
      { year: 1952, when: { fate: { guardian: 'fragments' } }, text: 'Restorers gather the Guardian’s fragments onto its plinth. Its hollow base is never found.' },
      { year: 1961, when: { any: [{ fate: { guardian: 'vault' } }, { fate: { lion: 'vault' } }] }, text: 'The surviving works are sold to the Banca Severi and vanish into its vault.' },
      { year: 1962, when: { any: [{ fate: { guardian: 'public' } }, { fate: { lion: 'public' } }] }, text: 'The surviving works are bequeathed to the city and returned to their places.' },
      {
        year: 2026,
        when: { any: [{ fact: { keyInGuardian: true }, fate: { guardian: 'public' } }, { fact: { keyInLion: true }, fate: { lion: 'public' } }] },
        text: 'Corvani’s key is found where his apprentice hid it. After {gap} years, the workshop opens.',
      },
      {
        year: 2026,
        when: { any: [{ fact: { keyInGuardian: true }, fate: { guardian: 'vault' } }, { fact: { keyInLion: true }, fate: { lion: 'vault' } }] },
        text: 'Corvani’s key lies in the bank’s vault, out of everyone’s reach.',
      },
    ],
  },
  exampleSolution: {
    items: [{ itemId: 'bronze-key', x: 560, y: 236, facing: 1 }],
    revisions: { war: 1, owner: 1 },
  },
  designNotes: [
    'Aha: the chronicle says the treasures were "left where they stood", but graffiti in 2026 says "THEY HID THEM IN THE CRYPT". Rewriting the war passage makes both sculptures survive, but then they sit in the bank vault, visible behind bars.',
    'Second aha: rewrite the 1961 deed so the works go to the city. They return to their plinths, and the key is there only if the past player hid it in one of them.',
    'Alternative solutions: the key can be in the Guardian or the Lion. Reconstruction only matters if the works were left in place (destroyed vs fragments): a believable red herring.',
    'Past hides the key (jump onto a plinth, use the key). Future visits three lecterns: ground (x 268), plaza roof (x 440, via two ledges), deed (x 660), and climbs over the bank (ledges at both sides) to reach the Lion. Then returns to the sealed workshop door (far left) with the key.',
    'Hidden consequences: hiding the key changes nothing visible in the future until history also keeps that sculpture.',
  ].join('\n'),
};
