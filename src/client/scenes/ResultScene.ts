import { Scene } from 'phaser';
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

export class ResultScene extends Scene {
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
    addUiText(this, panel.cx, panel.cy + 28, 'Tallying coins, contracts, and shame.', 'caption', {
      color: UI.muted,
      align: 'center',
      maxWidth: wrap,
    }).setOrigin(0.5).setDepth(2);
    sharpenSceneText(this);

    const measureLine = (
      text: string,
      role: 'title' | 'caption' | 'micro' | 'heading' | 'display',
      extra: Phaser.Types.GameObjects.Text.TextStyle = {},
      wrapText = true,
    ) => {
      const probe = addUiText(this, -10000, -10000, text, role, {
        align: 'center',
        ...(wrapText ? { wordWrap: { width: wrap, useAdvancedWrap: true } } : {}),
        ...extra,
      });
      const height = probe.height;
      probe.destroy();
      return height;
    };

    const renderSuccess = (
      title: string,
      titleColor: string,
      lines: { text: string; role: 'title' | 'caption' | 'micro' | 'heading'; color: string; bold?: boolean }[],
      buttons: { label: string; action: () => void }[],
    ) => {
      const lineGap = spacing.lineGap + 2;
      const buttonsH = buttons.length * 52 + Math.max(0, buttons.length - 1) * 12;
      const titleH = measureLine(title, 'display', { color: titleColor }, false);
      let bodyH = spacing.insetY * 2 + titleH + spacing.blockGap;
      for (const line of lines) {
        bodyH += measureLine(line.text, line.role, {
          color: line.color,
          ...(line.bold ? { fontStyle: 'bold' as const } : {}),
        }) + lineGap;
      }
      if (lines.length > 0) bodyH -= lineGap;
      const totalH = bodyH + buttonsH + spacing.insetY;
      let y = panel.cy - totalH / 2 + spacing.insetY;

      addUiText(this, panel.cx, y, title, 'display', { color: titleColor }).setOrigin(0.5).setDepth(2);
      y += titleH + spacing.blockGap;

      for (const line of lines) {
        const text = addUiText(this, panel.cx, y, line.text, line.role, {
          color: line.color,
          align: 'center',
          wordWrap: { width: wrap, useAdvancedWrap: true },
          ...(line.bold ? { fontStyle: 'bold' as const } : {}),
        }).setOrigin(0.5, 0).setDepth(2);
        y += text.height + lineGap;
      }

      y = panel.cy + totalH / 2 - buttonsH + spacing.insetY + 2;
      for (const button of buttons) {
        this.makeButton(panel.cx, y, button.label, button.action);
        y += 52;
      }
      sharpenSceneText(this);
    };

    try {
      const response = await apiSubmitRun({ runId: runtime.runId, rulesetVersion: GAME_RULESET_VERSION, trace: runtime.trace() });
      updateProfile(response.profile);
      if (response.daily?.exclusiveGranted && gameState.boot) {
        gameState.boot.init.dailyExclusive = buildDailyExclusiveSnapshot(response.profile, gameState.boot.init.utcDate);
      }
      clearActiveRun();

      for (const child of [...this.children.list]) child.destroy();
      applyMenuCamera(this);
      addMenuBackdrop(this);
      addModernPanel(this, panel.cx, panel.cy, panel.width, panel.height);

      const lines: { text: string; role: 'title' | 'caption' | 'micro' | 'heading'; color: string; bold?: boolean }[] = [
        { text: `Scraped ${response.rewards.totalAwarded} coins from the pit`, role: 'title', color: PIXEL.cream },
        { text: formatRunStats(result), role: 'caption', color: '#94a3b8' },
      ];
      const lossReason = failureAttribution({
        result,
        act: currentAct,
        rivalPoints: snapshot.rivalPoints,
        hp: snapshot.hp,
      });
      if (lossReason) {
        lines.push({ text: `What went wrong: ${lossReason}`, role: 'caption', color: UI.accentSoft });
      }
      if (profile) {
        lines.push({
          text: `Next: ${nextObjectiveHint(result, profile, runtime.mode)}`,
          role: 'micro',
          color: '#cbd5e1',
        });
      }
      if (response.rewards.firstClearBonus > 0) {
        lines.unshift({
          text: 'FIRST CLEAR. The pit begrudgingly noticed.',
          role: 'heading',
          color: '#fcd34d',
          bold: true,
        });
      }
      const rewards = [
        response.rewards.runCoins && `Run ${response.rewards.runCoins}`,
        response.rewards.runCompletion && `Complete ${response.rewards.runCompletion}`,
        response.rewards.actCompletion && `Acts ${response.rewards.actCompletion}`,
        response.rewards.contractBonus && `Contract ${response.rewards.contractBonus}`,
        response.rewards.firstClearBonus && `First clear ${response.rewards.firstClearBonus}`,
        response.rewards.personalBestBonus && `Personal best ${response.rewards.personalBestBonus}`,
      ].filter(Boolean).join(' · ');
      if (rewards) lines.push({ text: rewards, role: 'caption', color: '#cbd5e1' });
      if (result.heatBonusCoins > 0) {
        lines.push({
          text: `Rally Heat +${result.heatBonusCoins} coins · +${result.heatBonusScore} score`,
          role: 'caption',
          color: '#fb7185',
          bold: true,
        });
      }
      if (response.daily) {
        lines.push({
          text: `Daily score ${response.daily.score} · ${response.daily.actsCleared} acts · ${response.daily.contractsCompleted} contracts${response.daily.personalBest ? ' · NEW SHAME RECORD' : ''}`,
          role: 'caption',
          color: '#86efac',
        });
        if (response.daily.completedContracts.length) {
          lines.push({ text: `Contracts paid: ${response.daily.completedContracts.join(', ')}`, role: 'micro', color: PIXEL.gold });
        }
        if (response.daily.exclusiveGranted) {
          lines.push({
            text: `Daily bounty claimed: ${response.daily.exclusiveGranted.name}`,
            role: 'caption',
            color: '#fcd34d',
            bold: true,
          });
        }
      }
      if (response.newAchievements.length) {
        showAchievementToasts(this, response.newAchievements);
      }
      if (playerIsGuest()) {
        lines.push({
          text: 'Guest run. Sign in before the Ledger forgets you.',
          role: 'micro',
          color: UI.goldSoft,
        });
      }

      const buttons: { label: string; action: () => void }[] = [
        { label: 'BACK TO THE PIT', action: () => { this.scene.start('HomeScene'); } },
      ];
      if (runtime.mode === 'daily') {
        buttons.push({ label: 'HALL OF RALLIES', action: () => { this.scene.start('LeaderboardScene'); } });
      }
      if (playerIsGuest()) {
        buttons.unshift({ label: 'SIGN IN TO SAVE', action: () => { promptLoginForSave(); } });
      }

      renderSuccess(
        snapshot.completed ? 'LEDGER SETTLED' : 'DEBT UNPAID',
        snapshot.completed ? PIXEL.mint : UI.accentSoft,
        lines,
        buttons,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The Ledger rejected your receipt';
      for (const child of [...this.children.list]) child.destroy();
      applyMenuCamera(this);
      addMenuBackdrop(this);
      addModernPanel(this, panel.cx, panel.cy, panel.width, panel.height);
      renderSuccess('LEDGER REJECTED', UI.accentSoft, [{ text: message, role: 'heading', color: UI.accentSoft }], [{
        label: 'HOME',
        action: () => {
          clearActiveRun();
          this.scene.start('HomeScene');
        },
      }]);
      gameAudio.setMode('defeat');
    }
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
