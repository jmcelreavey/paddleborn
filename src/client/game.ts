import { Boot } from './scenes/Boot';
import { DraftScene } from './scenes/DraftScene';
import { HomeScene } from './scenes/HomeScene';
import { LeaderboardScene } from './scenes/LeaderboardScene';
import { Preloader } from './scenes/Preloader';
import { ResultScene } from './scenes/ResultScene';
import { RunScene } from './scenes/RunScene';
import { TrophyScene } from './scenes/TrophyScene';
import * as Phaser from 'phaser';
import { AUTO, Game } from 'phaser';
import { designSize } from './layout';
import { gameAudio } from './audio';

const initial = designSize();

const config: Phaser.Types.Core.GameConfig = {
  type: AUTO,
  parent: 'game-container',
  backgroundColor: '#0c0810',
  antialias: true,
  roundPixels: false,
  render: {
    antialias: true,
    roundPixels: false,
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: initial.width,
    height: initial.height,
    autoRound: true,
    expandParent: false,
  },
  scene: [Boot, Preloader, HomeScene, RunScene, DraftScene, ResultScene, LeaderboardScene, TrophyScene],
};

document.addEventListener('DOMContentLoaded', () => {
  const game = new Game({ ...config, parent: 'game-container' });

  // Re-derive the surface when the webview changes size or orientation so it
  // keeps filling the frame; scenes read the live size and reflow on 'resize'.
  let lastSize = initial;
  const applySize = () => {
    const next = designSize();
    const changed = Math.abs(lastSize.width - next.width) > 2 || Math.abs(lastSize.height - next.height) > 2;
    if (changed) {
      game.scale.setGameSize(next.width, next.height);
      lastSize = next;
      const active = game.scene.getScenes(true)[0];
      const key = active?.scene.key;
      // Avoid restarting async scenes mid-request (duplicate submissions).
      if (active?.scene.isActive() && key !== 'ResultScene' && key !== 'LeaderboardScene') {
        active.scene.restart();
      }
    }
    game.scale.refresh();
  };
  window.addEventListener('resize', applySize);
  window.addEventListener('orientationchange', applySize);
  applySize();

  const unlock = () => { void gameAudio.unlock(); };
  document.addEventListener('pointerdown', unlock);
  document.addEventListener('keydown', unlock);
});
