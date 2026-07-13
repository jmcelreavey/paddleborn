import { Scene } from 'phaser';
import type * as Phaser from 'phaser';
import { GAME_RULESET_VERSION } from '../../shared/constants';
import { buildDailyExclusiveSnapshot } from '../../shared/dailyExclusives';
import {
  failureAttribution,
  formatRunStats,
  nextObjectiveHint,
} from '../../shared/runSummary';
import { apiSubmitRun } from '../api';
import { applyMenuCamera, menuPanel, panelContentSpacing, view } from '../layout';
import { showAchievementToasts } from '../render/achievementToast';
import { addMenuBackdrop } from '../render/menuBackdrop';
import { addUiText } from '../render/typography';
import { addModernButton, addModernPanel, PIXEL, sharpenSceneText, UI } from '../render/theme';
import { clearActiveRun, gameState, updateProfile } from '../state';
import { gameAudio } from '../audio';
import { playerIsGuest, promptLoginForSave } from '../auth';

type ResultLine = { text: string; role: 'title' | 'caption' | 'micro' | 'heading'; color: string; bold?: boolean };

export class ResultScene extends Scene {
  private detailsOpen = false;
  private detailLines: ResultLine[] = [];
  private primaryLines: ResultLine[] = [];
  private resultTitle = '';
  private resultTitleColor: string = PIXEL.cream;
  private resultButtons: { label: string; action: () => void }[] = [];

  constructor() {
    super('ResultScene');
  }

  async create() {
    applyMenuCamera(this);
    addMenuBackdrop(this);
    const runtime = gameState.activeRun;
    if (!runtime) {
      this.scene.start('HomeScene');
      return;
    }
    const snapshot = runtime.engine.snapshot();
    const result = runtime.engine.result();
    const currentAct = runtime.engine.currentAct;
    const profile = gameState.profile;
    gameAudio.unlockRunTheme();
    gameAudio.setMode(snapshot.completed ? 'victory' : 'defeat');
    const v = view(this);
    const panel = menuPanel(v, 680, Math.min(520, v.height - 28));
    const spacing = panelContentSpacing(v.portrait);
    const wrap = Math.min(580, panel.width - spacing.insetX * 2);

    addModernPanel(this, panel.cx, panel.cy, panel.width, panel.height);
    addUiText(this, panel.cx, panel.cy - 12, 'SETTLING WITH THE LEDGER…', 'heading', {
      color: UI.goldSoft,
      align: 'center',
      maxWidth: wrap,
    }).setOrigin(0.5).setDepth(2);
    addUiText(this, panel.cx, panel.cy + 28, 'Counting coins and contracts.', 'caption', {
      color: UI.muted,
      align: 'center',
      maxWidth: wrap,
    }).setOrigin(0.5).setDepth(2);
    sharpenSceneText(this);

    try {
      const response = await apiSubmitRun({ runId: runtime.runId, rulesetVersion: GAME_RULESET_VERSION, trace: runtime.trace() });
      updateProfile(response.profile);
      if (response.daily?.exclusiveGranted && gameState.boot) {
        gameState.boot.init.dailyExclusive = buildDailyExclusiveSnapshot(response.profile, gameState.boot.init.utcDate);
      }
      clearActiveRun();

      this.resultTitle = snapshot.completed ? 'LEDGER SETTLED' : 'DEBT UNPAID';
      this.resultTitleColor = snapshot.completed ? PIXEL.mint : UI.accentSoft;

      this.primaryLines = [
        { text: `Scraped ${response.rewards.totalAwarded} coins from the pit`, role: 'title', color: PIXEL.cream },
      ];
      if (profile) {
        this.primaryLines.push({
          text: `Next: ${nextObjectiveHint(result, profile, runtime.mode)}`,
          role: 'micro',
          color: '#cbd5e1',
        });
      }
      if (response.rewards.firstClearBonus > 0) {
        this.primaryLines.unshift({
          text: 'FIRST CLEAR.',
          role: 'heading',
          color: '#fcd34d',
          bold: true,
        });
      }
      if (response.daily?.exclusiveGranted) {
        this.primaryLines.push({
          text: `Daily bounty claimed: ${response.daily.exclusiveGranted.name}`,
          role: 'caption',
          color: '#fcd34d',
          bold: true,
        });
      }
      if (playerIsGuest()) {
        this.primaryLines.push({
          text: 'Guest run. Sign in today to keep coins and claim the bounty.',
          role: 'micro',
          color: UI.goldSoft,
        });
      }

      this.detailLines = [
        { text: formatRunStats(result), role: 'caption', color: '#94a3b8' },
      ];
      const lossReason = failureAttribution({
        result,
        act: currentAct,
        rivalPoints: snapshot.rivalPoints,
        hp: snapshot.hp,
      });
      if (lossReason) {
        this.detailLines.push({ text: `What went wrong: ${lossReason}`, role: 'caption', color: UI.accentSoft });
      }
      const rewards = [
        response.rewards.runCoins && `Run ${response.rewards.runCoins}`,
        response.rewards.runCompletion && `Complete ${response.rewards.runCompletion}`,
        response.rewards.actCompletion && `Acts ${response.rewards.actCompletion}`,
        response.rewards.contractBonus && `Contract ${response.rewards.contractBonus}`,
        response.rewards.firstClearBonus && `First clear ${response.rewards.firstClearBonus}`,
        response.rewards.personalBestBonus && `Personal best ${response.rewards.personalBestBonus}`,
      ].filter(Boolean).join(' · ');
      if (rewards) this.detailLines.push({ text: rewards, role: 'caption', color: '#cbd5e1' });
      if (result.heatBonusCoins > 0) {
        this.detailLines.push({
          text: `Rally Heat +${result.heatBonusCoins} coins · +${result.heatBonusScore} score`,
          role: 'caption',
          color: '#fb7185',
          bold: true,
        });
      }
      if (response.daily) {
        this.detailLines.push({
          text: `Daily score ${response.daily.score} · ${response.daily.actsCleared} acts · ${response.daily.contractsCompleted} contracts${response.daily.personalBest ? ' · PERSONAL BEST' : ''}`,
          role: 'caption',
          color: '#86efac',
        });
        if (response.daily.completedContracts.length) {
          this.detailLines.push({ text: `Contracts paid: ${response.daily.completedContracts.join(', ')}`, role: 'micro', color: PIXEL.gold });
        }
      }

      if (response.newAchievements.length) {
        showAchievementToasts(this, response.newAchievements);
      }

      this.resultButtons = [
        { label: 'BACK TO THE PIT', action: () => { this.scene.start('HomeScene'); } },
      ];
      if (runtime.mode === 'daily') {
        this.resultButtons.push({ label: 'HALL OF RALLIES', action: () => { this.scene.start('LeaderboardScene'); } });
      }
      if (playerIsGuest()) {
        this.resultButtons.unshift({ label: 'SIGN IN TO SAVE', action: () => { promptLoginForSave(); } });
      }

      this.paintResult(panel.cx, panel.cy, panel.width, panel.height, wrap, spacing);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The Ledger rejected your receipt';
      for (const child of [...this.children.list]) child.destroy();
      applyMenuCamera(this);
      addMenuBackdrop(this);
      addModernPanel(this, panel.cx, panel.cy, panel.width, panel.height);
      this.primaryLines = [{ text: message, role: 'heading', color: UI.accentSoft }];
      this.detailLines = [];
      this.resultTitle = 'LEDGER REJECTED';
      this.resultTitleColor = UI.accentSoft;
      this.resultButtons = [{
        label: 'HOME',
        action: () => {
          clearActiveRun();
          this.scene.start('HomeScene');
        },
      }];
      this.paintResult(panel.cx, panel.cy, panel.width, panel.height, wrap, spacing);
      gameAudio.setMode('defeat');
    }
  }

