import { Scene } from 'phaser';
import { ARENA_RULES, CONTRACTS, ENEMY_ARCHETYPES } from '../../shared/daily';
import {
  BALL_SKINS,
  COURT_SKINS,
  FAMILIARS,
  PADDLE_SKINS,
  UPGRADES,
  upgradePrice,
} from '../../shared/items';
import type { PlayerProfile } from '../../shared/types';
import { dailyLeaderboardStatus, dailyStreakStatus } from '../dailyStatus';
import { apiEquip, apiLeaderboard, apiPurchase, apiStartRun } from '../api';
import { applyMenuCamera, bookLayout, view, type BookLayout } from '../layout';
import { addMenuBackdrop } from '../render/menuBackdrop';
import { addUiText, fitUiTextWidth } from '../render/typography';
import {
  addCodexSurface,
  addDarkButton,
  addDarkItemSlot,
  addDarkPanel,
  BOOK,
  reducedMotion,
  resetPixelNavigation,
  sharpenSceneText,
  UI,
} from '../render/theme';
import { ClientRunRuntime } from '../runRuntime';
import { gameState, updateProfile } from '../state';
import { gameAudio } from '../audio';

type ShopCategory = 'paddle' | 'ball' | 'court' | 'familiar' | 'upgrade';

type ShopDisplayItem = {
  id: string;
  name: string;
  description: string;
  price: number;
  owned: boolean;
  equipped: boolean;
  frame: string;
  previewTexture?: string;
  courtId?: string;
  status: string;
  actionLabel: string;
  actionDisabled: boolean;
};

const ARMORY_TEXTURE: Record<string, string> = {
  classic: 'armory.iron-sword',
  neon: 'armory.mithril',
  inferno: 'armory.battle-axe',
  matrix: 'armory.war-hammer',
  royal: 'armory.arcane-staff',
  gold: 'armory.gold-sword',
};

const PADDLE_LORE: Record<string, string> = {
  classic: 'Balanced forged steel. Reliable through every rally.',
  neon: 'A light mithril blade built for fast, precise returns.',
  inferno: 'A brutal double axe with weight behind every strike.',
  matrix: 'A rune-bound hammer that rewards deliberate timing.',
  royal: 'A focused arcane conduit for controlled bursts of power.',
  gold: 'An ancient gilded blade, restored without losing its scars.',
  aegis: "A door that hits back. Its last owner is why it's dented.",
  twin: 'Two knives, one grudge. Splits the work and keeps all the blame.',
  scythe: "A reaper's day-off model. Still counts, still collects, still off the clock.",
  lance: "Grown, not forged, in a vein no one's allowed to visit twice.",
};

const BALL_LORE: Record<string, string> = {
  classic: "House-standard. Cheerful, obedient, and quietly aware of where it's been.",
  comet: 'A dead star doing community service. Burns bright, resents every second.',
  plasma: "Someone's soul, improperly stored. Try not to let the shell crack.",
  ice: 'Frozen mid-scream. Slides fast because it would very much like to leave.',
  void: "A hole with opinions. Came up from beneath the keep and won't say why.",
  rune: 'It watches the rally and takes notes. The notes go into the Ledger.',
  moon: 'A borrowed crescent. The moon has not been told, and wants it back.',
  thorn: 'Alive, defensive, and growing. Whatever it becomes, it starts here.',
  mimic: "Pretends to be treasure. Correctly assumes you'll swing at it anyway.",
};

const COURT_LORE: Record<string, string> = {
  midnight: 'The intake hall. Cold stone, colder staff, a line that never shortens.',
  synthwave: "A green so pleasant it is clearly hiding the paperwork.",
  terminal: "Lit by whatever's glowing that shouldn't be. Rally by feel.",
  sunset: "The out-of-bounds is molten. Management files this under 'engagement.'",
  deep: 'No floor, no ceiling, no exit interview. Just the net and the drop.',
  frost: 'Debtors are kept fresh here. Some are still owed a thaw.',
  fungal: 'The spores keep score too. Try not to breathe the standings.',
  celestial: 'Stolen sky, franchised. The stars are props and they know it.',
  crypt: 'Season tickets. Every previous champion, seated permanently.',
};

export class HomeScene extends Scene {
  private mode: 'menu' | 'shop' = 'menu';
  private category: ShopCategory = 'paddle';
  private selectedItemId: string | null = null;
  private shopPage = 0;
  private busy = false;
  private transitioning = false;
  private errorMessage: string | null = null;

