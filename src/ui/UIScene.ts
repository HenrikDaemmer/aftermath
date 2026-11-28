import Phaser from 'phaser';
import type { Era } from '../shared/types';
import { DIVIDER, GAME_HEIGHT, GAME_WIDTH, HUD_HEIGHT, VIEWPORTS } from '../shared/constants';
import { getSession, type InventorySlot, type ToastTone } from '../game/Session';
import type { ChronicleLine } from '../timeline/history';
import { getItem } from '../items/registry';
import { SERIF, crisp, fitCameraToScreen } from '../core/display';
import { HistoryBook } from './HistoryBook';
import { play, toggleMute } from './sfx';

const TONE_COLORS: Record<ToastTone, string> = { info: '#ffffff', warn: '#ffb4a8', success: '#b8ffbf', time: '#9ff7ff' };
/** Ignore ENTER on the level-complete screen for this long, so the future player's ENTER can't skip it by accident. */
const OVERLAY_INPUT_DELAY_MS = 900;

/** HUD, era labels, toasts, history book, tutorial prompts, overlays and global keys. Read-only view of the session. */
export class UIScene extends Phaser.Scene {
  private levelText!: Phaser.GameObjects.Text;
  private slots!: Phaser.GameObjects.Container;
  private tooltip!: Phaser.GameObjects.Text;
  private eraTitles!: Record<Era, Phaser.GameObjects.Text>;
  private dividerText!: Phaser.GameObjects.Text;
  private exitMarks!: Record<Era, Phaser.GameObjects.Text>;
  private toasts: Record<Era, Phaser.GameObjects.Text[]> = { past: [], future: [] };
  private tutorials: Partial<Record<Era, Phaser.GameObjects.Text>> = {};
  private overlay?: Phaser.GameObjects.Container;
  private overlayShownAt = 0;
  private readPrompt!: Phaser.GameObjects.Text;
  private book!: HistoryBook;
  private restartArmedUntil = 0;
  private lastSelected: string | null = null;

  constructor() {
    super('ui');
  }

