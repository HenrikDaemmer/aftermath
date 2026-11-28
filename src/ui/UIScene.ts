import Phaser from 'phaser';
import type { Era, ItemId } from '../shared/types';
import { DIVIDER, ERA_YEARS, GAME_HEIGHT, GAME_WIDTH, HUD_HEIGHT, VIEWPORTS, YEARS_APART } from '../shared/constants';
import { getSession, type ToastTone } from '../game/Session';
import { getItem } from '../items/registry';

const FONT = 'monospace';
const TONE_COLORS: Record<ToastTone, string> = { info: '#ffffff', warn: '#ffb4a8', success: '#b8ffbf', time: '#9ff7ff' };

/** HUD, era labels, toasts, level-complete overlay and global keys. Read-only view of the session. */
export class UIScene extends Phaser.Scene {
  private levelText!: Phaser.GameObjects.Text;
  private slots!: Phaser.GameObjects.Container;
  private exitMarks!: Record<Era, Phaser.GameObjects.Text>;
  private toasts: Phaser.GameObjects.Text[] = [];
  private overlay?: Phaser.GameObjects.Container;
  private recordPanel!: Phaser.GameObjects.Container;
  private recordText!: Phaser.GameObjects.Text;
  private restartArmedUntil = 0;

  constructor() {
    super('ui');
  }