  constructor() {
    super('HomeScene');
  }

  create() {
    gameAudio.setMode('menu');
    const handleResize = () => {
      if (this.sys.isActive() && !this.transitioning && !this.busy) this.render();
    };
    this.scale.on('resize', handleResize);
    this.events.once('shutdown', () => {
      this.scale.off('resize', handleResize);
      this.busy = false;
      this.transitioning = false;
    });
    void this.refreshAndRender();
  }

  private async refreshAndRender() {
    if (gameState.boot) {
      try {
        const board = await apiLeaderboard();
        gameState.boot.init.dailyLeaderboard = {
          rank: board.playerRank,
          score: board.playerScore,
        };
      } catch {
        // Keep the init snapshot if the refresh fails.
      }
    }
    if (this.sys.isActive()) this.render();
  }

  private render() {
    this.tweens.killAll();
    resetPixelNavigation(this);
    for (const child of [...this.children.list]) child.destroy();
    const profile = gameState.profile;
    if (!profile) return;
    const v = view(this);
    const layout = bookLayout(v);
    applyMenuCamera(this);
    addMenuBackdrop(this);
    addCodexSurface(this, layout.centerX, layout.centerY, v.portrait ? layout.width : 744, v.portrait ? layout.height : 438);
    if (this.mode === 'menu') {
      if (v.portrait) this.renderPortraitMenu(profile, layout);
      else this.renderMenu(profile);
    } else if (v.portrait) this.renderPortraitShop(profile, layout);
    else this.renderShop(profile);
    sharpenSceneText(this);
  }

  private renderMenu(profile: PlayerProfile) {
    addUiText(this, 62, 58, 'Paddleborn', 'title', { color: UI.cream }).setOrigin(0, 0.5);
    addUiText(this, 650, 58, profile.username, 'caption', { color: UI.muted }).setOrigin(1, 0.5);
    this.add.image(690, 58, 'game-atlas', 'ui.coin').setDisplaySize(22, 22).setDepth(2);
    addUiText(this, 716, 58, String(profile.coins), 'heading', { color: UI.goldSoft }).setOrigin(0, 0.5);
    addUiText(this, 64, 104, 'Choose your path', 'heading', { color: UI.cream }).setOrigin(0, 0.5);
    const destinations = [
      ['Begin run', () => this.startRun('standard')],
      ['Daily quest', () => this.startRun('daily')],
      ['Armory', () => this.turnPage(() => { this.mode = 'shop'; this.selectedItemId = null; this.shopPage = 0; })],
      ['Hall of rallies', () => this.scene.start('LeaderboardScene')],
      ['Relic vault', () => this.scene.start('TrophyScene')],
    ] as const;
    destinations.forEach(([label, action], index) => {
      addDarkButton(this, 198, 145 + index * 57, label, action, 268, 44, this.busy, false);
    });
    const act = gameState.boot?.init.daily.acts[0];
    const todayX = 434;
    const todayW = 298;
    const todayLabel = addUiText(this, todayX, 96, 'Today', 'caption', { color: UI.goldSoft }).setOrigin(0, 0);
    if (act) {
      const ruleText = addUiText(this, todayX, todayLabel.y + todayLabel.height + 8, ARENA_RULES[act.arenaRule].name, 'heading', { color: UI.cream, maxWidth: todayW }).setOrigin(0, 0);
      const detailText = addUiText(this, todayX, ruleText.y + ruleText.height + 8, `${ENEMY_ARCHETYPES[act.enemyArchetype].name}\n${CONTRACTS[act.contract].name}`, 'body', { color: UI.muted, lineSpacing: 5, maxWidth: todayW }).setOrigin(0, 0);
      const utcDate = gameState.boot?.init.daily.utcDate ?? '';
      const streak = dailyStreakStatus(profile, utcDate);
      const streakText = addUiText(this, todayX, detailText.y + detailText.height + 8, streak.label, 'caption', {
        color: streak.clearedToday ? UI.success : UI.goldSoft,
        maxWidth: todayW,
      }).setOrigin(0, 0);
      const standing = gameState.boot?.init.dailyLeaderboard;
      addUiText(this, todayX, streakText.y + streakText.height + 6, dailyLeaderboardStatus(standing?.rank ?? null, standing?.score ?? null), 'micro', {
        color: UI.muted,
        maxWidth: todayW,
      }).setOrigin(0, 0);
    }
    this.add.rectangle(582, 218, 298, 1, 0x35515a, 0.8).setDepth(2);
    addUiText(this, 434, 252, 'Current loadout', 'heading', { color: UI.cream }).setOrigin(0, 0.5);
    const paddle = PADDLE_SKINS[profile.equippedPaddle];
    const ball = BALL_SKINS[profile.equippedBall];
    const familiar = FAMILIARS[profile.equippedFamiliar];
    const loadout = [
      [paddle ? ARMORY_TEXTURE[paddle.id] ?? `${paddle.assetKey}.idle` : 'ui.category.paddle', paddle?.name ?? 'Weapon', Boolean(paddle && ARMORY_TEXTURE[paddle.id])],
      [ball?.assetKey ?? 'ui.category.ball', ball?.name ?? 'Orb', false],
      [familiar ? `${familiar.previewAssetKey}.idle` : 'ui.category.familiar', familiar?.name ?? 'Familiar', false],
    ] as const;
    loadout.forEach(([frame, name, standalone], index) => {
      const x = 474 + index * 108;
      const image = standalone ? this.add.image(x, 321, frame) : this.add.image(x, 321, 'game-atlas', frame);
      image.setDisplaySize(82, 82).setDepth(3);
      addUiText(this, x, 374, name, 'caption', { color: UI.cream, align: 'center', wordWrap: { width: 98 } }).setOrigin(0.5, 0).setDepth(3);
      if (!reducedMotion()) this.tweens.add({ targets: image, y: image.y - 4, yoyo: true, repeat: -1, duration: 650 + index * 120 });
    });
    addDarkButton(this, 654, 433, gameAudio.isMuted ? 'Sound off' : 'Sound on', () => { gameAudio.toggleMute(); this.render(); }, 142, 34);
    if (this.errorMessage) addUiText(this, 434, 427, this.errorMessage, 'micro', { color: UI.accentSoft, wordWrap: { width: 170 } }).setOrigin(0, 0.5);
  }

