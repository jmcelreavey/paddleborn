import { Scene } from 'phaser';
import { STANDARD_RETIRE_MIN_ROUNDS } from '../../shared/constants';
import { perkById } from '../../shared/perks';
import { applyMenuCamera, menuPanel, panelContentSpacing, view } from '../layout';
import { addMenuBackdrop } from '../render/menuBackdrop';
import { addUiText } from '../render/typography';
import { addModernButton, addModernPanel, PIXEL, sharpenSceneText } from '../render/theme';
import { gameState } from '../state';

export class DraftScene extends Scene {
  constructor() {
    super('DraftScene');
  }

  create() {
    applyMenuCamera(this);
    addMenuBackdrop(this);
    const runtime = gameState.activeRun;
    if (!runtime) {
      this.scene.start('HomeScene');
      return;
    }
    const v = view(this);
    const spacing = panelContentSpacing(v.portrait);
    const panel = menuPanel(v, 700, Math.min(520, v.height - 28));
    const buttonW = Math.min(520, panel.width - spacing.insetX * 2);
    const buttonH = 58;
    const descGap = spacing.lineGap;
    const snapshot = runtime.engine.snapshot();
    const contractLine = snapshot.contractCompleted;
    const canRetire = runtime.mode === 'standard' && snapshot.totalRoundsWon >= STANDARD_RETIRE_MIN_ROUNDS;

    addModernPanel(this, panel.cx, panel.cy, panel.width, panel.height);
    addUiText(this, panel.cx, panel.top + spacing.insetY + 26, 'PICK YOUR POISON', 'display', { color: PIXEL.gold }).setOrigin(0.5).setDepth(2);
    if (contractLine) {
      addUiText(this, panel.cx, panel.top + spacing.insetY + 66, 'CONTRACT HONORED', 'label', { fontStyle: 'bold', color: PIXEL.mint }).setOrigin(0.5).setDepth(2);
    }

    const options = runtime.engine.draftOptions();
    const headerBottom = panel.top + spacing.insetY + (contractLine ? 90 : 70);
    const gap = spacing.blockGap;
    const optionBlocks = options.map((perkId) => {
      const perk = perkById(perkId);
      if (!perk) return { perkId, perk: null, blockH: 0 };
      const descProbe = addUiText(this, -10000, -10000, perk.desc, 'micro', {
        color: '#94a3b8',
        align: 'center',
        wordWrap: { width: buttonW - 24 },
      });
      const descH = descProbe.height;
      descProbe.destroy();
      return { perkId, perk, blockH: buttonH + descGap + descH };
    }).filter((entry) => entry.perk);
    const retireH = canRetire ? 48 + spacing.blockGap : 0;
    const stackH = optionBlocks.reduce((sum, entry, index) => sum + entry.blockH + (index > 0 ? gap : 0), 0);
    const footerHintH = 28;
    const stackTop = headerBottom + Math.max(spacing.blockGap, (panel.bottom - headerBottom - stackH - retireH - footerHintH) / 2);
    let y = stackTop;
    for (const entry of optionBlocks) {
      const perk = entry.perk!;
      const buttonY = y + buttonH / 2;
      addModernButton(this, panel.cx, buttonY, perk.name, () => {
        if (runtime.choosePerk(entry.perkId)) this.scene.start('RunScene');
      }, false, {
        width: buttonW,
        height: buttonH,
        variant: 'secondary',
        touchFriendly: v.portrait || window.innerWidth < 600,
      });
      addUiText(this, panel.cx, buttonY + buttonH / 2 + descGap, perk.desc, 'micro', {
        color: '#94a3b8',
        align: 'center',
        wordWrap: { width: buttonW - 24 },
      }).setOrigin(0.5, 0).setDepth(2);
      y += entry.blockH + gap;
    }
    if (canRetire) {
      addModernButton(this, panel.cx, y + 22, 'BANK THE HAUL', () => {
        if (runtime.retireRun()) this.scene.start('ResultScene');
      }, false, {
        width: Math.min(280, buttonW),
        height: 44,
        touchFriendly: v.portrait || window.innerWidth < 600,
      });
    }
    addUiText(this, panel.cx, panel.bottom - spacing.insetY, canRetire ? 'Pick a perk, or bank the haul to cash out' : 'Tap a perk to continue', 'micro', {
      color: '#64748b',
      align: 'center',
      maxWidth: buttonW,
    }).setOrigin(0.5).setDepth(2);
    sharpenSceneText(this);
  }
}
