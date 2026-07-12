import { Scene } from 'phaser';
import { GAME_RULESET_VERSION } from '../../shared/constants';
import { apiSubmitRun } from '../api';
import { applyMenuCamera, menuPanel, view } from '../layout';
import { showAchievementToasts } from '../render/achievementToast';
import { addMenuBackdrop } from '../render/menuBackdrop';
import { addUiText } from '../render/typography';
import { addModernButton, addModernPanel, PIXEL, sharpenSceneText, UI } from '../render/theme';
import { clearActiveRun, gameState, updateProfile } from '../state';
import { gameAudio } from '../audio';

export class ResultScene extends Scene {
  constructor() {
    super('ResultScene');
  }

  async create() {
    gameAudio.setMode('menu');
    applyMenuCamera(this);
    addMenuBackdrop(this);
    const runtime = gameState.activeRun;
    if (!runtime) {
      this.scene.start('HomeScene');
      return;
    }
    const snapshot = runtime.engine.snapshot();
    const result = runtime.engine.result();
    const v = view(this);
    const panel = menuPanel(v, 680, Math.min(520, v.height - 28));
    const wrap = Math.min(580, panel.width - 48);

    addModernPanel(this, panel.cx, panel.cy, panel.width, panel.height);

    const renderSuccess = (
      title: string,
      titleColor: string,
      lines: { text: string; role: 'title' | 'caption' | 'micro' | 'heading'; color: string; bold?: boolean }[],
      buttons: { label: string; action: () => void }[],
    ) => {
      const lineH = { title: 36, caption: 26, micro: 22, heading: 30 };
      const buttonsH = buttons.length * 52 + Math.max(0, buttons.length - 1) * 12;
      const bodyH = 48 + lineH.title + lines.reduce((sum, line) => sum + lineH[line.role], 0);
      const totalH = bodyH + buttonsH + 24;
      let y = panel.cy - totalH / 2 + 24;

      addUiText(this, panel.cx, y, title, 'display', { color: titleColor }).setOrigin(0.5).setDepth(2);
      y += lineH.title + 8;

      for (const line of lines) {
        addUiText(this, panel.cx, y, line.text, line.role, {
          color: line.color,
          align: 'center',
          wordWrap: { width: wrap },
          ...(line.bold ? { fontStyle: 'bold' as const } : {}),
        }).setOrigin(0.5, 0).setDepth(2);
        y += lineH[line.role];
      }

      y = panel.cy + totalH / 2 - buttonsH + 26;
      for (const button of buttons) {
        this.makeButton(panel.cx, y, button.label, button.action);
        y += 52;
      }
      sharpenSceneText(this);
    };

    try {
      const response = await apiSubmitRun({ runId: runtime.runId, rulesetVersion: GAME_RULESET_VERSION, trace: runtime.trace() });
      updateProfile(response.profile);
      clearActiveRun();

      const lines: { text: string; role: 'title' | 'caption' | 'micro' | 'heading'; color: string; bold?: boolean }[] = [
        { text: `Collected ${response.rewards.totalAwarded} coins`, role: 'title', color: PIXEL.cream },
      ];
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
          text: `Daily score ${response.daily.score} · ${response.daily.actsCleared} acts · ${response.daily.contractsCompleted} contracts${response.daily.personalBest ? ' · NEW BEST' : ''}`,
          role: 'caption',
          color: '#86efac',
        });
        if (response.daily.completedContracts.length) {
          lines.push({ text: `Contracts cleared: ${response.daily.completedContracts.join(', ')}`, role: 'micro', color: PIXEL.gold });
        }
      }
      if (response.newAchievements.length) {
        showAchievementToasts(this, response.newAchievements);
      }

      const buttons = [{ label: 'BACK TO THE PIT', action: () => this.scene.start('HomeScene') }];
      if (runtime.mode === 'daily') buttons.push({ label: 'HALL OF RALLIES', action: () => this.scene.start('LeaderboardScene') });

      renderSuccess(
        snapshot.completed ? 'LEDGER SETTLED' : 'DEBT UNPAID',
        snapshot.completed ? PIXEL.mint : UI.accentSoft,
        lines,
        buttons,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Submission failed';
      renderSuccess('SUBMISSION FAILED', UI.accentSoft, [{ text: message, role: 'heading', color: UI.accentSoft }], [{
        label: 'HOME',
        action: () => {
          clearActiveRun();
          this.scene.start('HomeScene');
        },
      }]);
    }
  }

  private makeButton(x: number, y: number, label: string, onClick: () => void) {
    addModernButton(this, x, y, label, onClick, false, { width: Math.min(300, view(this).width - 80), height: 48 });
  }
}