  private renderPortraitMenu(profile: PlayerProfile, layout: BookLayout) {
    const { centerX, left, width, top, height } = layout;
    const yAt = (fraction: number) => top + height * fraction;
    const buttonWidth = Math.min(340, width - 72);
    const menuButtonHeight = 58;
    const menuButtonGap = 12;
    const menuTop = yAt(0.12);
    addUiText(this, left + 42, yAt(0.045), 'Paddleborn', 'title', { color: UI.cream }).setOrigin(0, 0.5);
    addUiText(this, left + width - 42, yAt(0.045), `${profile.coins} coins`, 'caption', { color: UI.goldSoft }).setOrigin(1, 0.5);
    addUiText(this, centerX, yAt(0.095), 'Choose your path', 'heading', { color: UI.cream }).setOrigin(0.5).setDepth(3);
    const destinations = [
      ['Begin run', () => this.startRun('standard')],
      ['Daily quest', () => this.startRun('daily')],
      ['Armory', () => this.turnPage(() => { this.mode = 'shop'; this.selectedItemId = null; this.shopPage = 0; })],
      ['Hall of rallies', () => this.scene.start('LeaderboardScene')],
      ['Relic vault', () => this.scene.start('TrophyScene')],
    ] as const;
    destinations.forEach(([label, action], index) => {
      const y = menuTop + menuButtonHeight / 2 + index * (menuButtonHeight + menuButtonGap);
      addDarkButton(this, centerX, y, label, action, buttonWidth, menuButtonHeight, this.busy);
    });
    const act = gameState.boot?.init.daily.acts[0];
    if (act) {
      const panelH = height * 0.12;
      addDarkPanel(this, centerX, yAt(0.58), buttonWidth, panelH, 1);
      const todayX = left + 72;
      const todayW = buttonWidth - 60;
      const todayTop = yAt(0.58) - panelH / 2 + 12;
      const todayLabel = addUiText(this, todayX, todayTop, 'Today', 'caption', { color: UI.goldSoft }).setOrigin(0, 0).setDepth(3);
      const ruleText = addUiText(this, todayX, todayLabel.y + todayLabel.height + 6, ARENA_RULES[act.arenaRule].name, 'heading', { color: UI.cream, maxWidth: todayW }).setOrigin(0, 0).setDepth(3);
      const detailText = addUiText(this, todayX, ruleText.y + ruleText.height + 6, `${ENEMY_ARCHETYPES[act.enemyArchetype].name} / ${CONTRACTS[act.contract].name}`, 'caption', { color: UI.muted, maxWidth: todayW }).setOrigin(0, 0).setDepth(3);
      const utcDate = gameState.boot?.init.daily.utcDate ?? '';
      const streak = dailyStreakStatus(profile, utcDate);
      const streakText = addUiText(this, todayX, detailText.y + detailText.height + 6, streak.label, 'micro', {
        color: streak.clearedToday ? UI.success : UI.goldSoft,
        maxWidth: todayW,
      }).setOrigin(0, 0).setDepth(3);
      const standing = gameState.boot?.init.dailyLeaderboard;
      addUiText(this, todayX, streakText.y + streakText.height + 4, dailyLeaderboardStatus(standing?.rank ?? null, standing?.score ?? null), 'micro', {
        color: UI.muted,
        maxWidth: todayW,
      }).setOrigin(0, 0).setDepth(3);
    }
    const paddle = PADDLE_SKINS[profile.equippedPaddle];
    const ball = BALL_SKINS[profile.equippedBall];
    const familiar = FAMILIARS[profile.equippedFamiliar];
    addUiText(this, left + 42, yAt(0.69), 'Current loadout', 'heading', { color: UI.cream }).setOrigin(0, 0.5);
    const loadout = [
      [paddle ? ARMORY_TEXTURE[paddle.id] ?? `${paddle.assetKey}.idle` : 'ui.category.paddle', paddle?.name ?? 'Weapon', Boolean(paddle && ARMORY_TEXTURE[paddle.id])],
      [ball?.assetKey ?? 'ui.category.ball', ball?.name ?? 'Orb', false],
      [familiar ? `${familiar.previewAssetKey}.idle` : 'ui.category.familiar', familiar?.name ?? 'Familiar', false],
    ] as const;
    const slotWidth = buttonWidth / 3;
    loadout.forEach(([frame, name, standalone], index) => {
      const x = centerX - slotWidth + index * slotWidth;
      const image = standalone ? this.add.image(x, yAt(0.77), frame) : this.add.image(x, yAt(0.77), 'game-atlas', frame);
      image.setDisplaySize(Math.min(126, height * 0.09), Math.min(126, height * 0.09)).setDepth(3);
      addUiText(this, x, yAt(0.83), name, 'caption', { color: UI.cream, align: 'center', wordWrap: { width: slotWidth - 20 } }).setOrigin(0.5).setDepth(3);
      if (!reducedMotion()) this.tweens.add({ targets: image, y: image.y - 5, yoyo: true, repeat: -1, duration: 760 + index * 90, ease: 'Sine.InOut' });
    });
    if (this.errorMessage) addUiText(this, centerX, yAt(0.88), this.errorMessage, 'caption', { color: UI.accentSoft, align: 'center', wordWrap: { width: buttonWidth } }).setOrigin(0.5);
    addDarkButton(this, centerX, yAt(0.93), gameAudio.isMuted ? 'Sound off' : 'Sound on', () => { gameAudio.toggleMute(); this.render(); }, Math.min(230, buttonWidth * 0.45), 42);
  }

