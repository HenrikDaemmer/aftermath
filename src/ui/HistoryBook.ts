import Phaser from 'phaser';
import { GAME_WIDTH, VIEWPORTS } from '../shared/constants';
import type { BookPage, PageSegment } from '../game/Session';
import { SERIF, crisp } from '../core/display';

/**
 * The history book, as a page of an old chronicle: serif type on parchment,
 * with the rewritable phrases highlighted inline. Keyboard (future player's
 * arrows + ENTER) or mouse:
 *
 *   ← →    choose a phrase          ENTER  open its options
 *   ↑ ↓    choose an option         ENTER  rewrite history
 *   ↓ / ESC (no picker open)  close the book
 *
 * It only shows a page and reports choices; the Session owns the state.
 */
const INK = '#3b2a17';
const INK_SOFT = '#7a5f42';
const PHRASE_BG = 0xf0d58a;
const PHRASE_ACTIVE = 0xe8b33f;
const PAPER = 0xf3e6c4;
const PAPER_EDGE = 0x8a6a42;
const WIDTH = 940;
const PAD = 26;
const LINE_H = 36;
const TEXT_SIZE = 23;

type PhraseSeg = Extract<PageSegment, { varId: string }>;

export class HistoryBook {
  private root: Phaser.GameObjects.Container;
  private page: BookPage | null = null;
  private phraseIndex = 0;
  /** Option index highlighted in the open picker, or null when no picker is open. */
  private pickerIndex: number | null = null;
  private phraseViews: Phaser.GameObjects.Text[] = [];
  private autoClose?: Phaser.Time.TimerEvent;

  constructor(
    private scene: Phaser.Scene,
    private onChoose: (varId: string, index: number) => void,
    private onClose: () => void,
  ) {
    this.root = scene.add.container(0, 0).setDepth(60).setVisible(false);
  }

  get isOpen(): boolean {
    return this.page !== null;
  }

  /** Show a page (or close with null). Animates phrases whose text changed since the last render. */
  show(page: BookPage | null): void {
    const prev = this.page;
    this.page = page;
    if (!page) {
      this.autoClose?.remove();
      this.pickerIndex = null;
      this.root.setVisible(false).removeAll(true);
      return;
    }
    const opening = !prev || prev.id !== page.id;
    if (opening) {
      this.phraseIndex = 0;
      this.pickerIndex = null;
    }
    const changed = new Set<string>();
    if (prev && !opening) {
      const before = new Map(prev.segments.filter(isPhrase).map((s) => [s.varId, s.options[s.selected]]));
      for (const s of page.segments.filter(isPhrase)) if (before.get(s.varId) !== s.options[s.selected]) changed.add(s.varId);
    }
    this.render(changed, prev);
    if (opening) {
      this.root.setAlpha(0).setY(10);
      this.scene.tweens.add({ targets: this.root, alpha: 1, y: 0, duration: 220, ease: 'Quad.out' });
    }
  }

  /** Keyboard input while open. Returns true if the key was used. */
  key(k: 'left' | 'right' | 'up' | 'down' | 'enter' | 'esc'): boolean {
    const page = this.page;
    if (!page) return false;
    const phrases = page.segments.filter(isPhrase);
    if (this.pickerIndex === null) {
      if (k === 'left' || k === 'right') {
        if (phrases.length) this.phraseIndex = (this.phraseIndex + (k === 'right' ? 1 : -1) + phrases.length) % phrases.length;
      } else if (k === 'enter') {
        const p = phrases[this.phraseIndex];
        if (p) this.pickerIndex = (p.selected + 1) % p.options.length; // ENTER, ENTER = rewrite to the next version
      } else if (k === 'down' || k === 'esc') {
        this.onClose();
        return true;
      } else return true;
    } else {
      const p = phrases[this.phraseIndex];
      if (k === 'up' || k === 'down') this.pickerIndex = (this.pickerIndex + (k === 'down' ? 1 : -1) + p.options.length) % p.options.length;
      else if (k === 'enter') return this.confirm(p, this.pickerIndex), true;
      else if (k === 'esc' || k === 'left' || k === 'right') this.pickerIndex = null;
    }
    this.render(new Set());
    return true;
  }