  create(): void {
    const s = getSession();

    // HUD bar
    this.add.rectangle(0, 0, GAME_WIDTH, HUD_HEIGHT, 0x0d1117, 0.92).setOrigin(0);
    this.levelText = this.add.text(14, 13, '', { fontFamily: FONT, fontSize: '16px', color: '#ffd27a', fontStyle: 'bold' });
    this.slots = this.add.container(300, 6);
    this.add.text(GAME_WIDTH - 14, 14, 'Q/E item · R reset · K K restart', { fontFamily: FONT, fontSize: '13px', color: '#8b949e' }).setOrigin(1, 0);

    // Divider between the eras
    const dy = VIEWPORTS.past.y + VIEWPORTS.past.h;
    this.add.rectangle(0, dy, GAME_WIDTH, DIVIDER, 0x0d1117).setOrigin(0);
    this.add.text(GAME_WIDTH / 2, dy + DIVIDER / 2, `  ▼  ${YEARS_APART} YEARS LATER  ▼  `, {
      fontFamily: FONT, fontSize: '12px', color: '#0d1117', backgroundColor: '#9ff7ff', padding: { x: 6, y: 2 },
    }).setOrigin(0.5);

    // Era labels
    const label = (era: Era, keys: string) => {
      const vp = VIEWPORTS[era];
      this.add.text(12, vp.y + 10, `${era.toUpperCase()} · ${ERA_YEARS[era]}`, {
        fontFamily: FONT, fontSize: '18px', color: era === 'past' ? '#5a3b22' : '#d7f6ff', fontStyle: 'bold',
      });
      this.add.text(12, vp.y + 32, keys, { fontFamily: FONT, fontSize: '12px', color: era === 'past' ? '#7a5537' : '#9fc6d4' });
      return this.add.text(GAME_WIDTH - 12, vp.y + 10, '', { fontFamily: FONT, fontSize: '14px', color: '#ffffff', backgroundColor: '#00000066', padding: { x: 6, y: 3 } }).setOrigin(1, 0);
    };
    this.exitMarks = { past: label('past', 'WASD · Q switch · E use item'), future: label('future', '← ↑ → ↓ · ENTER rewrite history') };

    // History book prompt (bottom of the future view)
    const fy = VIEWPORTS.future.y + VIEWPORTS.future.h;
    this.recordText = this.add.text(GAME_WIDTH / 2, fy - 16, '', {
      fontFamily: FONT, fontSize: '14px', color: '#3b2a17', align: 'center', lineSpacing: 6, wordWrap: { width: 820 },
    }).setOrigin(0.5, 1);
    const paper = this.add.rectangle(GAME_WIDTH / 2, fy - 8, 880, 10, 0xf3e6c4, 0.96).setOrigin(0.5, 1).setStrokeStyle(2, 0x6b4a2f);
    this.recordPanel = this.add.container(0, 0, [paper, this.recordText]).setDepth(40).setVisible(false);

    const offs = [
      s.on('level:loaded', ({ level, index, total }) => {
        this.overlay?.destroy();
        this.overlay = undefined;
        this.levelText.setText(`${level.name}  (${index + 1}/${total})`);
        this.renderExits({ past: false, future: false });
        if (level.hint) this.toast(level.hint, 'info');
      }),
      s.on('inventory:changed', ({ available, used, selected }) => this.renderInventory(available, used, selected)),
      s.on('toast', ({ text, tone }) => this.toast(text, tone)),
      s.on('exits:changed', (atExit) => this.renderExits(atExit)),
      s.on('level:complete', ({ isLast }) => this.showComplete(isLast)),
      s.on('record:focus', (focus) => {
        if (!focus) return void this.recordPanel.setVisible(false);
        this.recordText.setText(`📖 ${focus.record.title.toUpperCase()}\nIt says: “${focus.current}”\nENTER  rewrite as: “${focus.next}”`);
        const paper = this.recordPanel.getAt(0) as Phaser.GameObjects.Rectangle;
        paper.setSize(880, this.recordText.height + 18).setOrigin(0.5, 1);
        this.recordPanel.setVisible(true);
      }),
    ];
    this.events.once('shutdown', () => offs.forEach((off) => off()));

    // Global keys
    const kb = this.input.keyboard!;
    kb.on('keydown-R', () => !this.overlay && s.resetLevel());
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
      if (!this.overlay) return;
      if (s.campaignComplete) s.restartCampaign();
      else s.advance();
      if (s.campaignComplete) this.showCampaignComplete();
    });

    // Initial paint (the session loaded the level before this scene started).
    this.levelText.setText(`${s.level.name}  (${s.levelIndex + 1}/${s.levels.length})`);
    this.renderInventory(s.store.available(), s.store.usedThisLevel(), s.selectedItem());
    this.renderExits(s.atExit);
    if (s.level.hint) this.toast(s.level.hint, 'info');
  }

  private renderInventory(available: ItemId[], used: ItemId[], selected: ItemId | null): void {
    this.slots.removeAll(true);
    let x = 0;
    const slot = (id: ItemId, state: 'selected' | 'available' | 'used') => {
      const item = getItem(id);
      const w = 150;
      const bg = this.add.rectangle(x, 0, w, 32, state === 'selected' ? 0x3a2f12 : 0x161b22).setOrigin(0)
        .setStrokeStyle(2, state === 'selected' ? 0xffd27a : 0x30363d);
      const sw = this.add.rectangle(x + 6, 6, 20, 20, item.icon.color).setOrigin(0);
      const t = this.add.text(x + 32, 8, item.name, { fontFamily: FONT, fontSize: '13px', color: state === 'used' ? '#6e7681' : '#e6edf3' });
      const parts: Phaser.GameObjects.GameObject[] = [bg, sw, t];
      if (state === 'used') {
        sw.setAlpha(0.3);
        parts.push(this.add.rectangle(x + 4, 16, w - 8, 2, 0x6e7681).setOrigin(0, 0.5));
      }
      this.slots.add(parts);
      x += w + 8;
    };
    const selectedAt = selected ? available.indexOf(selected) : -1;
    available.forEach((id, i) => slot(id, i === selectedAt ? 'selected' : 'available'));
    used.forEach((id) => slot(id, 'used'));
    if (!available.length && !used.length) this.slots.add(this.add.text(0, 8, 'Inventory empty', { fontFamily: FONT, fontSize: '13px', color: '#6e7681' }));
  }

  private renderExits(atExit: Record<Era, boolean>): void {
    for (const era of ['past', 'future'] as const) {
      this.exitMarks[era].setText(atExit[era] ? '✔ at exit' : '○ reach the exit').setColor(atExit[era] ? '#b8ffbf' : '#ffffff');
    }
  }

  private toast(text: string, tone: ToastTone): void {
    const y0 = VIEWPORTS.future.y + 12;
    const t = this.add.text(GAME_WIDTH / 2, y0, text, {
      fontFamily: FONT, fontSize: '16px', color: TONE_COLORS[tone], backgroundColor: '#0d1117dd', padding: { x: 12, y: 6 },
    }).setOrigin(0.5, 0).setDepth(50).setAlpha(0);
    this.toasts.unshift(t);
    this.toasts.forEach((o, i) => this.tweens.add({ targets: o, y: y0 + i * 34, duration: 150 }));
    this.tweens.add({ targets: t, alpha: 1, duration: 150 });
    this.time.delayedCall(tone === 'time' ? 4200 : 3000, () =>
      this.tweens.add({
        targets: t, alpha: 0, duration: 300,
        onComplete: () => {
          this.toasts = this.toasts.filter((o) => o !== t);
          t.destroy();
        },
      }),
    );
    if (this.toasts.length > 3) this.toasts.pop()?.destroy();
  }

  private showComplete(isLast: boolean): void {
    const s = getSession();
    const carried = s.store.available().map((id) => getItem(id).name).join(', ') || 'nothing';
    this.showOverlay('LEVEL COMPLETE', `Both of you made it.\nItems carried forward: ${carried}`, isLast ? 'ENTER  finish campaign' : 'ENTER  next level');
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
    c.add(this.add.text(cx, cy - 70, title, { fontFamily: 'Georgia, serif', fontSize: '42px', color: '#ffd27a', fontStyle: 'bold' }).setOrigin(0.5));
    c.add(this.add.text(cx, cy, body, { fontFamily: FONT, fontSize: '16px', color: '#e6edf3', align: 'center', wordWrap: { width: 580 } }).setOrigin(0.5));
    const p = this.add.text(cx, cy + 75, prompt, { fontFamily: FONT, fontSize: '20px', color: '#9ff7ff' }).setOrigin(0.5);
    c.add(p);
    this.tweens.add({ targets: p, alpha: 0.4, duration: 700, yoyo: true, repeat: -1 });
    c.setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, duration: 300 });
    this.overlay = c;
  }
}