  private renderShop(profile: PlayerProfile) {
    addUiText(this, 56, 54, 'Armory', 'title', { color: UI.cream }).setOrigin(0, 0.5);
    addUiText(this, 742, 54, `${profile.coins} coins`, 'caption', { color: UI.goldSoft }).setOrigin(1, 0.5);
    const categories: Array<[ShopCategory, string]> = [['paddle', 'Weapons'], ['ball', 'Orbs'], ['court', 'Courts'], ['familiar', 'Familiars'], ['upgrade', 'Runes']];
    categories.forEach(([category, label], index) => {
      addDarkButton(this, 112 + index * 144, 94, label, () => this.turnPage(() => {
        this.category = category;
        this.selectedItemId = null;
        this.shopPage = 0;
      }), 128, 36, this.busy, category === this.category);
    });
    const items = this.shopItems(profile);
    const pageCount = Math.max(1, Math.ceil(items.length / 6));
    this.shopPage = Math.min(this.shopPage, pageCount - 1);
    const pageItems = items.slice(this.shopPage * 6, this.shopPage * 6 + 6);
    const selected = pageItems.find((item) => item.id === this.selectedItemId) ?? pageItems[0];
    if (selected && this.selectedItemId !== selected.id) this.selectedItemId = selected.id;
    const detailPanelX = 286;
    const detailPanelW = 460;
    const detailPanelRight = detailPanelX + detailPanelW / 2;
    const detailX = 310;
    const detailTextW = detailPanelRight - detailX - 16;
    const listSlotCenterX = 648;
    const listSlotW = 202;
    const listSlotRight = listSlotCenterX + listSlotW / 2;
    const listNameX = 596;
    if (selected) {
      addDarkPanel(this, detailPanelX, 282, detailPanelW, 320, 1);
      const preview = this.drawItemPreview(selected, 174, 270, 160);
      const textTop = 142;
      const nameText = addUiText(this, detailX, textTop, selected.name, 'title', { color: UI.cream, maxWidth: detailTextW }).setOrigin(0, 0).setDepth(3);
      const descText = addUiText(this, detailX, nameText.y + nameText.height + 8, selected.description, 'body', { color: UI.muted, lineSpacing: 5, maxWidth: detailTextW }).setOrigin(0, 0).setDepth(3);
      addUiText(this, detailX, descText.y + descText.height + 10, selected.status, 'caption', { color: selected.equipped ? UI.success : UI.goldSoft, maxWidth: detailTextW }).setOrigin(0, 0).setDepth(3);
      addDarkButton(this, 408, 386, this.busy ? 'Working...' : selected.actionLabel, () => this.performItemAction(selected), 184, 42, selected.actionDisabled || this.busy);
      if (preview && !reducedMotion()) this.tweens.add({ targets: preview, y: preview.y - 6, yoyo: true, repeat: -1, duration: 820, ease: 'Sine.InOut' });
    }
    addUiText(this, 548, 132, `${categories.find(([key]) => key === this.category)?.[1] ?? 'Items'}`, 'heading', { color: UI.cream }).setOrigin(0, 0.5);
    pageItems.forEach((item, index) => {
      const rowY = 168 + index * 45;
      addDarkItemSlot(this, listSlotCenterX, rowY, listSlotW, 38, () => { this.selectedItemId = item.id; this.render(); }, item.id === selected?.id);
      this.drawItemPreview(item, 570, rowY, 34);
      const nameRight = item.equipped ? listSlotRight - 78 : listSlotRight - 12;
      fitUiTextWidth(
        addUiText(this, listNameX, rowY, item.name, 'caption', { color: UI.cream }),
        nameRight - listNameX,
      ).setOrigin(0, 0.5).setDepth(4);
      if (item.equipped) addUiText(this, listSlotRight - 12, rowY, 'Equipped', 'micro', { color: UI.success }).setOrigin(1, 0.5).setDepth(4);
    });
    if (pageCount > 1) {
      addDarkButton(this, 580, 430, 'Prev', () => this.turnPage(() => { this.shopPage = Math.max(0, this.shopPage - 1); this.selectedItemId = null; }), 88, 36, this.shopPage === 0 || this.busy);
      addUiText(this, 648, 430, `${this.shopPage + 1}/${pageCount}`, 'caption', { color: UI.muted }).setOrigin(0.5);
      addDarkButton(this, 716, 430, 'Next', () => this.turnPage(() => { this.shopPage = Math.min(pageCount - 1, this.shopPage + 1); this.selectedItemId = null; }), 88, 36, this.shopPage >= pageCount - 1 || this.busy);
    }
    addDarkButton(this, 136, 436, 'Back', () => this.turnPage(() => { this.mode = 'menu'; }), 100, 36, this.busy);
  }

