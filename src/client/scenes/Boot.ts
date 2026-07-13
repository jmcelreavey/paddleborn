import { Scene } from 'phaser';
import { apiInit } from '../api';
import { clearGuestSession } from '../guestSession';
import { setBootData } from '../state';
import { view } from '../layout';
import { addUiText, ensureUiFontsReady } from '../render/typography';
import { sharpenSceneText } from '../render/theme';

export class Boot extends Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    this.load.setPath('assets');
    this.load.image('logo', 'logo.png');
    this.load.image('bg', 'bg.png');
  }

  async create() {
    await ensureUiFontsReady();
    try {
      const init = await apiInit();
      setBootData(init);
      if (init.guestMerged) clearGuestSession();
      this.scene.start('Preloader');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to initialize';
      const { cx, cy } = view(this);
      addUiText(this, cx, cy, `Unable to start\n${message}`, 'heading', { color: '#ffffff', align: 'center' }).setOrigin(0.5);
      sharpenSceneText(this);
    }
  }
}
