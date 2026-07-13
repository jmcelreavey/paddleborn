import { Scene } from 'phaser';
import { apiLeaderboard } from '../api';
import { applyMenuCamera, bookLayout, menuPanel, view } from '../layout';
import { addMenuBackdrop } from '../render/menuBackdrop';
import { addUiText } from '../render/typography';
import { addModernButton, addModernPanel, PIXEL, sharpenSceneText, UI } from '../render/theme';
import { gameAudio } from '../audio';
import { playerIsGuest } from '../auth';

export class LeaderboardScene extends Scene {
  private renderGeneration = 0;

  constructor() {
    super('LeaderboardScene');
  }

  create() {
    const handleResize = () => {
      if (this.sys.isActive()) void this.render();
    };
    this.scale.on('resize', handleResize);
    this.events.once('shutdown', () => {
      this.scale.off('resize', handleResize);
    });
    gameAudio.setMode('menu', { continue: true });
    void this.render();
  }

  private leaderboardMetrics(
    entryCount: number,
    hasPlayerRank: boolean,
    hasGuestHint: boolean,
    portrait: boolean,
    panelHeight: number,
  ) {
    const rowH = portrait ? 26 : 24;
    const dateLine = 28;
    const emptyBlock = entryCount === 0 ? 52 : 0;
    const footerBlock = hasPlayerRank || hasGuestHint ? rowH + 16 : 0;
    const headerBlock = 58;
    const footerButton = 76;
    const listBudget = panelHeight - headerBlock - footerButton - dateLine - emptyBlock - footerBlock;
    const maxRows = portrait
      ? Math.max(6, Math.min(24, Math.floor(listBudget / rowH)))
      : Math.max(6, Math.min(14, Math.floor(listBudget / rowH)));
    const listH = dateLine + Math.max(1, Math.min(entryCount, maxRows)) * rowH + emptyBlock + footerBlock;
    const contentH = headerBlock + listH + footerButton;
    return { rowH, dateLine, emptyBlock, footerBlock, headerBlock, footerButton, maxRows, contentH, listH };
  }

  private panelShell(v: ReturnType<typeof view>, portrait: boolean, layout: ReturnType<typeof bookLayout> | undefined, panelWidth: number, panelHeight: number) {
    return portrait
      ? {
          cx: layout!.centerX,
          cy: layout!.top + layout!.height / 2,
          width: panelWidth,
          height: panelHeight,
          left: layout!.centerX - panelWidth / 2,
          top: layout!.top + (layout!.height - panelHeight) / 2,
          right: layout!.centerX + panelWidth / 2,
          bottom: layout!.top + (layout!.height + panelHeight) / 2,
        }
      : menuPanel(v, 650, panelHeight);
  }