  private renderPortraitShop(profile: PlayerProfile, layout: BookLayout) {
    const { centerX, left, width, top, height } = layout;
    const y = (frac: number) => top + height * frac;
    addUiText(this, left + 42, y(0.04), 'Armory', 'title', { color: UI.cream }).setOrigin(0, 0.5);
    addUiText(this, left + width - 42, y(0.04), `${profile.coins} coins`, 'caption', { color: UI.goldSoft }).setOrigin(1, 0.5);
    const categories: Array<[ShopCategory, string]> = [['paddle', 'Weapons'], ['ball', 'Orbs'], ['court', 'Courts'], ['familiar', 'Pets'], ['upgrade', 'Runes']];
    const tabY = y(0.095);
    const tabGap = (width - 52) / categories.length;
    const tabStart = centerX - ((categories.length - 1) * tabGap) / 2;
    categories.forEach(([category, label], index) => addDarkButton(this, tabStart + index * tabGap, tabY, label, () => this.turnPage(() => {
      this.category = category;
      this.selectedItemId = null;
      this.shopPage = 0;
    }), tabGap - 10, 40, this.busy, category === this.category));
    const items = this.shopItems(profile);
    const pageCount = Math.max(1, Math.ceil(items.length / 6));
    this.shopPage = Math.min(this.shopPage, pageCount - 1);
    const pageItems = items.slice(this.shopPage * 6, this.shopPage * 6 + 6);
    const selected = pageItems.find((item) => item.id === this.selectedItemId) ?? pageItems[0];
    if (selected && this.selectedItemId !== selected.id) this.selectedItemId = selected.id;
    const detailPanelW = width - 80;
    const detailPanelLeft = centerX - detailPanelW / 2;
    const detailPanelRight = centerX + detailPanelW / 2;
    const previewX = detailPanelLeft + detailPanelW * 0.24;
    const detailX = detailPanelLeft + detailPanelW * 0.54;
    const detailTextW = detailPanelRight - detailX - 16;
    if (selected) {
      addDarkPanel(this, centerX, y(0.31), detailPanelW, height * 0.31, 1);
      const preview = this.drawItemPreview(selected, previewX, y(0.3), Math.min(210, height * 0.16));
      const panelTop = y(0.31) - (height * 0.31) / 2 + 14;
      const nameText = addUiText(this, detailX, panelTop, selected.name, 'title', { color: UI.cream, maxWidth: detailTextW }).setOrigin(0, 0).setDepth(3);
      const descText = addUiText(this, detailX, nameText.y + nameText.height + 6, selected.description, 'body', { color: UI.muted, lineSpacing: 4, maxWidth: detailTextW }).setOrigin(0, 0).setDepth(3);
      const statusText = addUiText(this, detailX, descText.y + descText.height + 8, selected.status, 'caption', { color: selected.equipped ? UI.success : UI.goldSoft, maxWidth: detailTextW }).setOrigin(0, 0).setDepth(3);
      if (this.errorMessage) addUiText(this, detailX, statusText.y + statusText.height + 6, this.errorMessage, 'micro', { color: UI.accentSoft, maxWidth: detailTextW }).setOrigin(0, 0).setDepth(3);
      addDarkButton(this, detailX + detailTextW / 2, y(0.435), this.busy ? 'Working...' : selected.actionLabel, () => this.performItemAction(selected), Math.min(260, detailTextW), 46, selected.actionDisabled || this.busy);
      if (preview && !reducedMotion()) {
        this.tweens.add({ targets: preview, y: preview.y - 8, yoyo: true, repeat: -1, duration: 840, ease: 'Sine.InOut' });
      }
    }
    addUiText(this, left + 42, y(0.51), 'Collection', 'heading', { color: UI.cream }).setOrigin(0, 0.5);
    const columnWidth = (width - 108) / 2;
    pageItems.forEach((item, index) => {
      const x = left + 54 + columnWidth / 2 + (index % 2) * columnWidth;
      const rowY = y(0.575) + Math.floor(index / 2) * height * 0.085;
      addDarkItemSlot(this, x, rowY, columnWidth - 14, height * 0.065, () => { this.selectedItemId = item.id; this.render(); }, item.id === selected?.id);
      this.drawItemPreview(item, x - columnWidth * 0.3, rowY, Math.min(72, height * 0.055));
      fitUiTextWidth(
        addUiText(this, x - columnWidth * 0.12, rowY, item.name, 'caption', { color: UI.cream }),
        columnWidth * 0.58,
      ).setOrigin(0, 0.5).setDepth(4);
    });
    if (pageCount > 1) {
      addDarkButton(this, centerX - 94, y(0.84), 'Prev', () => this.turnPage(() => { this.shopPage = Math.max(0, this.shopPage - 1); this.selectedItemId = null; }), 88, 40, this.shopPage === 0 || this.busy);
      addUiText(this, centerX, y(0.84), `${this.shopPage + 1}/${pageCount}`, 'caption', { color: UI.muted }).setOrigin(0.5);
      addDarkButton(this, centerX + 94, y(0.84), 'Next', () => this.turnPage(() => { this.shopPage = Math.min(pageCount - 1, this.shopPage + 1); this.selectedItemId = null; }), 88, 40, this.shopPage >= pageCount - 1 || this.busy);
    }
    addDarkButton(this, centerX, y(0.93), 'Back', () => this.turnPage(() => { this.mode = 'menu'; }), Math.min(240, width * 0.42), 42, this.busy);
  }