  private confirm(p: PhraseSeg, index: number): void {
    this.pickerIndex = null;
    if (index === p.selected) return this.render(new Set());
    this.onChoose(p.varId, index); // Session re-emits the page -> show() animates the rewrite
    // Let the players watch the world change, then step out of the book.
    this.autoClose?.remove();
    this.autoClose = this.scene.time.delayedCall(1500, () => this.onClose());
  }

  private render(changed: Set<string>, prev?: BookPage | null): void {
    const page = this.page!;
    this.root.removeAll(true);
    this.phraseViews = [];
    const vp = VIEWPORTS.future;
    const x0 = (GAME_WIDTH - WIDTH) / 2;
    const y0 = vp.y + 14;
    const inner = WIDTH - PAD * 2;

    const content: Phaser.GameObjects.GameObject[] = [];
    let y = y0 + PAD - 6;
    const title = this.scene.add.text(GAME_WIDTH / 2, y, page.title.toUpperCase(), crisp({ fontFamily: SERIF, fontSize: '15px', color: INK_SOFT, fontStyle: 'bold' })).setOrigin(0.5, 0);
    content.push(title);
    y += 30;

    // Inline layout: words flow, phrases are single highlighted tokens.
    const lines: { obj: Phaser.GameObjects.Text; w: number; phrase?: PhraseSeg }[][] = [[]];
    let lineW = 0;
    const style = crisp({ fontFamily: SERIF, fontSize: `${TEXT_SIZE}px`, color: INK });
    const push = (obj: Phaser.GameObjects.Text, phrase?: PhraseSeg) => {
      const w = obj.width;
      if (lineW + w > inner && lines[lines.length - 1].length) {
        lines.push([]);
        lineW = 0;
      }
      lines[lines.length - 1].push({ obj, w, phrase });
      lineW += w;
    };
    let phraseNo = 0;
    for (const seg of page.segments) {
      if (isPhrase(seg)) {
        const active = phraseNo === this.phraseIndex;
        const t = this.scene.add.text(0, 0, seg.options[seg.selected], crisp({
          fontFamily: SERIF, fontSize: `${TEXT_SIZE}px`, color: INK, fontStyle: 'italic',
          backgroundColor: hex(active ? PHRASE_ACTIVE : PHRASE_BG), padding: { x: 6, y: 2 },
        }));
        const myIndex = phraseNo;
        t.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
          this.phraseIndex = myIndex;
          this.pickerIndex = (seg.selected + 1) % seg.options.length;
          this.render(new Set());
        });
        this.phraseViews.push(t);
        push(t, seg);
        phraseNo++;
      } else {
        for (const word of seg.text.split(/(?<=\s)/)) if (word) push(this.scene.add.text(0, 0, word, style));
      }
    }
    let pickerAt: { x: number; y: number; phrase: PhraseSeg } | null = null;
    for (const line of lines) {
      let x = GAME_WIDTH / 2 - line.reduce((a, b) => a + b.w, 0) / 2;
      for (const tok of line) {
        tok.obj.setPosition(x, y);
        content.push(tok.obj);
        if (tok.phrase) {
          const isActive = this.phraseViews.indexOf(tok.obj) === this.phraseIndex;
          if (isActive && this.pickerIndex !== null) pickerAt = { x, y: y + LINE_H, phrase: tok.phrase };
          if (changed.has(tok.phrase.varId)) this.animateRewrite(tok.obj, prev, tok.phrase.varId);
        }
        x += tok.w;
      }
      y += LINE_H;
    }

    if (page.note) {
      y += 4;
      content.push(this.scene.add.text(GAME_WIDTH / 2, y, page.note, crisp({ fontFamily: SERIF, fontSize: '15px', fontStyle: 'italic', color: INK_SOFT })).setOrigin(0.5, 0));
      y += 24;
    }
    const help = this.pickerIndex === null
      ? (this.phraseViews.length > 1 ? '← →  choose a phrase     ' : '') + 'ENTER  rewrite it     ↓  close     (or click)'
      : '↑ ↓  choose     ENTER  rewrite history     ←  back';
    y += 8;
    content.push(this.scene.add.text(GAME_WIDTH / 2, y, help, crisp({ fontSize: '14px', fontStyle: 'bold', color: '#6b4a2f' })).setOrigin(0.5, 0));
    y += 22;

    const h = y - y0 + PAD - 10;
    const paper = this.scene.add.graphics();
    paper.fillStyle(0x000000, 0.35).fillRoundedRect(x0 + 6, y0 + 8, WIDTH, h, 6);
    paper.fillStyle(PAPER, 0.98).fillRoundedRect(x0, y0, WIDTH, h, 6);
    paper.lineStyle(3, PAPER_EDGE, 1).strokeRoundedRect(x0, y0, WIDTH, h, 6);
    paper.lineStyle(1, PAPER_EDGE, 0.5).strokeRoundedRect(x0 + 7, y0 + 7, WIDTH - 14, h - 14, 4);
    // Foxing: a few aged spots, deterministic.
    paper.fillStyle(0xc9a66b, 0.18);
    for (let i = 0; i < 9; i++) paper.fillCircle(x0 + 40 + ((i * 97) % (WIDTH - 80)), y0 + 14 + ((i * 53) % Math.max(20, h - 28)), 6 + (i % 3) * 5);
    const close = this.scene.add.text(x0 + WIDTH - 16, y0 + 10, '✕', crisp({ fontSize: '18px', color: INK_SOFT, fontStyle: 'bold' })).setOrigin(1, 0)
      .setInteractive({ useHandCursor: true }).on('pointerdown', () => this.onClose());

    this.root.add([paper, ...content, close]);
    if (pickerAt) this.root.add(this.picker(pickerAt.x, pickerAt.y, pickerAt.phrase));
    this.root.setVisible(true);
  }

  /** Small option list under the active phrase. */
  private picker(x: number, y: number, p: PhraseSeg): Phaser.GameObjects.Container {
    const c = this.scene.add.container(0, 0);
    const rows = p.options.map((text, i) => {
      const chosen = i === this.pickerIndex;
      const current = i === p.selected;
      const t = this.scene.add.text(0, 0, `${chosen ? '▸ ' : '   '}${text}${current ? '   (current)' : ''}`, crisp({
        fontFamily: SERIF, fontSize: '21px', color: chosen ? '#1d1206' : INK_SOFT, fontStyle: chosen ? 'bold italic' : 'italic',
      }));
      t.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.confirm(p, i));
      return t;
    });
    const w = Math.max(...rows.map((r) => r.width)) + 28;
    const h = rows.length * 32 + 14;
    const left = Math.min(Math.max(x - 10, 20), GAME_WIDTH - w - 20);
    const bg = this.scene.add.graphics();
    bg.fillStyle(0x000000, 0.3).fillRoundedRect(left + 4, y + 6, w, h, 6);
    bg.fillStyle(0xfff6dc, 1).fillRoundedRect(left, y, w, h, 6).lineStyle(2, PHRASE_ACTIVE, 1).strokeRoundedRect(left, y, w, h, 6);
    c.add(bg);
    rows.forEach((r, i) => {
      if (i === this.pickerIndex) c.add(this.scene.add.rectangle(left + 4, y + 7 + i * 32, w - 8, 30, PHRASE_BG, 0.9).setOrigin(0));
      r.setPosition(left + 12, y + 9 + i * 32);
      c.add(r);
    });
    return c;
  }

  /** The old wording fades up and away while the new one inks in. */
  private animateRewrite(obj: Phaser.GameObjects.Text, prev: BookPage | null | undefined, varId: string): void {
    const old = prev?.segments.find((s): s is PhraseSeg => isPhrase(s) && s.varId === varId);
    if (old) {
      const ghost = this.scene.add.text(obj.x, obj.y, old.options[old.selected], crisp({ fontFamily: SERIF, fontSize: `${TEXT_SIZE}px`, color: INK, fontStyle: 'italic', padding: { x: 6, y: 2 } }));
      this.root.add(ghost);
      this.scene.tweens.add({ targets: ghost, alpha: 0, y: obj.y - 14, duration: 450, ease: 'Quad.out', onComplete: () => ghost.destroy() });
    }
    obj.setAlpha(0);
    this.scene.tweens.add({ targets: obj, alpha: 1, duration: 650, delay: 200, ease: 'Quad.in' });
  }
}

const isPhrase = (s: PageSegment): s is PhraseSeg => 'varId' in s;
const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
