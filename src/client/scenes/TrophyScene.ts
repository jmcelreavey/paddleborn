import { Scene } from 'phaser';
import type Phaser from 'phaser';
import { ACHIEVEMENTS, type AchievementDef } from '../../shared/achievements';
import { gameState } from '../state';
import { applyMenuCamera, bookLayout, panelContentSpacing, type BookLayout, view } from '../layout';
import { addUiText, fitUiTextWidth, uiScale } from '../render/typography';
import { addMenuBackdrop, hasMenuBackdropImage } from '../render/menuBackdrop';
import { addAtlasImage } from '../render/atlasFrame';
import { addBookButton, addBookPage, addBookSpread, BOOK, sharpenSceneText, UI } from '../render/theme';
import { gameAudio } from '../audio';

const DESKTOP_LEFT_PAGE_CX = 217;
const DESKTOP_RIGHT_PAGE_CX = 573;
const DESKTOP_COLS_PER_PAGE = 4;
const DESKTOP_COL_GAP = 72;
const DESKTOP_ROW_GAP = 76;
const DESKTOP_ICON_SIZE = 40;
const DESKTOP_GRID_TOP = 128;
const DESKTOP_TITLE_Y = 72;

export class TrophyScene extends Scene {
  private vaultPage = 0;

  constructor() {
    super('TrophyScene');
  }

  create() {
    this.vaultPage = 0;
    const handleResize = () => {
      if (this.sys.isActive()) this.render();
    };
    this.scale.on('resize', handleResize);
    this.events.once('shutdown', () => {
      this.scale.off('resize', handleResize);
    });
    gameAudio.setMode('menu', { continue: true });
    this.render();
  }

  private render() {
    this.tweens.killAll();
    for (const child of [...this.children.list]) child.destroy();

    const profile = gameState.profile;
    const v = view(this);
    const portrait = v.portrait;
    applyMenuCamera(this);
    addMenuBackdrop(this);
    if (portrait) addBookPage(this, bookLayout(v));
    else addBookSpread(this);

    const unlocked = new Set(profile?.achievements ?? []);
    if (portrait) this.renderPortraitVault(bookLayout(v), unlocked);
    else this.renderDesktopVault(unlocked);
    sharpenSceneText(this);
  }

  private renderDesktopVault(unlocked: Set<string>) {
    addUiText(this, DESKTOP_LEFT_PAGE_CX, DESKTOP_TITLE_Y, 'RELIC', 'title', { color: BOOK.ink }).setOrigin(0.5).setDepth(3);
    addUiText(this, DESKTOP_RIGHT_PAGE_CX, DESKTOP_TITLE_Y, 'VAULT', 'title', { color: BOOK.ink }).setOrigin(0.5).setDepth(3);
    if (unlocked.size === 0) {
      addUiText(this, 400, 108, 'Shelves empty. Tap a dim relic to read what the pit demands.', 'micro', {
        color: UI.inkMuted,
        align: 'center',
        wordWrap: { width: 520 },
      }).setOrigin(0.5).setDepth(3);
    }
    const splitAt = Math.ceil(ACHIEVEMENTS.length / 2);
    this.renderAchievementGrid(
      ACHIEVEMENTS.slice(0, splitAt),
      DESKTOP_LEFT_PAGE_CX,
      DESKTOP_GRID_TOP,
      DESKTOP_COLS_PER_PAGE,
      DESKTOP_COL_GAP,
      DESKTOP_ROW_GAP,
      DESKTOP_ICON_SIZE,
      unlocked,
    );
    this.renderAchievementGrid(
      ACHIEVEMENTS.slice(splitAt),
      DESKTOP_RIGHT_PAGE_CX,
      DESKTOP_GRID_TOP,
      DESKTOP_COLS_PER_PAGE,
      DESKTOP_COL_GAP,
      DESKTOP_ROW_GAP,
      DESKTOP_ICON_SIZE,
      unlocked,
    );
    addBookButton(this, 400, 428, 'CLOSE THE BOOK', () => this.scene.start('HomeScene'), 220, 40);
  }

  private portraitVaultMetrics(layout: BookLayout, pageCount: number) {
    const scale = uiScale();
    const cols = layout.width < 520 ? 2 : 3;
    const sidePad = 40;
    const gridSpan = layout.width - sidePad * 2;
    const colGap = cols <= 1 ? gridSpan : gridSpan / (cols - 1);
    const iconSize = Math.round(Math.min(52, Math.max(42, layout.height * 0.038)) * Math.min(scale, 1.12));
    const rowHeight = iconSize + Math.round(44 * scale);
    const titleBlock = 52;
    const closeBtnH = 40;
    const bottomMargin = 36;
    const navBlock = 52;
    const sectionGap = 16;
    const reservedTop = 20;
    const reservedBottom = bottomMargin + closeBtnH + sectionGap;
    const reservedNav = pageCount > 1 ? navBlock + sectionGap : 0;
    const rowsPerPage = Math.max(2, Math.floor((layout.height - reservedTop - titleBlock - reservedBottom - reservedNav) / rowHeight));
    return {
      cols,
      colGap,
      iconSize,
      rowHeight,
      labelWidth: Math.max(72, (cols <= 1 ? gridSpan : colGap) - 12),
      titleBlock,
      closeBtnH,
      bottomMargin,
      navBlock,
      sectionGap,
      reservedTop,
      rowsPerPage,
      itemsPerPage: rowsPerPage * cols,
    };
  }