  private drawItemPreview(item: ShopDisplayItem, x: number, y: number, size: number) {
    if (item.previewTexture) return this.add.image(x, y, item.previewTexture).setDisplaySize(size, size).setDepth(3);
    if (item.courtId) {
      const court = COURT_SKINS[item.courtId];
      if (!court) return undefined;
      const graphics = this.add.graphics().setDepth(2);
      graphics.fillStyle(Number.parseInt(court.bg.replace('#', '0x'), 16), 1);
      graphics.fillRect(x - size / 2, y - size * 0.32, size, size * 0.64);
      graphics.lineStyle(Math.max(1, size / 40), BOOK.parchmentLight, 0.7);
      graphics.strokeRect(x - size / 2, y - size * 0.32, size, size * 0.64);
      graphics.lineBetween(x, y - size * 0.32, x, y + size * 0.32);
      return undefined;
    }
    return this.add.image(x, y, 'game-atlas', item.frame).setDisplaySize(size, size).setDepth(2);
  }

  private shopItems(profile: PlayerProfile): ShopDisplayItem[] {
    if (this.category === 'paddle') return Object.values(PADDLE_SKINS).map((item) => {
      const owned = profile.ownedPaddles.includes(item.id);
      const equipped = profile.equippedPaddle === item.id;
      return { ...this.displayItem(item.id, item.name, PADDLE_LORE[item.id] ?? 'Requisitioned, balanced, and rented back to you at a markup.', item.price, owned, equipped, `${item.assetKey}.idle`, profile.coins), ...(ARMORY_TEXTURE[item.id] ? { previewTexture: ARMORY_TEXTURE[item.id] } : {}) };
    });
    if (this.category === 'ball') return Object.values(BALL_SKINS).map((item) => {
      const owned = profile.ownedBalls.includes(item.id);
      const equipped = profile.equippedBall === item.id;
      return this.displayItem(item.id, item.name, BALL_LORE[item.id] ?? 'Another small inmate, serving its sentence one rally at a time.', item.price, owned, equipped, item.assetKey, profile.coins);
    });
    if (this.category === 'court') return Object.values(COURT_SKINS).map((item) => {
      const owned = profile.ownedCourts.includes(item.id);
      const equipped = profile.equippedCourt === item.id;
      return { ...this.displayItem(item.id, item.name, COURT_LORE[item.id] ?? 'Another room of the pit with a fresh way to remind you the exit is theoretical.', item.price, owned, equipped, 'ui.category.court', profile.coins), courtId: item.id };
    });
    if (this.category === 'familiar') return Object.values(FAMILIARS).map((item) => {
      const owned = profile.ownedFamiliars.includes(item.id);
      const equipped = profile.equippedFamiliar === item.id;
      return this.displayItem(item.id, item.name, item.abilitySummary, item.price, owned, equipped, `${item.previewAssetKey}.idle`, profile.coins);
    });
    return UPGRADES.map((item) => {
      const level = profile.upgrades[item.id] ?? 0;
      const maxed = level >= item.maxLevel;
      const price = maxed ? 0 : upgradePrice(item.id, level);
      return {
        id: item.id,
        name: item.name,
        description: item.desc,
        price,
        owned: maxed,
        equipped: false,
        frame: 'ui.category.upgrade',
        status: `Level ${level}/${item.maxLevel}`,
        actionLabel: maxed ? 'Mastered' : `Inscribe ${price}`,
        actionDisabled: maxed || profile.coins < price,
      };
    });
  }

