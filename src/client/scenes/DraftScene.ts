import { Scene } from 'phaser';
import { perkById } from '../../shared/perks';
import { applyMenuCamera, menuPanel, view } from '../layout';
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
    const panel = menuPanel(v, 700, Math.min(520, v.height - 28));
    const buttonW = Math.min(520, panel.width - 48);
    const buttonH = 80;
    const contractLine = runtime.engine.snapshot().contractCompleted;

    addModernPanel(this, panel.cx, panel.cy, panel.width, panel.height);
    addUiText(this, panel.cx, panel.top + 44, 'CLAIM YOUR SPOILS', 'display', { color: PIXEL.gold }).setOrigin(0.5).setDepth(2);
    if (contractLine) {
      addUiText(this, panel.cx, panel.top + 84, 'CONTRACT CLEARED', 'label', { fontStyle: 'bold', color: PIXEL.mint }).setOrigin(0.5).setDepth(2);
    }

    const options = runtime.engine.draftOptions();
    const headerBottom = panel.top + (contractLine ? 108 : 88);
    const gap = 14;
    const stackH = options.length * buttonH + Math.max(0, options.length - 1) * gap;
    const stackTop = headerBottom + Math.max(16, (panel.bottom - headerBottom - stackH) / 2);
    let y = stackTop + buttonH / 2;
    for (const perkId of options) {
      const perk = perkById(perkId);
      if (!perk) continue;
      addModernButton(this, panel.cx, y, `${perk.name}\n${perk.desc}`, () => {
        if (runtime.choosePerk(perkId)) this.scene.start('RunScene');
      }, false, { width: buttonW, height: buttonH, variant: 'secondary' });
      y += buttonH + gap;
    }
    sharpenSceneText(this);
  }
}