  private async render() {
    const generation = ++this.renderGeneration;
    this.tweens.killAll();
    for (const child of [...this.children.list]) child.destroy();

    applyMenuCamera(this);
    addMenuBackdrop(this);
    const v = view(this);
    const portrait = v.portrait;
    const layout = portrait ? bookLayout(v) : undefined;
    const panelWidth = Math.min(650, (layout?.width ?? v.width) - 24);
    const panelHeightCap = portrait ? layout!.height - 20 : Math.min(480, v.height - 28);
    const loadingPanelH = portrait ? Math.min(280, panelHeightCap) : Math.min(320, v.height - 28);
    const loadingPanel = this.panelShell(v, portrait, layout, panelWidth, loadingPanelH);
    addModernPanel(this, loadingPanel.cx, loadingPanel.cy, loadingPanel.width, loadingPanel.height);
    addUiText(this, loadingPanel.cx, loadingPanel.top + 30, 'HALL OF RALLIES', 'title', { color: UI.goldSoft }).setOrigin(0.5).setDepth(2);
    addUiText(this, loadingPanel.cx, loadingPanel.cy, 'Summoning the standings…', 'body', {
      color: UI.muted,
      align: 'center',
      maxWidth: loadingPanel.width - 64,
    }).setOrigin(0.5).setDepth(2);
    sharpenSceneText(this);

    const headerY = 30;
    const footerY = 52;

    try {
      const board = await apiLeaderboard();
      if (generation !== this.renderGeneration) return;
      for (const child of [...this.children.list]) child.destroy();
      applyMenuCamera(this);
      addMenuBackdrop(this);
      const hasPlayerRank = Boolean(board.playerRank);
      const hasGuestHint = !hasPlayerRank && playerIsGuest();
      const metrics = this.leaderboardMetrics(
        board.entries.length,
        hasPlayerRank,
        hasGuestHint,
        portrait,
        panelHeightCap,
      );
      const panelH = portrait
        ? Math.min(panelHeightCap, Math.max(260, metrics.contentH + 16))
        : Math.min(480, v.height - 28);
      const panel = this.panelShell(v, portrait, layout, panelWidth, panelH);
      addModernPanel(this, panel.cx, panel.cy, panel.width, panel.height);

      const titleY = panel.top + headerY;
      const backY = panel.bottom - footerY;
      const contentTop = panel.top + 58;
      const contentBottom = backY - 24;
      const entries = board.entries.slice(0, metrics.maxRows);
      const listBlockH = metrics.listH;
      let y = contentTop + Math.max(0, (contentBottom - contentTop - listBlockH) / 2) + 14;

      addUiText(this, panel.cx, titleY, 'HALL OF RALLIES', 'title', { color: UI.goldSoft }).setOrigin(0.5).setDepth(2);
      addUiText(this, panel.cx, y, `Date: ${board.utcDate}`, 'caption', { color: UI.muted }).setOrigin(0.5).setDepth(2);
      y += metrics.dateLine;

      if (entries.length === 0) {
        addUiText(this, panel.cx, y + 8, 'No brave souls yet.\nClear today\'s curse to claim first spot.', 'body', {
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
          y += metrics.rowH;
        }
      }

      if (board.playerRank) {
        addUiText(this, panel.cx, Math.min(y + 12, contentBottom - 12), `Your shame tier: #${board.playerRank} (${board.playerScore})`, 'label', {
          color: PIXEL.mint,
        }).setOrigin(0.5).setDepth(2);
      } else if (playerIsGuest()) {
        addUiText(this, panel.cx, Math.min(y + 12, contentBottom - 12), 'Sign in to post your shame score', 'label', {
          color: UI.goldSoft,
        }).setOrigin(0.5).setDepth(2);
      }

      addModernButton(this, panel.cx, backY, 'BACK', () => this.scene.start('HomeScene'), false, {
        width: 220,
        height: 44,
        touchFriendly: portrait || window.innerWidth < 600,
      });
    } catch (error) {
      if (generation !== this.renderGeneration) return;
      for (const child of [...this.children.list]) child.destroy();
      applyMenuCamera(this);
      addMenuBackdrop(this);
      const panel = this.panelShell(v, portrait, layout, panelWidth, Math.min(320, panelHeightCap));
      addModernPanel(this, panel.cx, panel.cy, panel.width, panel.height);
      const message = error instanceof Error ? error.message : 'Failed to load leaderboard';
      const contentCy = (panel.top + panel.bottom) / 2;
      addUiText(this, panel.cx, panel.top + 30, 'HALL OF RALLIES', 'title', { color: UI.goldSoft }).setOrigin(0.5).setDepth(2);
      addUiText(this, panel.cx, contentCy - 10, 'The standings refused to load.', 'heading', {
        color: PIXEL.danger,
        align: 'center',
        maxWidth: panel.width - 48,
      }).setOrigin(0.5).setDepth(2);
      addUiText(this, panel.cx, contentCy + 28, message, 'caption', {
        color: UI.muted,
        align: 'center',
        maxWidth: panel.width - 64,
      }).setOrigin(0.5).setDepth(2);
      addModernButton(this, panel.cx - 66, panel.bottom - 52, 'RETRY', () => { void this.render(); }, false, {
        width: 120,
        height: 44,
        touchFriendly: portrait || window.innerWidth < 600,
      });
      addModernButton(this, panel.cx + 66, panel.bottom - 52, 'BACK', () => this.scene.start('HomeScene'), false, {
        width: 120,
        height: 44,
        touchFriendly: portrait || window.innerWidth < 600,
      });
    }

    sharpenSceneText(this);
  }
}