  private paintResult(
    cx: number,
    cy: number,
    width: number,
    height: number,
    wrap: number,
    spacing: ReturnType<typeof panelContentSpacing>,
  ) {
    for (const child of [...this.children.list]) child.destroy();
    applyMenuCamera(this);
    addMenuBackdrop(this);
    addModernPanel(this, cx, cy, width, height);

    const lines = this.detailsOpen ? [...this.primaryLines, ...this.detailLines] : this.primaryLines;
    const lineGap = spacing.lineGap + 2;
    const toggleH = this.detailLines.length ? 40 : 0;
    const buttonsH = this.resultButtons.length * 52 + Math.max(0, this.resultButtons.length - 1) * 12;
    const titleH = this.measureLine(this.resultTitle, 'display', { color: this.resultTitleColor }, wrap, false);
    let bodyH = spacing.insetY * 2 + titleH + spacing.blockGap;
    for (const line of lines) {
      bodyH += this.measureLine(line.text, line.role, {
        color: line.color,
        ...(line.bold ? { fontStyle: 'bold' as const } : {}),
      }, wrap) + lineGap;
    }
    if (lines.length > 0) bodyH -= lineGap;
    const totalH = bodyH + toggleH + buttonsH + spacing.insetY;
    let y = cy - totalH / 2 + spacing.insetY;

    addUiText(this, cx, y, this.resultTitle, 'display', { color: this.resultTitleColor }).setOrigin(0.5).setDepth(2);
    y += titleH + spacing.blockGap;

    for (const line of lines) {
      const text = addUiText(this, cx, y, line.text, line.role, {
        color: line.color,
        align: 'center',
        wordWrap: { width: wrap, useAdvancedWrap: true },
        ...(line.bold ? { fontStyle: 'bold' as const } : {}),
      }).setOrigin(0.5, 0).setDepth(2);
      y += text.height + lineGap;
    }

    if (this.detailLines.length) {
      addModernButton(this, cx, y + 18, this.detailsOpen ? 'HIDE DETAILS' : 'SHOW DETAILS', () => {
        this.detailsOpen = !this.detailsOpen;
        this.paintResult(cx, cy, width, height, wrap, spacing);
      }, false, {
        width: Math.min(220, wrap * 0.5),
        height: 36,
        variant: 'secondary',
        touchFriendly: true,
      });
    }

    y = cy + totalH / 2 - buttonsH + spacing.insetY + 2;
    for (const button of this.resultButtons) {
      this.makeButton(cx, y, button.label, button.action);
      y += 52;
    }
    sharpenSceneText(this);
  }

  private measureLine(
    text: string,
    role: 'title' | 'caption' | 'micro' | 'heading' | 'display',
    extra: Phaser.Types.GameObjects.Text.TextStyle = {},
    wrap: number,
    wrapText = true,
  ) {
    const probe = addUiText(this, -10000, -10000, text, role, {
      align: 'center',
      ...(wrapText ? { wordWrap: { width: wrap, useAdvancedWrap: true } } : {}),
      ...extra,
    });
    const height = probe.height;
    probe.destroy();
    return height;
  }

  private makeButton(x: number, y: number, label: string, onClick: () => void) {
    const v = view(this);
    addModernButton(this, x, y, label, onClick, false, {
      width: Math.min(300, v.width - 80),
      height: 48,
      touchFriendly: v.portrait || window.innerWidth < 600,
    });
  }
}