  create(): void {
    const s = getSession();
    fitCameraToScreen(this.cameras.main);

    // HUD bar
    this.add.rectangle(0, 0, GAME_WIDTH, HUD_HEIGHT, 0x0d1117, 0.92).setOrigin(0);
    this.levelText = this.add.text(14, 12, '', crisp({ fontSize: '17px', color: '#ffd27a', fontStyle: 'bold' }));
    this.slots = this.add.container(330, 6);
    this.add.text(GAME_WIDTH - 14, 14, 'R reset · K K restart · M mute', crisp({ fontSize: '13px', color: '#8b949e' })).setOrigin(1, 0);
    this.tooltip = this.add.text(330, HUD_HEIGHT + 8, '', crisp({
      fontSize: '14px', color: '#f6e7c8', backgroundColor: '#0d1117dd', padding: { x: 10, y: 5 },
    })).setDepth(45).setAlpha(0);

    // Divider between the eras
    const dy = VIEWPORTS.past.y + VIEWPORTS.past.h;
    this.add.rectangle(0, dy, GAME_WIDTH, DIVIDER, 0x0d1117).setOrigin(0);
    this.dividerText = this.add.text(GAME_WIDTH / 2, dy + DIVIDER / 2, '', crisp({
      fontSize: '12px', fontStyle: 'bold', color: '#0d1117', backgroundColor: '#9ff7ff', padding: { x: 10, y: 3 },
    })).setOrigin(0.5).setDepth(30);

    // Era labels
    const label = (era: Era, keys: string) => {
      const vp = VIEWPORTS[era];
      const title = this.add.text(12, vp.y + 10, '', crisp({ fontSize: '18px', color: era === 'past' ? '#5a3b22' : '#d7f6ff', fontStyle: 'bold' }));
      this.add.text(12, vp.y + 33, keys, crisp({ fontSize: '12px', color: era === 'past' ? '#7a5537' : '#9fc6d4' }));
      const mark = this.add.text(GAME_WIDTH - 12, vp.y + 10, '', crisp({
        fontSize: '14px', fontStyle: 'bold', color: '#ffffff', backgroundColor: '#00000066', padding: { x: 8, y: 4 },
      })).setOrigin(1, 0);
      return { title, mark };
    };
    const past = label('past', 'WASD move · Q or 1-3 pick item · E use item');
    const future = label('future', '← ↑ → ↓ move · ENTER read a chronicle');
    this.eraTitles = { past: past.title, future: future.title };
    this.exitMarks = { past: past.mark, future: future.mark };

    // "ENTER · read" prompt when the future player stands at a chronicle.
    const fy = VIEWPORTS.future.y + VIEWPORTS.future.h;
    this.readPrompt = this.add.text(GAME_WIDTH / 2, fy - 12, '', crisp({
      fontFamily: SERIF, fontSize: '18px', fontStyle: 'bold', color: '#3b2a17', backgroundColor: '#f3e6c4', padding: { x: 14, y: 6 },
    })).setOrigin(0.5, 1).setDepth(40).setVisible(false);

    this.book = new HistoryBook(this, (varId, index) => s.rewrite(varId, index), () => s.closeBook());

    const offs = [
      s.on('level:loaded', () => this.onLevelLoaded()),
      s.on('inventory:changed', ({ slots, selectedSlot, selected }) => {
        this.renderInventory(slots, selectedSlot);
        if (selected && selected !== this.lastSelected) this.showTooltip(selected);
        this.lastSelected = selected;
      }),
      s.on('toast', ({ text, tone, era }) => {
        this.toast(text, tone, era);
        if (tone === 'warn') play('deny');
      }),
      s.on('exits:changed', (atExit) => this.renderExits(atExit)),
      s.on('level:complete', ({ isLast, chronicle }) => this.showComplete(isLast, chronicle)),
      s.on('record:focus', (focus) => {
        this.readPrompt.setVisible(!!focus && !s.bookOpen);
        if (focus) this.readPrompt.setText(`📜  ${focus.title}  ·  ENTER  read`);
        this.tutorials.future?.setVisible(!focus);
      }),
      s.on('book:changed', ({ page }) => {
        if (page && !this.book.isOpen) play('open');
        this.book.show(page);
        this.readPrompt.setVisible(!page && !!s.focusedRecord);
      }),
      s.on('history:rewritten', ({ text }) => {
        play('rewrite');
        this.toast(`History rewritten: “${text}”`, 'time');
      }),
      s.on('worlds:changed', ({ cause }) => cause.era === 'past' && play('place')),
      s.on('pickup', () => play('pickup')),
      s.on('tutorial:done', ({ era }) => this.dismissTutorial(era)),
    ];
    this.events.once('shutdown', () => offs.forEach((off) => off()));

    // Global keys. The future player's arrows + ENTER drive the book while it is open.
    const kb = this.input.keyboard!;
    kb.on('keydown-R', () => !this.overlay && !this.book.isOpen && s.resetLevel());
    kb.on('keydown-M', () => this.toast(toggleMute() ? 'Sound off' : 'Sound on', 'info'));
    kb.on('keydown-K', () => {
      if (this.time.now < this.restartArmedUntil) {
        this.restartArmedUntil = 0;
        s.restartCampaign();
      } else {
        this.restartArmedUntil = this.time.now + 2000;
        this.toast('Press K again to restart the WHOLE campaign', 'warn');
      }
    });
    kb.on('keydown-ENTER', () => {
      if (this.overlay) {
        if (this.time.now - this.overlayShownAt < OVERLAY_INPUT_DELAY_MS) return;
        if (s.campaignComplete) s.restartCampaign();
        else s.advance();
        if (s.campaignComplete) this.showCampaignComplete();
        return;
      }
      if (this.book.isOpen) this.book.key('enter');
      else s.openBook();
    });
    const bookKey = (k: 'left' | 'right' | 'up' | 'down' | 'esc') => () => this.book.isOpen && this.book.key(k);
    kb.on('keydown-LEFT', bookKey('left'));
    kb.on('keydown-RIGHT', bookKey('right'));
    kb.on('keydown-UP', bookKey('up'));
    kb.on('keydown-DOWN', bookKey('down'));
    kb.on('keydown-ESC', bookKey('esc'));
    kb.on('keydown-Q', () => play('select'));

    // Initial paint (the session loaded the level before this scene started).
    this.onLevelLoaded();
    this.renderInventory(s.inventorySlots(), s.selectedSlot);
    this.renderExits(s.atExit);
  }