  private renderPortraitVault(layout: BookLayout, unlocked: Set<string>) {
    let metrics = this.portraitVaultMetrics(layout, 1);
    let pageCount = Math.max(1, Math.ceil(ACHIEVEMENTS.length / metrics.itemsPerPage));
    if (pageCount > 1) metrics = this.portraitVaultMetrics(layout, pageCount);
    pageCount = Math.max(1, Math.ceil(ACHIEVEMENTS.length / metrics.itemsPerPage));
    this.vaultPage = Math.min(this.vaultPage, pageCount - 1);
    const pageItems = ACHIEVEMENTS.slice(this.vaultPage * metrics.itemsPerPage, this.vaultPage * metrics.itemsPerPage + metrics.itemsPerPage);
    const photoPortrait = hasMenuBackdropImage(this);
    const titleColor = photoPortrait ? UI.cream : BOOK.ink;
    const mutedColor = photoPortrait ? UI.muted : UI.inkMuted;

    const pageRows = Math.ceil(pageItems.length / metrics.cols);
    const gridHeight = pageRows * metrics.rowHeight;
    const navHeight = pageCount > 1 ? metrics.sectionGap + metrics.navBlock : 0;
    const contentHeight = metrics.titleBlock + gridHeight + navHeight + metrics.sectionGap + metrics.closeBtnH + metrics.bottomMargin;
    const contentTop = layout.top + Math.max(metrics.reservedTop, (layout.height - contentHeight) / 2);
    const titleY = contentTop + 22;
    const gridTop = contentTop + metrics.titleBlock;
    const navY = gridTop + gridHeight + metrics.sectionGap + metrics.navBlock / 2;
    const closeY = contentTop + contentHeight - metrics.bottomMargin - metrics.closeBtnH / 2;

    const title = addUiText(this, layout.centerX, titleY, 'RELIC VAULT', 'title', { color: titleColor }).setOrigin(0.5).setDepth(3);
    if (photoPortrait) title.setStroke('#05060a', 4).setShadow(0, 2, '#05060a', 4, true, true);
    if (unlocked.size === 0) {
      addUiText(this, layout.centerX, titleY + 28, 'Shelves empty. Tap a dim relic to read what the pit demands.', 'micro', {
        color: mutedColor,
        align: 'center',
        wordWrap: { width: layout.width - 72 },
      }).setOrigin(0.5, 0).setDepth(3);
    }
    this.renderAchievementGrid(
      pageItems,
      layout.centerX,
      gridTop,
      metrics.cols,
      metrics.colGap,
      metrics.rowHeight,
      metrics.iconSize,
      unlocked,
      metrics.labelWidth,
      10,
      photoPortrait,
    );

    if (pageCount > 1) {
      addBookButton(this, layout.centerX - 96, navY, 'Prev', () => {
        this.vaultPage = Math.max(0, this.vaultPage - 1);
        this.render();
      }, 88, 36, this.vaultPage === 0);
      addUiText(this, layout.centerX, navY, `${this.vaultPage + 1}/${pageCount}`, 'caption', { color: mutedColor }).setOrigin(0.5).setDepth(3);
      addBookButton(this, layout.centerX + 96, navY, 'Next', () => {
        this.vaultPage = Math.min(pageCount - 1, this.vaultPage + 1);
        this.render();
      }, 88, 36, this.vaultPage >= pageCount - 1);
    }

    addBookButton(
      this,
      layout.centerX,
      closeY,
      'CLOSE THE BOOK',
      () => this.scene.start('HomeScene'),
      Math.min(240, layout.width - 96),
      metrics.closeBtnH,
    );

    const closeSealX = layout.left + layout.width - 28;
    const closeSealY = layout.top + 24;
    const closeHit = this.add.circle(closeSealX, closeSealY, 32, 0xffffff, 0.001).setInteractive({ useHandCursor: true }).setDepth(4);
    closeHit.on('pointerdown', () => this.scene.start('HomeScene'));
  }

