import { Scene } from 'phaser';
import * as Phaser from 'phaser';
import { view } from '../layout';
import { addPaddlebornLogo } from '../render/brand';
import { preloadCourtTextures } from '../render/courtBackground';
import { addMenuBackdrop, MENU_BACKDROP_TEXTURES } from '../render/menuBackdrop';
import { addUiText } from '../render/typography';
import { sharpenSceneText } from '../render/theme';
import { registerKenneyFx } from '../fx/kenneyFx';

export class Preloader extends Scene {
  private loadFailed = false;

  constructor() {
    super('Preloader');
  }

  preload() {
    this.load.once('loaderror', () => { this.loadFailed = true; });
    for (const name of MENU_BACKDROP_TEXTURES) {
      this.load.image(name, `assets/backgrounds/${name}.jpg`);
    }
    for (const name of ['iron-sword', 'mithril', 'battle-axe', 'war-hammer', 'arcane-staff', 'gold-sword']) {
      this.load.image(`armory.${name}`, `assets/armory/${name}.png`);
    }
    this.load.atlas('game-atlas', 'assets/game/game-atlas.png', 'assets/game/game-atlas.json');
    this.load.atlas('kenney-fx', 'assets/kenney/kenney-fx.png', 'assets/kenney/kenney-fx.json');
    preloadCourtTextures(this);
  }

  create() {
    const { cx, cy } = view(this);
    if (this.loadFailed || !this.textures.exists('game-atlas')) {
      addUiText(this, cx, cy, 'ARTIFACT LOAD FAILED\nRETRY THE GAME', 'heading', { color: '#ef4444', align: 'center' }).setOrigin(0.5);
      sharpenSceneText(this);
      return;
    }
    for (const key of ['game-atlas', 'kenney-fx']) {
      if (this.textures.exists(key)) this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }
    addMenuBackdrop(this);
    addPaddlebornLogo(this, cx, cy - 18, { scale: 1.35, showTagline: true, depth: 3 });
    registerKenneyFx(this);
    sharpenSceneText(this);
    this.time.delayedCall(250, () => this.scene.start('HomeScene'));
  }
}