  private onLevelLoaded(): void {
    const s = getSession();
    const { level } = s;
    const y = s.years;
    this.overlay?.destroy();
    this.overlay = undefined;
    this.readPrompt.setVisible(false);
    this.book.show(null);
    this.levelText.setText(`${level.name}  (${s.levelIndex + 1}/${s.levels.length})`);
    this.eraTitles.past.setText(`PAST · ${y.past}`);
    this.eraTitles.future.setText(`FUTURE · ${y.future}`);
    this.dividerText.setText(`▼  ${y.future - y.past} YEARS LATER  ▼`);
    this.renderExits({ past: false, future: false });
    this.showTutorials();
    this.titleCard();
    if (level.hint) this.time.delayedCall(2400, () => this.toast(level.hint!, 'info'));
  }

  /** "1504 → 2026": the time gap, big, at the start of every level. */
  private titleCard(): void {
    const s = getSession();
    const y = s.years;
    const cx = GAME_WIDTH / 2, cy = VIEWPORTS.past.y + VIEWPORTS.past.h;
    const c = this.add.container(0, 0).setDepth(90);
    c.add(this.add.rectangle(0, cy - 90, GAME_WIDTH, 180, 0x0d1117, 0.82).setOrigin(0));
    c.add(this.add.text(cx, cy - 62, s.level.name.toUpperCase(), crisp({ fontSize: '16px', fontStyle: 'bold', color: '#9fc6d4' })).setOrigin(0.5));
    c.add(this.add.text(cx, cy - 6, `${y.past}   ⟶   ${y.future}`, crisp({ fontFamily: SERIF, fontSize: '64px', fontStyle: 'bold', color: '#ffd27a' })).setOrigin(0.5));
    c.add(this.add.text(cx, cy + 50, `${y.future - y.past} YEARS APART`, crisp({ fontSize: '17px', fontStyle: 'bold', color: '#f3e6c4' })).setOrigin(0.5));
    c.setAlpha(0);
    this.tweens.chain({
      targets: c,
      tweens: [
        { alpha: 1, duration: 350 },
        { alpha: 1, duration: 1700 },
        { alpha: 0, duration: 500, onComplete: () => c.destroy() },
      ],
    });
  }

  /** First-time prompts, one per player, until that player first acts. */
  private showTutorials(): void {
    const s = getSession();
    for (const era of ['past', 'future'] as const) {
      this.tutorials[era]?.destroy();
      this.tutorials[era] = undefined;
      const text = s.level.tutorial?.[era];
      if (!text || s.tutorialDone[era]) continue;
      const vp = VIEWPORTS[era];
      const t = this.add.text(GAME_WIDTH / 2, vp.y + vp.h - 14, text, crisp({
        fontSize: '16px', fontStyle: 'bold', color: '#0d1117', backgroundColor: era === 'past' ? '#ffd27a' : '#9ff7ff',
        padding: { x: 14, y: 7 }, align: 'center', wordWrap: { width: 900 },
      })).setOrigin(0.5, 1).setDepth(35).setAlpha(0);
      this.tweens.add({ targets: t, alpha: 1, delay: 2300, duration: 300 });
      this.tutorials[era] = t;
    }
  }

  private dismissTutorial(era: Era): void {
    const t = this.tutorials[era];
    if (!t) return;
    this.tutorials[era] = undefined;
    this.tweens.add({ targets: t, alpha: 0, y: t.y + 10, duration: 300, onComplete: () => t.destroy() });
  }