  private renderAchievementGrid(
    achievements: AchievementDef[],
    pageCenterX: number,
    topY: number,
    cols: number,
    colGap: number,
    rowGap: number,
    iconSize: number,
    unlocked: Set<string>,
    labelWidth = colGap - 10,
    categoryGap = 0,
    photoPortrait = false,
  ) {
    const gridLeft = pageCenterX - ((cols - 1) * colGap) / 2;
    let col = 0;
    let x = gridLeft;
    let y = topY;
    let prevCategory: AchievementDef['category'] | null = null;
    for (const achievement of achievements) {
      if (categoryGap > 0 && col === 0 && prevCategory && achievement.category !== prevCategory) y += categoryGap;
      const complete = unlocked.has(achievement.id);
      const icon = addAtlasImage(this, x, y, achievement.iconAssetKey, iconSize, 3, undefined, { knockout: true })
        .setInteractive({ useHandCursor: true });
      this.bindAchievementIcon(icon, iconSize, () => this.showAchievement(achievement, complete));
      if (!complete) icon.setTint(0x64748b).setAlpha(0.58);
      const labelColor = photoPortrait
        ? (complete ? UI.cream : '#c4b5a0')
        : (complete ? UI.ink : '#4a3426');
      const label = addUiText(this, x, y + iconSize / 2 + 6, achievement.name, 'micro', {
        color: labelColor,
        align: 'center',
        wordWrap: { width: labelWidth, useAdvancedWrap: true },
      }).setOrigin(0.5, 0).setDepth(3);
      if (photoPortrait) label.setStroke('#05060a', 3).setShadow(0, 1, '#05060a', 2, true, true);
      // Prefer wrap over shrinking long names into dust.
      if (label.width > labelWidth && label.height <= 18) {
        fitUiTextWidth(label, labelWidth, 0.82);
      }
      prevCategory = achievement.category;
      col += 1;
      if (col >= cols) {
        col = 0;
        x = gridLeft;
        y += rowGap;
      } else {
        x += colGap;
      }
    }
  }

  private bindAchievementIcon(icon: Phaser.GameObjects.Image, iconSize: number, onSelect: () => void) {
    const hoverSize = Math.round(iconSize * 1.08);
    const reset = () => {
      icon.setScale(1);
      icon.setDisplaySize(iconSize, iconSize);
    };
    const hover = () => icon.setDisplaySize(hoverSize, hoverSize);
    icon.setOrigin(0.5);
    reset();
    icon.on('pointerover', hover);
    icon.on('pointerout', reset);
    icon.on('pointerup', reset);
    icon.on('pointerupoutside', reset);
    icon.on('pointerdown', () => {
      reset();
      onSelect();
    });
  }

  private showAchievement(achievement: AchievementDef, complete: boolean) {
    const { cx, cy, width, height, portrait } = view(this);
    const spacing = panelContentSpacing(portrait);
    const overlay = this.add.container(cx, cy).setDepth(20);
    const shade = this.add.rectangle(0, 0, width + 8, height + 8, 0x05060a, 0.72).setInteractive();
    const panelW = Math.min(560, width - spacing.insetX * 2);
    const panelH = 250;
    const card = this.add.graphics();
    card.fillStyle(0x000000, 0.12);
    card.fillRoundedRect(-panelW / 2 + 2, -panelH / 2 + 3, panelW, panelH, 12);
    card.fillStyle(BOOK.parchment, 1);
    card.fillRoundedRect(-panelW / 2, -panelH / 2, panelW, panelH, 12);
    card.lineStyle(2, complete ? BOOK.brass : 0x64748b, 1);
    card.strokeRoundedRect(-panelW / 2, -panelH / 2, panelW, panelH, 12);
    const icon = addAtlasImage(
      this,
      -panelW / 2 + spacing.insetX + 40,
      -panelH / 2 + spacing.insetY + 40,
      achievement.iconAssetKey,
      80,
      3,
      undefined,
      { knockout: true },
    );
    if (!complete) icon.setTint(0x64748b);
    const textLeft = -panelW / 2 + spacing.insetX + 96;
    const status = addUiText(this, textLeft, -panelH / 2 + spacing.insetY + 8, complete ? 'UNLOCKED' : 'LOCKED', 'caption', { fontStyle: 'bold', color: complete ? UI.success : UI.accent });
    const name = addUiText(this, textLeft, -panelH / 2 + spacing.insetY + 37, achievement.name.toUpperCase(), 'title', { color: BOOK.ink, fontSize: '22px', maxWidth: panelW - spacing.insetX * 2 - 112 });
    const category = addUiText(this, textLeft, -panelH / 2 + spacing.insetY + 69, achievement.category.toUpperCase(), 'micro', { color: UI.accent, maxWidth: panelW - spacing.insetX * 2 - 112 });
    const description = addUiText(this, 0, spacing.lineGap, achievement.desc, 'body', { color: BOOK.ink, align: 'center', maxWidth: panelW - spacing.insetX * 2 }).setOrigin(0.5);
    const close = this.add.rectangle(0, panelH / 2 - spacing.insetY - 20, 170, 38, BOOK.parchmentLight).setStrokeStyle(2, BOOK.brass).setInteractive({ useHandCursor: true });
    const closeText = addUiText(this, 0, panelH / 2 - spacing.insetY - 20, 'CLOSE', 'caption', { fontStyle: 'bold', color: BOOK.ink }).setOrigin(0.5);
    overlay.add([shade, card, icon, status, name, category, description, close, closeText]);
    close.on('pointerdown', () => overlay.destroy(true));
    shade.on('pointerdown', () => overlay.destroy(true));
    sharpenSceneText(this);
  }
}