  private displayItem(id: string, name: string, description: string, price: number, owned: boolean, equipped: boolean, frame: string, coins: number): ShopDisplayItem {
    return {
      id,
      name,
      description,
      price,
      owned,
      equipped,
      frame,
      status: equipped ? 'Currently equipped' : owned ? 'Owned' : `${price} coins`,
      actionLabel: equipped ? 'Equipped' : owned ? 'Equip' : `Buy ${price}`,
      actionDisabled: equipped || (!owned && coins < price),
    };
  }

  private async performItemAction(item: ShopDisplayItem) {
    if (item.actionDisabled || this.busy) return;
    this.busy = true;
    this.errorMessage = null;
    this.render();
    try {
      if (this.category === 'upgrade') await this.purchase('upgrade', item.id);
      else if (item.owned) await this.equip(this.category, item.id);
      else await this.purchase(this.category, item.id);
    } catch (error) {
      this.errorMessage = error instanceof Error ? error.message : 'The inscription failed';
    } finally {
      this.busy = false;
      this.render();
    }
  }

  private async purchase(itemType: ShopCategory, itemId: string) {
    const response = await apiPurchase({ itemType, itemId });
    updateProfile(response.profile);
  }

  private async equip(itemType: Exclude<ShopCategory, 'upgrade'>, itemId: string) {
    const response = await apiEquip({ itemType, itemId });
    updateProfile(response.profile);
  }

