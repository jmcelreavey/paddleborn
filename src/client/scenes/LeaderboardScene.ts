import { Scene } from 'phaser';
import { apiLeaderboard } from '../api';
import { applyMenuCamera, menuPanel, view } from '../layout';
import { addMenuBackdrop } from '../render/menuBackdrop';
import { addUiText } from '../render/typography';
import { addModernButton, addModernPanel, PIXEL, sharpenSceneText, UI } from '../render/theme';
import { gameAudio } from '../audio';

export class LeaderboardScene extends Scene {
  constructor() {
    super('LeaderboardScene');
  }

  create() {
    const handleResize = () => {
      if (this.sys.isActive()) void this.render();
    };
    this.scale.on('resize', handleResize);
    this.events.once('shutdown', () => this.scale.off('resize', handleResize));
    void this.render();
  }

  private async render() {
    this.tweens.killAll();
    gameAudio.setMode('menu');
    for (const child of [...this.children.list]) child.destroy();

    applyMenuCamera(this);
    addMenuBackdrop(this);
    const v = view(this);
    const panel = menuPanel(v, 650, Math.min(480, v.height - 28));
    addModernPanel(this, panel.cx, panel.cy, panel.width, panel.height);

    const headerY = panel.top + 30;
    const footerY = panel.bottom - 52;
    const contentTop = panel.top + 58;
    const contentBottom = footerY - 24;
    const contentCy = (contentTop + contentBottom) / 2;

    addUiText(this, panel.cx, headerY, 'HALL OF RALLIES', 'title', { color: UI.goldSoft }).setOrigin(0.5).setDepth(2);

    try {
      const board = await apiLeaderboard();
      const entries = board.entries.slice(0, 14);
      const rowH = 24;
      const extra = board.playerRank ? rowH + 20 : 0;
      const listH = 28 + Math.max(1, entries.length) * rowH + extra;
      let y = contentCy - listH / 2 + 14;

      addUiText(this, panel.cx, y, `Date: ${board.utcDate}`, 'caption', { color: UI.muted }).setOrigin(0.5).setDepth(2);
      y += 28;

      if (entries.length === 0) {
        addUiText(this, panel.cx, y + 8, 'No daily runs posted yet.\nClear today\'s quest to claim the first spot.', 'body', {
          color: UI.muted,
          align: 'center',
          maxWidth: panel.width - 64,
          lineSpacing: 6,
        }).setOrigin(0.5, 0).setDepth(2);
      } else {
        for (const entry of entries) {
          addUiText(this, panel.cx, y, `#${entry.rank} ${entry.username}  ${entry.score}`, 'body', {
            color: UI.cream,
            maxWidth: panel.width - 48,
            align: 'center',
          }).setOrigin(0.5).setDepth(2);
          y += rowH;
        }
      }

      if (board.playerRank) {
        addUiText(this, panel.cx, Math.min(y + 12, contentBottom - 12), `Your rank: #${board.playerRank} (${board.playerScore})`, 'label', {
          color: PIXEL.mint,
        }).setOrigin(0.5).setDepth(2);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load leaderboard';
      addUiText(this, panel.cx, contentCy - 10, 'Could not load today\'s standings.', 'heading', {
        color: PIXEL.danger,
        align: 'center',
        maxWidth: panel.width - 48,
      }).setOrigin(0.5).setDepth(2);
      addUiText(this, panel.cx, contentCy + 28, message, 'caption', {
        color: UI.muted,
        align: 'center',
        maxWidth: panel.width - 64,
      }).setOrigin(0.5).setDepth(2);
    }

    addModernButton(this, panel.cx, footerY, 'BACK', () => this.scene.start('HomeScene'), false, { width: 220, height: 44 });
    sharpenSceneText(this);
  }
}