  /** Slots never move: a used item stays where it was, greyed out, so the past player's muscle memory holds. */
  private renderInventory(slots: InventorySlot[], selectedSlot: number): void {
    this.slots.removeAll(true);
    const w = 178;
    slots.forEach((slot, i) => {
      const x = i * (w + 8);
      const item = getItem(slot.itemId);
      const selected = i === selectedSlot && !slot.used;
      const bg = this.add.rectangle(x, 0, w, 32, selected ? 0x3a2f12 : 0x161b22).setOrigin(0)
        .setStrokeStyle(selected ? 3 : 2, selected ? 0xffd27a : 0x30363d);
      const key = this.add.text(x + 8, 8, `${i + 1}`, crisp({ fontSize: '12px', fontStyle: 'bold', color: selected ? '#ffd27a' : '#6e7681' }));
      const sw = this.add.rectangle(x + 22, 5, 22, 22, item.icon.color, slot.used ? 0.25 : 0.9).setOrigin(0);
      const glyph = this.add.text(x + 33, 16, item.icon.glyph, crisp({ fontSize: '14px' })).setOrigin(0.5).setAlpha(slot.used ? 0.35 : 1);
      const t = this.add.text(x + 52, 8, item.name, crisp({ fontSize: '13px', fontStyle: selected ? 'bold' : 'normal', color: slot.used ? '#6e7681' : '#e6edf3' }));
      const parts: Phaser.GameObjects.GameObject[] = [bg, key, sw, glyph, t];
      if (slot.used) parts.push(this.add.rectangle(x + 4, 16, w - 8, 2, 0x6e7681).setOrigin(0, 0.5));
      this.slots.add(parts);
    });
    if (!slots.length) this.slots.add(this.add.text(0, 8, 'Inventory empty', crisp({ fontSize: '13px', color: '#6e7681' })));
  }

  /** What the selected item IS (never what it will do in the future). */
  private showTooltip(itemId: string): void {
    const item = getItem(itemId);
    this.tooltip.setText(`${item.icon.glyph}  ${item.name}: ${item.description}`);
    this.tweens.killTweensOf(this.tooltip);
    this.tooltip.setAlpha(1);
    this.tweens.add({ targets: this.tooltip, alpha: 0, delay: 2600, duration: 500 });
  }

  private renderExits(atExit: Record<Era, boolean>): void {
    for (const era of ['past', 'future'] as const) {
      this.exitMarks[era].setText(atExit[era] ? '✔ at the exit' : '○ reach the exit').setColor(atExit[era] ? '#b8ffbf' : '#ffffff');
    }
  }

  /** Messages appear in the half they concern: past-player messages up top, everything else in the future view. */
  private toast(text: string, tone: ToastTone, era: Era = 'future'): void {
    const y0 = VIEWPORTS[era].y + 12;
    const stack = this.toasts[era];
    const t = this.add.text(GAME_WIDTH / 2, y0, text, crisp({
      fontSize: '16px', color: TONE_COLORS[tone], backgroundColor: '#0d1117dd', padding: { x: 12, y: 6 },
    })).setOrigin(0.5, 0).setDepth(50).setAlpha(0);
    stack.unshift(t);
    stack.forEach((o, i) => this.tweens.add({ targets: o, y: y0 + i * 36, duration: 150 }));
    this.tweens.add({ targets: t, alpha: 1, duration: 150 });
    this.time.delayedCall(tone === 'time' ? 4200 : 3200, () =>
      this.tweens.add({
        targets: t, alpha: 0, duration: 300,
        onComplete: () => {
          const i = stack.indexOf(t);
          if (i >= 0) stack.splice(i, 1);
          t.destroy();
        },
      }),
    );
    if (stack.length > 3) stack.pop()?.destroy();
  }