  private turnPage(change: () => void) {
    if (this.transitioning || this.busy) return;
    if (reducedMotion()) {
      change();
      this.render();
      return;
    }
    this.tweens.killAll();
    resetPixelNavigation(this);
    this.transitioning = true;
    const v = view(this);
    const layout = bookLayout(v);
    const pageX = v.portrait ? layout.left : 54;
    const pageWidth = v.portrait ? layout.width : 692;
    const pageHeight = v.portrait ? layout.height : 396;
    const pageCenterY = layout.centerY;
    const strips = 9;
    const stripWidth = pageWidth / strips;
    this.add.rectangle(layout.centerX, pageCenterY, v.width, v.height, 0x000000, 0.001).setDepth(29).setInteractive();
    let covered = 0;
    for (let index = 0; index < strips; index += 1) {
      const strip = this.add.rectangle(pageX + index * stripWidth + stripWidth / 2, pageCenterY + 2, stripWidth + 2, pageHeight, index % 2 === 0 ? 0x0e1b22 : 0x162a32).setScale(0.02, 1).setDepth(30).setInteractive();
      strip.setStrokeStyle(1, 0x35515a, 0.5);
      this.tweens.add({ targets: strip, scaleX: 1, angle: (index - 4) * 0.35, duration: 145, delay: index * 13, onComplete: () => {
        covered += 1;
        if (covered !== strips) return;
      change();
      this.render();
      resetPixelNavigation(this);
      const blocker = this.add.rectangle(layout.centerX, pageCenterY, v.width, v.height, 0x000000, 0.001).setDepth(29).setInteractive();
          let revealed = 0;
          for (let revealIndex = 0; revealIndex < strips; revealIndex += 1) {
            const reveal = this.add.rectangle(pageX + revealIndex * stripWidth + stripWidth / 2, pageCenterY + 2, stripWidth + 2, pageHeight, revealIndex % 2 === 0 ? 0x0e1b22 : 0x162a32).setDepth(30).setInteractive();
            this.tweens.add({ targets: reveal, scaleX: 0.02, alpha: 0, duration: 145, delay: (strips - revealIndex - 1) * 13, onComplete: () => {
              reveal.destroy();
              revealed += 1;
              if (revealed === strips) {
                this.transitioning = false;
                blocker.destroy();
                this.render();
              }
            } });
          }
        }
      });
    }
  }

  private async startRun(mode: 'standard' | 'daily') {
    if (this.busy) return;
    this.busy = true;
    this.errorMessage = null;
    this.render();
    let response;
    try {
      response = await apiStartRun({ mode });
    } catch (error) {
      this.busy = false;
      this.errorMessage = error instanceof Error ? error.message : 'The quest could not begin';
      this.render();
      return;
    }
    if (!this.sys.isActive()) return;
    this.busy = false;
    updateProfile(response.profile);
    gameState.activeRunId = response.runId;
    gameState.runStartedAt = Date.now();
    gameState.activeRun = new ClientRunRuntime(response.runId, mode, {
      seed: response.seed,
      mode,
      baseHp: 3,
      equippedPaddle: response.profile.equippedPaddle,
      equippedBall: response.profile.equippedBall,
      equippedCourt: response.profile.equippedCourt,
      equippedFamiliar: response.profile.equippedFamiliar,
      upgrades: response.profile.upgrades,
      expedition: response.expedition,
    });
    this.scene.start('RunScene');
  }
}