  /** The end screen: the full chronicle of the timeline the players made, line by line. */
  private showComplete(isLast: boolean, lines: ChronicleLine[]): void {
    play('complete');
    const s = getSession();
    const carried = s.store.available().map((id) => getItem(id).name).join(', ') || 'nothing';
    const prompt = isLast ? 'ENTER  finish campaign' : 'ENTER  next level';
    if (!lines.length) return this.showOverlay('LEVEL COMPLETE', `Both of you made it.\nItems carried forward: ${carried}`, prompt);

    this.overlay?.destroy();
    const cx = GAME_WIDTH / 2;
    const c = this.add.container(0, 0).setDepth(100);
    c.add(this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.65).setOrigin(0));
    const W = 960;
    const rows: Phaser.GameObjects.Text[][] = lines.map((l) => [
      this.add.text(0, 0, l.year, crisp({ fontFamily: SERIF, fontSize: '19px', fontStyle: 'bold', color: '#8a5a1e' })),
      this.add.text(0, 0, l.text, crisp({ fontFamily: SERIF, fontSize: '19px', color: '#3b2a17', wordWrap: { width: W - 170 } })),
    ]);
    const bodyH = rows.reduce((a, [, t]) => a + Math.max(28, t.height + 8), 0);
    const H = bodyH + 170;
    const top = (GAME_HEIGHT - H) / 2;
    const paper = this.add.graphics();
    paper.fillStyle(0xf3e6c4, 1).fillRoundedRect(cx - W / 2, top, W, H, 8).lineStyle(3, 0x8a6a42, 1).strokeRoundedRect(cx - W / 2, top, W, H, 8);
    paper.lineStyle(1, 0x8a6a42, 0.5).strokeRoundedRect(cx - W / 2 + 8, top + 8, W - 16, H - 16, 5);
    c.add(paper);
    c.add(this.add.text(cx, top + 22, `THE CHRONICLE  ·  ${s.years.past} – ${s.years.future}`, crisp({ fontFamily: SERIF, fontSize: '30px', fontStyle: 'bold', color: '#3b2a17' })).setOrigin(0.5, 0));
    c.add(this.add.text(cx, top + 62, 'The timeline you made together', crisp({ fontFamily: SERIF, fontSize: '16px', fontStyle: 'italic', color: '#7a5f42' })).setOrigin(0.5, 0));
    let y = top + 100;
    rows.forEach(([year, text], i) => {
      year.setPosition(cx - W / 2 + 50, y).setAlpha(0);
      text.setPosition(cx - W / 2 + 140, y).setAlpha(0);
      c.add([year, text]);
      this.tweens.add({ targets: [year, text], alpha: 1, x: '+=6', delay: 400 + i * 450, duration: 400 });
      y += Math.max(28, text.height + 8);
    });
    const p = this.add.text(cx, top + H - 40, prompt, crisp({ fontSize: '20px', fontStyle: 'bold', color: '#6b4a2f' })).setOrigin(0.5, 0).setAlpha(0);
    c.add(p);
    this.tweens.add({ targets: p, alpha: 1, delay: 400 + rows.length * 450, duration: 300 });
    c.setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, duration: 400 });
    this.overlay = c;
    this.overlayShownAt = this.time.now;
  }

  private showCampaignComplete(): void {
    this.showOverlay('CAMPAIGN COMPLETE', 'The past and the future both made it.', 'ENTER  play again');
  }

  private showOverlay(title: string, body: string, prompt: string): void {
    this.overlay?.destroy();
    const cx = GAME_WIDTH / 2, cy = GAME_HEIGHT / 2;
    const c = this.add.container(0, 0).setDepth(100);
    c.add(this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.6).setOrigin(0));
    c.add(this.add.rectangle(cx, cy, 640, 240, 0x0d1117, 0.95).setStrokeStyle(3, 0xffd27a));
    c.add(this.add.text(cx, cy - 70, title, crisp({ fontFamily: SERIF, fontSize: '42px', color: '#ffd27a', fontStyle: 'bold' })).setOrigin(0.5));
    c.add(this.add.text(cx, cy, body, crisp({ fontSize: '17px', color: '#e6edf3', align: 'center', wordWrap: { width: 580 } })).setOrigin(0.5));
    const p = this.add.text(cx, cy + 75, prompt, crisp({ fontSize: '20px', fontStyle: 'bold', color: '#9ff7ff' })).setOrigin(0.5);
    c.add(p);
    this.tweens.add({ targets: p, alpha: 0.4, duration: 700, yoyo: true, repeat: -1 });
    c.setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, duration: 300 });
    this.overlay = c;
    this.overlayShownAt = this.time.now;
  }
}
