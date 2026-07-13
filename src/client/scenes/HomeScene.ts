import { Scene } from 'phaser';
import type Phaser from 'phaser';
import { ARENA_RULES, CONTRACTS, ENEMY_ARCHETYPES } from '../../shared/daily';
import {
  buildDailyExclusiveSnapshot,
  DAILY_EXCLUSIVE_ROTATION,
  DAILY_EXCLUSIVES,
  daysUntilExclusive,
  exclusiveInventoryId,
  exclusiveOwned,
  secondsUntilRotation,
  resolveBallSkin,
  resolveCourtSkin,
  resolveFamiliar,
  resolvePaddleSkin,
  type DailyExclusiveDef,
  type DailyExclusiveId,
} from '../../shared/dailyExclusives';
import {
  BALL_SKINS,
  COURT_SKINS,
  FAMILIARS,
  PADDLE_SKINS,
  UPGRADES,
  upgradePrice,
} from '../../shared/items';
import { firstRunGoalLabel } from '../../shared/runSummary';
import type { DailyActCard, PlayerProfile } from '../../shared/types';
import {
  dailyLeaderboardStatus,
  dailyStreakStatus,
  formatExclusiveFeaturedAgain,
  formatRotationCountdown,
} from '../dailyStatus';
import { apiEquip, apiLeaderboard, apiPurchase, apiStartRun } from '../api';
import { applyMenuCamera, bookLayout, view, type BookLayout } from '../layout';
import { addMenuBackdrop } from '../render/menuBackdrop';
import { addMenuHeaderRule, addPaddlebornLogo, addCoinLabel, addPlayerStatus, centerLogoOnX } from '../render/brand';
import { addUiText, fitUiTextWidth } from '../render/typography';
import {
  addCodexSurface,
  addDarkButton,
  addDarkItemSlot,
  addDarkPanel,
  addMenuColumnSurface,
  addPanelSectionDivider,
  BOOK,
  reducedMotion,
  resetPixelNavigation,
  sharpenSceneText,
  UI,
} from '../render/theme';
import { ClientRunRuntime } from '../runRuntime';
import { gameState, updateProfile } from '../state';
import { gameAudio } from '../audio';
import { playerIsGuest, promptLoginForSave } from '../auth';

type CosmeticShopCategory = 'paddle' | 'ball' | 'court' | 'familiar';
type ShopCategory = CosmeticShopCategory | 'upgrade';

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
  priceAsCoin?: number;
  actionLabel: string;
  actionDisabled: boolean;
  itemType?: CosmeticShopCategory;
  exclusive?: boolean;
  exclusiveFeaturedToday?: boolean;
};

const SHOP_CATEGORIES: Array<[ShopCategory, string]> = [
  ['paddle', 'Weapons'],
  ['ball', 'Orbs'],
  ['court', 'Courts'],
  ['familiar', 'Familiars'],
  ['upgrade', 'Runes'],
];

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
  garnet: 'Seized gemstones on display. The chains are mostly decorative. Mostly.',
  wick: 'Tallow candles burn down your remaining patience. Wax drips count as commentary.',
  moor: 'Fog, reeds, and the feeling something is still reading your file.',
  rust: 'Corroded iron grating over a floor that was probably a floor once.',
  thorn: 'A cloister grown wrong. The thorns keep score in sap.',
  ink: 'Every contract ever signed pools here. Do not dip your paddle.',
  verdict: 'Brass scales over a pit. Management insists the drop is fair.',
  ash: 'A chapel of cold embers. Prayers here are filed, not answered.',
  storm: 'Open rafters and borrowed lightning. Thunder counts as applause.',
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
    gameAudio.setMode('menu', { continue: true });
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

  private profileStatus(profile: PlayerProfile) {
    return { username: profile.username, coins: profile.coins, isGuest: gameState.isGuest };
  }

  private renderGuestHint(centerX: number, y: number, width: number) {
    if (!playerIsGuest()) return;
    addUiText(this, centerX, y, 'Guest in the pit. Sign in or the Ledger forgets you.', 'micro', {
      color: UI.goldSoft,
      align: 'center',
      wordWrap: { width },
    }).setOrigin(0.5).setDepth(3);
  }

  private renderBusyStatus(centerX: number, y: number, width: number) {
    if (!this.busy) return;
    addUiText(this, centerX, y, 'Opening the pit…', 'caption', {
      color: UI.goldSoft,
      align: 'center',
      fontStyle: 'bold',
      wordWrap: { width },
    }).setOrigin(0.5).setDepth(50);
  }

  private render(opts?: { keepTransitioning?: boolean }) {
    this.tweens.killAll();
    if (!opts?.keepTransitioning) this.transitioning = false;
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

  private readonly desktopMenuBottom = 471;
  private readonly desktopBountyPreview = 48;
  private readonly portraitBountyPreview = 52;
  private readonly portraitCardDividerGap = 10;
  private readonly portraitSectionGap = 16;

  private desktopRightColumnReserved(loadoutIconSize: number, panelW: number) {
    return 12 + this.loadoutPanelHeight(loadoutIconSize, panelW, false) + 12 + 34 + 8;
  }

  private desktopTodayPanelPlan(profile: PlayerProfile, act: DailyActCard, panelW: number) {
    const previewSize = this.desktopBountyPreview;
    const rightColumnTop = 108;
    const maxTodayH = this.desktopMenuBottom - 12 - rightColumnTop - this.desktopRightColumnReserved(48, panelW);
    const fullLines = this.todayPanelLineDefs(profile, act, false, false);
    const fullH = this.measureTodayPanelHeight(panelW, fullLines, false, previewSize);
    if (fullH <= maxTodayH) {
      return { lines: fullLines, panelH: fullH, previewSize };
    }
    const tightLines = this.todayPanelLineDefs(profile, act, false, true);
    const tightH = this.measureTodayPanelHeight(panelW, tightLines, false, previewSize);
    return { lines: tightLines, panelH: Math.min(tightH, maxTodayH), previewSize };
  }

  private desktopLoadoutIconSize(cursorY: number) {
    const footerReserved = 12 + 34 + 8;
    const maxLoadoutH = this.desktopMenuBottom - 8 - cursorY - footerReserved;
    for (const size of [56, 48, 40]) {
      if (this.loadoutPanelHeight(size, 300, false) <= maxLoadoutH) return size;
    }
    return 40;
  }

  private renderMenu(profile: PlayerProfile) {
    const headerY = 52;
    const statusY = 62;
    const infoX = 574;
    const infoW = 300;
    const infoRight = infoX + infoW / 2;
    const rightColumnTop = 108;
    const sectionGap = 12;
    addPaddlebornLogo(this, 48, headerY, { showTagline: true });
    addPlayerStatus(this, infoRight, statusY, this.profileStatus(profile), { align: 'right' });
    this.renderGuestHint(infoX, 100, infoW);
    addMenuHeaderRule(this, 48, 88, 704);
    addUiText(this, 64, 118, 'Pick your poison', 'heading', { color: UI.cream }).setOrigin(0, 0.5);
    const goalLabel = firstRunGoalLabel(profile);
    if (goalLabel) {
      addUiText(this, 64, 144, goalLabel, 'micro', { color: UI.goldSoft }).setOrigin(0, 0.5).setDepth(3);
    }
    const destinations = [
      ['Descend', () => this.startRun('standard')],
      ["Today's curse", () => this.startRun('daily')],
      ['Armory', () => this.turnPage(() => { this.mode = 'shop'; this.selectedItemId = null; this.shopPage = 0; })],
      ['Hall of rallies', () => this.scene.start('LeaderboardScene')],
      ['Relic vault', () => this.scene.start('TrophyScene')],
    ] as const;
    const menuStartY = 168;
    const menuButtonGap = 54;
    destinations.forEach(([label, action], index) => {
      addDarkButton(this, 194, menuStartY + index * menuButtonGap, label, action, 264, 42, this.busy, false);
    });
    const divider = this.add.graphics().setDepth(2);
    divider.lineStyle(1, 0x294149, 0.65);
    divider.lineBetween(372, rightColumnTop, 372, this.desktopMenuBottom - 12);
    const act = gameState.boot?.init.daily.acts[0];
    let rightY = rightColumnTop;
    if (act) {
      const todayPlan = this.desktopTodayPanelPlan(profile, act, infoW);
      const todayCenterY = rightY + todayPlan.panelH / 2;
      const actualTodayH = this.stackTodayPanel(
        profile,
        act,
        infoX,
        todayCenterY,
        infoW,
        todayPlan.panelH,
        false,
        todayPlan.previewSize,
        todayPlan.lines,
      );
      rightY += actualTodayH + sectionGap;
    }
    const loadoutIconSize = this.desktopLoadoutIconSize(rightY);
    const loadoutPanelH = this.loadoutPanelHeight(loadoutIconSize, infoW, false);
    const loadoutCenterY = rightY + loadoutPanelH / 2;
    this.renderLoadoutPanel(profile, infoX, loadoutCenterY, infoW, loadoutIconSize, false);
    rightY += loadoutPanelH + sectionGap;
    const soundY = rightY + 17;
    addDarkButton(this, infoX, soundY, gameAudio.isMuted ? 'Sound off' : 'Sound on', () => { gameAudio.toggleMute(); this.render(); }, 142, 34);
    if (this.busy) this.renderBusyStatus(400, this.desktopMenuBottom - 24, 360);
    if (this.errorMessage) {
      addUiText(this, infoX, soundY - 22, this.errorMessage, 'micro', { color: UI.accentSoft, align: 'center', wordWrap: { width: 220 } }).setOrigin(0.5, 1);
    }
  }

  private portraitHeaderHeight(profile: PlayerProfile) {
    const goalLabel = firstRunGoalLabel(profile);
    return 40 + 22 + 12 + 28 + (goalLabel ? 22 : 8);
  }

  private portraitLoadoutIconSize(height: number) {
    return Math.min(80, height * 0.07);
  }

  private portraitUnifiedCardHeight(todaySectionH: number, loadoutPanelH: number, hasToday: boolean) {
    if (!hasToday) return loadoutPanelH;
    return todaySectionH + this.portraitCardDividerGap + loadoutPanelH;
  }

  private portraitMaxTodaySectionHeight(
    height: number,
    hasToday: boolean,
    hasError: boolean,
    profile: PlayerProfile,
    panelW: number,
  ) {
    const menuButtonHeight = 54;
    const menuButtonGap = 12;
    const headerBlock = this.portraitHeaderHeight(profile);
    const menuBlock = 5 * menuButtonHeight + 4 * menuButtonGap;
    const loadoutIconSize = this.portraitLoadoutIconSize(height);
    const loadoutNames = this.loadoutItemNames(profile);
    const loadoutPanelH = this.loadoutPanelHeight(loadoutIconSize, panelW, true, loadoutNames, true);
    const footerBlock = (hasError ? 30 : 0) + 42 + 20;
    const gaps = this.portraitSectionGap * 2;
    const unifiedOverhead = hasToday ? this.portraitCardDividerGap : 0;
    const fixed = headerBlock + menuBlock + loadoutPanelH + unifiedOverhead + footerBlock + gaps;
    return Math.max(100, height - fixed - 32);
  }

  private portraitTodayPanelPlan(profile: PlayerProfile, act: DailyActCard, panelW: number, maxTodayH: number) {
    const previewSize = this.portraitBountyPreview;
    const fullLines = this.todayPanelLineDefs(profile, act, true, false);
    const fullH = this.measureTodayPanelHeight(panelW, fullLines, true, previewSize, 0);
    if (fullH <= maxTodayH) {
      return { lines: fullLines, panelH: fullH, previewSize };
    }
    const tightLines = this.todayPanelLineDefs(profile, act, true, true);
    const tightH = this.measureTodayPanelHeight(panelW, tightLines, true, previewSize, 0);
    return { lines: tightLines, panelH: Math.min(tightH, maxTodayH), previewSize };
  }

  private portraitMenuBlockHeight(
    height: number,
    hasToday: boolean,
    hasError: boolean,
    todaySectionH: number,
    profile: PlayerProfile,
    panelW: number,
  ) {
    const menuButtonHeight = 54;
    const menuButtonGap = 12;
    const headerBlock = this.portraitHeaderHeight(profile);
    const menuBlock = 5 * menuButtonHeight + 4 * menuButtonGap;
    const loadoutIconSize = this.portraitLoadoutIconSize(height);
    const loadoutNames = this.loadoutItemNames(profile);
    const loadoutPanelH = this.loadoutPanelHeight(loadoutIconSize, panelW, true, loadoutNames, true);
    const unifiedCardH = this.portraitUnifiedCardHeight(todaySectionH, loadoutPanelH, hasToday);
    const footerBlock = (hasError ? 30 : 0) + 42 + 20;
    const gaps = this.portraitSectionGap * 2;
    const lowerBlock = menuBlock + gaps + unifiedCardH + footerBlock;
    return {
      total: headerBlock + lowerBlock,
      headerBlock,
      lowerBlock,
      menuButtonHeight,
      menuButtonGap,
      sectionGap: this.portraitSectionGap,
      todaySectionH,
      loadoutIconSize,
      loadoutPanelH,
      unifiedCardH,
    };
  }

  private todayPanelLineDefs(
    profile: PlayerProfile,
    act: DailyActCard,
    compact: boolean,
    tight = false,
  ): Array<{ text: string; role: 'caption' | 'heading' | 'micro'; color: string }> {
    const utcDate = gameState.boot?.init.utcDate ?? '';
    const streak = dailyStreakStatus(profile, utcDate);
    const standing = gameState.boot?.init.dailyLeaderboard;
    const exclusive = gameState.boot?.init.dailyExclusive ?? buildTodayExclusiveFallback(profile, utcDate);
    const countdown = formatRotationCountdown(exclusive.secondsUntilRotation);
    const enemyContract = `${ENEMY_ARCHETYPES[act.enemyArchetype].name} / ${CONTRACTS[act.contract].name}`;
    const arenaRole = compact || tight ? 'caption' : 'heading';
    const lines: Array<{ text: string; role: 'caption' | 'heading' | 'micro'; color: string }> = [
      { text: "Today's curse", role: 'caption', color: UI.goldSoft },
      { text: ARENA_RULES[act.arenaRule].name, role: arenaRole, color: UI.cream },
      { text: enemyContract, role: 'micro', color: UI.muted },
      { text: streak.label, role: 'micro', color: streak.clearedToday ? UI.success : UI.goldSoft },
      { text: dailyLeaderboardStatus(standing?.rank ?? null, standing?.score ?? null), role: 'micro', color: UI.muted },
    ];
    if (compact) {
      lines.push({
        text: exclusive.owned ? 'Bounty secured' : "Today's bounty",
        role: 'micro',
        color: exclusive.owned ? UI.success : UI.goldSoft,
      });
      lines.push({ text: exclusive.name, role: 'micro', color: exclusive.owned ? UI.success : UI.goldSoft });
      if (!exclusive.owned) {
        lines.push({ text: 'Clear today\'s curse to unlock', role: 'micro', color: UI.accentSoft });
      }
      lines.push({ text: `Rotates in ${countdown}`, role: 'micro', color: UI.muted });
    } else if (tight) {
      const bountyLabel = exclusive.owned
        ? `Bounty secured: ${exclusive.name}`
        : `Today's bounty: ${exclusive.name}`;
      lines.push({ text: bountyLabel, role: 'micro', color: exclusive.owned ? UI.success : UI.goldSoft });
      if (!exclusive.owned) {
        lines.push({ text: 'Clear today\'s curse to unlock', role: 'micro', color: UI.accentSoft });
      }
      lines.push({ text: `Rotates in ${countdown}`, role: 'micro', color: UI.muted });
    } else {
      const bountyLabel = exclusive.owned
        ? `Bounty secured: ${exclusive.name}`
        : `Today's bounty: ${exclusive.name}`;
      lines.push({ text: bountyLabel, role: 'micro', color: exclusive.owned ? UI.success : UI.goldSoft });
      if (!exclusive.owned) {
        lines.push({ text: exclusive.summary, role: 'micro', color: UI.muted });
        lines.push({ text: 'Clear today\'s curse to unlock', role: 'caption', color: UI.accentSoft });
      }
      lines.push({ text: `Bounty rotates in ${countdown} (midnight UTC)`, role: 'micro', color: UI.muted });
    }
    if (playerIsGuest() && !tight) {
      lines.push({ text: 'Sign in to keep daily bounties', role: 'micro', color: UI.accentSoft });
    }
    return lines;
  }

  private measureTodayPanelHeight(
    panelW: number,
    lines: Array<{ text: string; role: 'caption' | 'heading' | 'micro'; color: string }>,
    compact: boolean,
    previewSize = 0,
    minHeight = compact ? 168 : 140,
  ) {
    const padX = compact ? 12 : 24;
    const padTop = compact ? 12 : 14;
    const padBottom = compact ? 12 : 12;
    const lineGap = compact ? 4 : 6;
    const previewGap = compact && previewSize > 0 ? 10 : 0;
    const textW = panelW - padX * 2 - (compact ? 0 : previewSize + 12);
    let textH = 0;
    for (const line of lines) {
      const probe = addUiText(this, -10000, -10000, line.text, line.role, {
        color: line.color,
        align: 'center',
        maxWidth: textW,
      });
      textH += probe.height + lineGap;
      probe.destroy();
    }
    if (lines.length > 0) textH -= lineGap;
    let contentH: number;
    if (compact && previewSize > 0) {
      contentH = padTop + padBottom + previewSize + previewGap + textH;
    } else if (!compact && previewSize > 0) {
      const previewBlockH = previewSize + 16;
      contentH = padTop + padBottom + Math.max(previewBlockH, textH);
    } else {
      contentH = padTop + padBottom + textH;
    }
    return Math.max(contentH, minHeight);
  }

  private renderPortraitMenu(profile: PlayerProfile, layout: BookLayout) {
    const { centerX, width, top, height } = layout;
    const buttonWidth = Math.min(340, width - 72);
    const act = gameState.boot?.init.daily.acts[0];
    const hasToday = Boolean(act);
    const hasError = Boolean(this.errorMessage);
    const maxTodayH = this.portraitMaxTodaySectionHeight(height, hasToday, hasError, profile, buttonWidth);
    const todayPlan = act ? this.portraitTodayPanelPlan(profile, act, buttonWidth, maxTodayH) : null;
    const todaySectionH = todayPlan?.panelH ?? 0;
    const metrics = this.portraitMenuBlockHeight(height, hasToday, hasError, todaySectionH, profile, buttonWidth);
    const blockTop = top + Math.max(12, (height - metrics.total) / 2);
    let y = blockTop;

    const logo = addPaddlebornLogo(this, centerX, y, { scale: 0.86, showTagline: false });
    centerLogoOnX(logo, centerX);
    y += 40;
    addPlayerStatus(this, centerX, y, this.profileStatus(profile), { align: 'center' });
    y += 22;
    this.renderGuestHint(centerX, y, buttonWidth);
    y += 12;

    addUiText(this, centerX, y, 'Pick your poison', 'heading', { color: UI.cream }).setOrigin(0.5).setDepth(3);
    y += 28;
    const goalLabel = firstRunGoalLabel(profile);
    if (goalLabel) {
      addUiText(this, centerX, y, goalLabel, 'micro', { color: UI.goldSoft, align: 'center', wordWrap: { width: buttonWidth } }).setOrigin(0.5).setDepth(3);
      y += 22;
    } else {
      y += 8;
    }

    const lowerTop = y;
    const lowerCenterY = lowerTop + metrics.lowerBlock / 2;
    addMenuColumnSurface(this, centerX, lowerCenterY, buttonWidth + 28, metrics.lowerBlock);

    const destinations = [
      ['Descend', () => this.startRun('standard')],
      ["Today's curse", () => this.startRun('daily')],
      ['Armory', () => this.turnPage(() => { this.mode = 'shop'; this.selectedItemId = null; this.shopPage = 0; })],
      ['Hall of rallies', () => this.scene.start('LeaderboardScene')],
      ['Relic vault', () => this.scene.start('TrophyScene')],
    ] as const;
    destinations.forEach(([label, action], index) => {
      const buttonY = lowerTop + metrics.menuButtonHeight / 2 + index * (metrics.menuButtonHeight + metrics.menuButtonGap);
      addDarkButton(this, centerX, buttonY, label, action, buttonWidth, metrics.menuButtonHeight, this.busy);
    });
    y = lowerTop + 5 * metrics.menuButtonHeight + 4 * metrics.menuButtonGap + metrics.sectionGap;

    if (act && todayPlan) {
      const cardTop = y;
      const cardH = this.renderPortraitUnifiedCard(
        profile,
        act,
        todayPlan,
        centerX,
        cardTop,
        buttonWidth,
        metrics.loadoutIconSize,
        todaySectionH,
        metrics.loadoutPanelH,
      );
      y += cardH + metrics.sectionGap;
    } else {
      const loadoutPanelY = y + metrics.loadoutPanelH / 2;
      this.renderLoadoutPanel(profile, centerX, loadoutPanelY, buttonWidth, metrics.loadoutIconSize, true);
      y += metrics.loadoutPanelH + metrics.sectionGap;
    }

    if (this.errorMessage) {
      addUiText(this, centerX, y, this.errorMessage, 'caption', { color: UI.accentSoft, align: 'center', wordWrap: { width: buttonWidth } }).setOrigin(0.5).setDepth(3);
      y += 30;
    }
    if (this.busy) this.renderBusyStatus(centerX, y + 8, buttonWidth);
    addDarkButton(this, centerX, y + 21, gameAudio.isMuted ? 'Sound off' : 'Sound on', () => { gameAudio.toggleMute(); this.render(); }, Math.min(230, buttonWidth * 0.45), 42);
  }

  private renderPortraitUnifiedCard(
    profile: PlayerProfile,
    act: DailyActCard,
    todayPlan: { lines: Array<{ text: string; role: 'caption' | 'heading' | 'micro'; color: string }>; panelH: number; previewSize: number },
    centerX: number,
    cardTop: number,
    panelW: number,
    loadoutIconSize: number,
    todaySectionH: number,
    loadoutPanelH: number,
  ) {
    const cardH = todaySectionH + this.portraitCardDividerGap + loadoutPanelH;
    const cardCenterY = cardTop + cardH / 2;
    addDarkPanel(this, centerX, cardCenterY, panelW, cardH, 1);

    const todayCenterY = cardTop + todaySectionH / 2;
    this.stackTodayPanel(
      profile,
      act,
      centerX,
      todayCenterY,
      panelW,
      todaySectionH,
      true,
      todayPlan.previewSize,
      todayPlan.lines,
      true,
    );

    const dividerY = cardTop + todaySectionH + this.portraitCardDividerGap / 2;
    addPanelSectionDivider(this, centerX, dividerY, panelW, 2);

    const loadoutCenterY = cardTop + todaySectionH + this.portraitCardDividerGap + loadoutPanelH / 2;
    this.renderLoadoutPanel(profile, centerX, loadoutCenterY, panelW, loadoutIconSize, true, true);
    return cardH;
  }

  private loadoutItemNames(profile: PlayerProfile) {
    const paddle = PADDLE_SKINS[profile.equippedPaddle] ?? resolvePaddleSkin(profile.equippedPaddle);
    const ball = BALL_SKINS[profile.equippedBall] ?? resolveBallSkin(profile.equippedBall);
    const familiar = FAMILIARS[profile.equippedFamiliar] ?? resolveFamiliar(profile.equippedFamiliar);
    return [paddle?.name ?? 'Weapon', ball?.name ?? 'Orb', familiar?.name ?? 'Familiar'];
  }

  private loadoutSlotLayout(panelW: number, portrait: boolean) {
    const padX = portrait ? 12 : 16;
    const slotWidth = (panelW - padX * 2) / 3;
    const labelRole = portrait ? 'micro' as const : 'caption' as const;
    const wrapWidth = Math.max(24, slotWidth - 8);
    const lineHeight = portrait ? 16 : 18;
    const minLabelH = lineHeight * 2;
    return { padX, slotWidth, labelRole, wrapWidth, lineHeight, minLabelH };
  }

  private truncateLoadoutLabel(name: string, wrapWidth: number, role: 'caption' | 'micro', maxLines: number) {
    const ellipsis = '…';
    const probe = addUiText(this, -10000, -10000, 'Ag', role, { align: 'center', lineSpacing: 2 });
    const lineH = probe.height;
    probe.destroy();
    const maxH = lineH * maxLines + (maxLines - 1) * 2;
    let text = name;
    const measure = addUiText(this, -10000, -10000, text, role, {
      align: 'center',
      wordWrap: { width: wrapWidth, useAdvancedWrap: true },
      lineSpacing: 2,
    });
    if (measure.height <= maxH) {
      measure.destroy();
      return text;
    }
    while (text.length > 1) {
      text = text.slice(0, -1).trimEnd();
      measure.setText(`${text}${ellipsis}`);
      if (measure.height <= maxH) break;
    }
    measure.destroy();
    return `${text}${ellipsis}`;
  }

  private measureLoadoutLabelBlock(
    names: string[],
    wrapWidth: number,
    role: 'caption' | 'micro',
    minLabelH: number,
  ) {
    let maxH = minLabelH;
    for (const name of names) {
      const display = this.truncateLoadoutLabel(name, wrapWidth, role, 2);
      const probe = addUiText(this, -10000, -10000, display, role, {
        align: 'center',
        wordWrap: { width: wrapWidth, useAdvancedWrap: true },
        lineSpacing: 2,
      });
      maxH = Math.max(maxH, probe.height);
      probe.destroy();
    }
    return maxH;
  }

  private loadoutPanelHeight(iconSize: number, panelW: number, portrait: boolean, names?: string[], embedded = false) {
    const { wrapWidth, labelRole, minLabelH } = this.loadoutSlotLayout(panelW, portrait);
    const labelNames = names ?? ['Dead Comet', 'Plasma Soul', 'Bramblet'];
    const labelBlockH = this.measureLoadoutLabelBlock(labelNames, wrapWidth, labelRole, minLabelH);
    const titleBlock = embedded ? 8 + 18 : 16 + 18;
    const bottomPad = portrait ? (embedded ? 10 : 12) : 14;
    return titleBlock + 12 + iconSize + 10 + labelBlockH + bottomPad;
  }

  private stackTodayPanel(
    profile: PlayerProfile,
    act: DailyActCard,
    centerX: number,
    panelY: number,
    panelW: number,
    minPanelH: number,
    compact = false,
    desktopPreviewSize = 48,
    lineDefs?: Array<{ text: string; role: 'caption' | 'heading' | 'micro'; color: string }>,
    skipPanel = false,
  ): number {
    const padX = compact ? 12 : 24;
    const padTop = compact ? 12 : 14;
    const lineGap = compact ? 4 : 5;
    const previewSize = compact ? this.portraitBountyPreview : desktopPreviewSize;
    const previewGap = compact ? 10 : 12;
    const utcDate = gameState.boot?.init.utcDate ?? '';
    const exclusive = gameState.boot?.init.dailyExclusive ?? buildTodayExclusiveFallback(profile, utcDate);
    const todayW = panelW - padX * 2 - (compact ? 0 : previewSize + previewGap);
    const lines = lineDefs ?? this.todayPanelLineDefs(profile, act, compact);
    const measured = this.measureTodayPanelHeight(panelW, lines, compact, previewSize, compact && skipPanel ? 0 : undefined);
    const panelH = Math.max(minPanelH, measured);
    if (!skipPanel) addDarkPanel(this, centerX, panelY, panelW, panelH, 1);
    const panelLeft = centerX - panelW / 2;
    if (!compact) {
      const previewX = panelLeft + padX + previewSize / 2;
      const previewY = panelY - panelH / 2 + padTop + previewSize / 2;
      this.drawBountyPreview(exclusive.id, previewX, previewY, previewSize, exclusive.owned);
    } else {
      const previewX = centerX;
      const previewY = panelY - panelH / 2 + padTop + previewSize / 2;
      this.drawBountyPreview(exclusive.id, previewX, previewY, previewSize, exclusive.owned);
    }
    const textCenterX = compact ? centerX : panelLeft + padX + previewSize + previewGap + todayW / 2;
    let y = panelY - panelH / 2 + padTop + (compact ? previewSize + previewGap : 0);
    for (const line of lines) {
      const text = addUiText(this, textCenterX, y, line.text, line.role, {
        color: line.color,
        align: 'center',
        maxWidth: todayW,
        lineSpacing: compact ? 2 : 4,
      }).setOrigin(0.5, 0).setDepth(3);
      y += text.height + lineGap;
    }
    return panelH;
  }

  private drawBountyPreview(exclusiveId: DailyExclusiveId, x: number, y: number, size: number, owned: boolean) {
    const def = DAILY_EXCLUSIVES[exclusiveId];
    const frame = this.exclusivePreviewFrame(def);
    const alpha = owned ? 1 : 0.55;
    let image: Phaser.GameObjects.Image | Phaser.GameObjects.Graphics | undefined;
    if (frame.courtId) {
      const court = COURT_SKINS[frame.courtId] ?? resolveCourtSkin(frame.courtId);
      if (court) {
        const graphics = this.add.graphics().setDepth(3).setAlpha(alpha);
        graphics.fillStyle(Number.parseInt(court.bg.replace('#', '0x'), 16), 1);
        graphics.fillRect(x - size / 2, y - size * 0.32, size, size * 0.64);
        graphics.lineStyle(Math.max(1, size / 40), BOOK.parchmentLight, 0.7);
        graphics.strokeRect(x - size / 2, y - size * 0.32, size, size * 0.64);
        image = graphics as unknown as Phaser.GameObjects.Graphics;
      }
    } else if (frame.previewTexture) {
      image = this.add.image(x, y, frame.previewTexture).setDisplaySize(size, size).setDepth(3).setAlpha(alpha);
    } else if (frame.frame) {
      image = this.add.image(x, y, 'game-atlas', frame.frame).setDisplaySize(size, size).setDepth(3).setAlpha(alpha);
    }
    if (!owned && image && !reducedMotion()) {
      this.tweens.add({ targets: image, alpha: { from: 0.45, to: 0.7 }, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.InOut' });
    }
    if (!owned) {
      addUiText(this, x + size / 2 - 4, y - size / 2 + 4, 'LOCKED', 'micro', {
        color: UI.accentSoft,
        fontStyle: 'bold',
      }).setOrigin(1, 0).setDepth(4);
    }
  }

  private exclusivePreviewFrame(def: DailyExclusiveDef): { frame?: string; previewTexture?: string; courtId?: string } {
    if (def.kind === 'paddle' && def.paddle) {
      const paddleKey = def.paddle.assetKey.replace('paddle.', '');
      const previewTexture = ARMORY_TEXTURE[paddleKey];
      return previewTexture
        ? { frame: `${def.paddle.assetKey}.idle`, previewTexture }
        : { frame: `${def.paddle.assetKey}.idle` };
    }
    if (def.kind === 'ball' && def.ball) return { frame: def.ball.assetKey };
    if (def.kind === 'court' && def.court) return { courtId: def.id };
    if (def.kind === 'familiar' && def.familiar) return { frame: `${def.familiar.previewAssetKey}.idle` };
    return {};
  }

  private renderLoadoutPanel(
    profile: PlayerProfile,
    centerX: number,
    panelY: number,
    panelW: number,
    iconSize: number,
    portrait: boolean,
    embedded = false,
  ) {
    const loadoutNames = this.loadoutItemNames(profile);
    const { padX, slotWidth, labelRole, wrapWidth } = this.loadoutSlotLayout(panelW, portrait);
    const panelH = this.loadoutPanelHeight(iconSize, panelW, portrait, loadoutNames, embedded);
    const top = panelY - panelH / 2;
    const panelLeft = centerX - panelW / 2;
    if (!embedded) addDarkPanel(this, centerX, panelY, panelW, panelH, 1);
    const titleTop = top + (embedded ? 8 : 16);
    addUiText(this, centerX, titleTop, 'Your burden', 'caption', { color: UI.goldSoft, align: 'center' }).setOrigin(0.5, 0).setDepth(3);
    const paddle = PADDLE_SKINS[profile.equippedPaddle] ?? resolvePaddleSkin(profile.equippedPaddle);
    const ball = BALL_SKINS[profile.equippedBall] ?? resolveBallSkin(profile.equippedBall);
    const familiar = FAMILIARS[profile.equippedFamiliar] ?? resolveFamiliar(profile.equippedFamiliar);
    const loadout = [
      [paddle ? ARMORY_TEXTURE[paddle.id] ?? `${paddle.assetKey}.idle` : 'ui.category.paddle', loadoutNames[0], Boolean(paddle && ARMORY_TEXTURE[paddle.id])],
      [ball?.assetKey ?? 'ui.category.ball', loadoutNames[1], false],
      [familiar ? `${familiar.previewAssetKey}.idle` : 'ui.category.familiar', loadoutNames[2], false],
    ] as const;
    const iconY = titleTop + 18 + 12 + iconSize / 2;
    const nameY = titleTop + 18 + 12 + iconSize + 10;
    loadout.forEach(([frame, name, standalone], index) => {
      const x = panelLeft + padX + slotWidth / 2 + index * slotWidth;
      const image = standalone ? this.add.image(x, iconY, frame) : this.add.image(x, iconY, 'game-atlas', frame);
      image.setDisplaySize(iconSize, iconSize).setDepth(3);
      const displayName = this.truncateLoadoutLabel(name ?? '—', wrapWidth, labelRole, 2);
      addUiText(this, x, nameY, displayName, labelRole, {
        color: UI.cream,
        align: 'center',
        wordWrap: { width: wrapWidth, useAdvancedWrap: true },
        lineSpacing: 2,
      }).setOrigin(0.5, 0).setDepth(3);
      if (!reducedMotion()) this.tweens.add({ targets: image, y: image.y - 4, yoyo: true, repeat: -1, duration: 650 + index * 120, ease: 'Sine.InOut' });
    });
    return panelH;
  }

  private renderShop(profile: PlayerProfile) {
    addUiText(this, 56, 50, 'Armory', 'title', { color: UI.cream }).setOrigin(0, 0.5);
    addCoinLabel(this, 742, 50, profile.coins, { suffix: 'coins', align: 'right' });
    if (playerIsGuest()) {
      addUiText(this, 398, 50, 'Sign in to keep your hoard', 'micro', { color: UI.goldSoft }).setOrigin(0.5);
    }
    SHOP_CATEGORIES.forEach(([category, label], index) => {
      addDarkButton(this, 56 + index * 118, 88, label, () => this.turnPage(() => {
        this.category = category;
        this.selectedItemId = null;
        this.shopPage = 0;
      }), 108, 34, this.busy, category === this.category);
    });
    const items = this.shopItems(profile);
    const pageCount = Math.max(1, Math.ceil(items.length / 6));
    this.shopPage = Math.min(this.shopPage, pageCount - 1);
    const pageItems = items.slice(this.shopPage * 6, this.shopPage * 6 + 6);
    const selected = pageItems.find((item) => item.id === this.selectedItemId) ?? pageItems[0];
    if (selected && this.selectedItemId !== selected.id) this.selectedItemId = selected.id;
    const detailPanelX = 282;
    const detailPanelW = 452;
    const detailPanelRight = detailPanelX + detailPanelW / 2;
    const detailX = 306;
    const detailTextW = detailPanelRight - detailX - 16;
    const listSlotCenterX = 644;
    const listSlotW = 198;
    const listSlotRight = listSlotCenterX + listSlotW / 2;
    const listNameX = 592;
    if (selected) {
      addDarkPanel(this, detailPanelX, 274, detailPanelW, 304, 1);
      const preview = this.drawItemPreview(selected, 170, 262, 152);
      const textTop = 136;
      const nameText = addUiText(this, detailX, textTop, selected.name, 'title', { color: UI.cream, maxWidth: detailTextW }).setOrigin(0, 0).setDepth(3);
      const descText = addUiText(this, detailX, nameText.y + nameText.height + 8, selected.description, 'body', { color: UI.muted, lineSpacing: 5, maxWidth: detailTextW }).setOrigin(0, 0).setDepth(3);
      const statusY = descText.y + descText.height + 10;
      if (selected.priceAsCoin !== undefined) {
        addCoinLabel(this, detailX, statusY, selected.priceAsCoin, { suffix: 'coins', align: 'left' });
      } else {
        addUiText(this, detailX, statusY, selected.status, 'caption', { color: selected.equipped ? UI.success : UI.goldSoft, maxWidth: detailTextW }).setOrigin(0, 0).setDepth(3);
      }
      addDarkButton(this, 404, 376, this.busy ? 'Inscribing...' : selected.actionLabel, () => this.performItemAction(selected), 184, 40, selected.actionDisabled || this.busy);
      if (preview && !reducedMotion()) this.tweens.add({ targets: preview, y: preview.y - 6, yoyo: true, repeat: -1, duration: 820, ease: 'Sine.InOut' });
    }
    addUiText(this, 544, 126, `${SHOP_CATEGORIES.find(([key]) => key === this.category)?.[1] ?? 'Junk'}`, 'heading', { color: UI.cream }).setOrigin(0, 0.5);
    pageItems.forEach((item, index) => {
      const rowY = 160 + index * 44;
      addDarkItemSlot(this, listSlotCenterX, rowY, listSlotW, 36, () => { this.selectedItemId = item.id; this.render(); }, item.id === selected?.id);
      this.drawItemPreview(item, 566, rowY, 32);
      const badge = this.shopItemBadge(item);
      const nameMaxWidth = listSlotRight - 12 - listNameX - (badge ? 58 : 0);
      if (badge) {
        addUiText(this, listSlotRight - 12, rowY + 9, badge.label, 'micro', { color: badge.color, fontStyle: 'bold' }).setOrigin(1, 0.5).setDepth(4);
      }
      if (item.equipped || badge) {
        fitUiTextWidth(
          addUiText(this, listNameX, rowY - 8, item.name, 'caption', { color: UI.cream }),
          nameMaxWidth,
        ).setOrigin(0, 0.5).setDepth(4);
      } else {
        fitUiTextWidth(
          addUiText(this, listNameX, rowY, item.name, 'caption', { color: UI.cream }),
          nameMaxWidth,
        ).setOrigin(0, 0.5).setDepth(4);
      }
    });
    if (pageCount > 1) {
      addDarkButton(this, 576, 422, 'Prev', () => this.turnPage(() => { this.shopPage = Math.max(0, this.shopPage - 1); this.selectedItemId = null; }), 88, 34, this.shopPage === 0 || this.busy);
      addUiText(this, 644, 422, `${this.shopPage + 1}/${pageCount}`, 'caption', { color: UI.muted }).setOrigin(0.5);
      addDarkButton(this, 712, 422, 'Next', () => this.turnPage(() => { this.shopPage = Math.min(pageCount - 1, this.shopPage + 1); this.selectedItemId = null; }), 88, 34, this.shopPage >= pageCount - 1 || this.busy);
    }
    addDarkButton(this, 136, 432, 'Back', () => this.turnPage(() => { this.mode = 'menu'; }), 100, 34, this.busy);
  }

  private renderPortraitShop(profile: PlayerProfile, layout: BookLayout) {
    const { centerX, left, width, top, height } = layout;
    const y = (frac: number) => top + height * frac;
    addUiText(this, left + 42, y(0.04), 'Armory', 'title', { color: UI.cream }).setOrigin(0, 0.5);
    addCoinLabel(this, left + width - 42, y(0.04), profile.coins, { suffix: 'coins', align: 'right' });
    if (playerIsGuest()) {
      addUiText(this, centerX, y(0.075), 'Sign in to keep your hoard', 'micro', { color: UI.goldSoft }).setOrigin(0.5);
    }
    const tabY = y(0.095);
    const tabGap = (width - 52) / SHOP_CATEGORIES.length;
    const tabStart = centerX - ((SHOP_CATEGORIES.length - 1) * tabGap) / 2;
    SHOP_CATEGORIES.forEach(([category, label], index) => addDarkButton(this, tabStart + index * tabGap, tabY, label, () => this.turnPage(() => {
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
      const statusY = descText.y + descText.height + 8;
      if (selected.priceAsCoin !== undefined) {
        addCoinLabel(this, detailX, statusY, selected.priceAsCoin, { suffix: 'coins', align: 'left' });
      } else {
        addUiText(this, detailX, statusY, selected.status, 'caption', { color: selected.equipped ? UI.success : UI.goldSoft, maxWidth: detailTextW }).setOrigin(0, 0).setDepth(3);
      }
      if (this.errorMessage) addUiText(this, detailX, statusY + 22, this.errorMessage, 'micro', { color: UI.accentSoft, maxWidth: detailTextW }).setOrigin(0, 0).setDepth(3);
      addDarkButton(this, detailX + detailTextW / 2, y(0.435), this.busy ? 'Inscribing...' : selected.actionLabel, () => this.performItemAction(selected), Math.min(260, detailTextW), 46, selected.actionDisabled || this.busy);
      if (preview && !reducedMotion()) {
        this.tweens.add({ targets: preview, y: preview.y - 8, yoyo: true, repeat: -1, duration: 840, ease: 'Sine.InOut' });
      }
    }
    addUiText(this, left + 42, y(0.51), 'Loot pile', 'heading', { color: UI.cream }).setOrigin(0, 0.5);
    const columnWidth = (width - 108) / 2;
    pageItems.forEach((item, index) => {
      const x = left + 54 + columnWidth / 2 + (index % 2) * columnWidth;
      const rowY = y(0.575) + Math.floor(index / 2) * height * 0.085;
      const slotRight = x + (columnWidth - 14) / 2 - 8;
      const nameX = x - columnWidth * 0.12;
      const badge = this.shopItemBadge(item);
      const nameMaxWidth = columnWidth * (badge ? 0.42 : 0.58);
      addDarkItemSlot(this, x, rowY, columnWidth - 14, height * 0.065, () => { this.selectedItemId = item.id; this.render(); }, item.id === selected?.id);
      this.drawItemPreview(item, x - columnWidth * 0.3, rowY, Math.min(72, height * 0.055));
      if (badge) {
        addUiText(this, slotRight, rowY + 9, badge.label, 'micro', { color: badge.color, fontStyle: 'bold' }).setOrigin(1, 0.5).setDepth(4);
      }
      if (item.equipped || badge) {
        fitUiTextWidth(
          addUiText(this, nameX, rowY - 8, item.name, 'caption', { color: UI.cream }),
          nameMaxWidth,
        ).setOrigin(0, 0.5).setDepth(4);
      } else {
        fitUiTextWidth(
          addUiText(this, nameX, rowY, item.name, 'caption', { color: UI.cream }),
          nameMaxWidth,
        ).setOrigin(0, 0.5).setDepth(4);
      }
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
    if (item.courtId && item.frame === 'ui.category.court') {
      const court = COURT_SKINS[item.courtId] ?? resolveCourtSkin(item.courtId);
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
    if (this.category === 'paddle') return [
      ...Object.values(PADDLE_SKINS).map((item) => {
      const owned = profile.ownedPaddles.includes(item.id);
      const equipped = profile.equippedPaddle === item.id;
      return { ...this.displayItem(item.id, item.name, PADDLE_LORE[item.id] ?? 'Requisitioned, balanced, and rented back to you at a markup.', item.price, owned, equipped, `${item.assetKey}.idle`, profile.coins), ...(ARMORY_TEXTURE[item.id] ? { previewTexture: ARMORY_TEXTURE[item.id] } : {}) };
      }),
      ...this.exclusiveItemsForCategory(profile, 'paddle'),
    ];
    if (this.category === 'ball') return [
      ...Object.values(BALL_SKINS).map((item) => {
      const owned = profile.ownedBalls.includes(item.id);
      const equipped = profile.equippedBall === item.id;
      return this.displayItem(item.id, item.name, BALL_LORE[item.id] ?? 'Another small inmate, serving its sentence one rally at a time.', item.price, owned, equipped, item.assetKey, profile.coins);
      }),
      ...this.exclusiveItemsForCategory(profile, 'ball'),
    ];
    if (this.category === 'court') return [
      ...Object.values(COURT_SKINS).map((item) => {
      const owned = profile.ownedCourts.includes(item.id);
      const equipped = profile.equippedCourt === item.id;
      return this.displayItem(item.id, item.name, COURT_LORE[item.id] ?? 'Another room of the pit with a fresh way to remind you the exit is theoretical.', item.price, owned, equipped, item.assetKey, profile.coins);
      }),
      ...this.exclusiveItemsForCategory(profile, 'court'),
    ];
    if (this.category === 'familiar') return [
      ...Object.values(FAMILIARS).filter((item) => item.price >= 0).map((item) => {
      const owned = profile.ownedFamiliars.includes(item.id);
      const equipped = profile.equippedFamiliar === item.id;
      return this.displayItem(item.id, item.name, item.abilitySummary, item.price, owned, equipped, `${item.previewAssetKey}.idle`, profile.coins);
      }),
      ...this.exclusiveItemsForCategory(profile, 'familiar'),
    ];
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
        frame: item.iconAssetKey,
        status: `Level ${level}/${item.maxLevel}`,
        actionLabel: maxed ? 'Fully inscribed' : `Inscribe ${price}`,
        actionDisabled: maxed || profile.coins < price,
      };
    });
  }

  private exclusiveItemsForCategory(profile: PlayerProfile, category: CosmeticShopCategory): ShopDisplayItem[] {
    const utcDate = gameState.boot?.init.utcDate ?? '';
    return DAILY_EXCLUSIVE_ROTATION
      .map((id) => DAILY_EXCLUSIVES[id])
      .filter((def) => def.kind === category)
      .map((def) => this.exclusiveDisplayItem(profile, def, utcDate));
  }

  private exclusiveDisplayItem(profile: PlayerProfile, def: DailyExclusiveDef, utcDate: string): ShopDisplayItem {
    const inventoryId = exclusiveInventoryId(def);
    const owned = exclusiveOwned(profile, def);
    const daysUntil = daysUntilExclusive(def.id, utcDate);
    const featuredToday = daysUntil === 0;
    let equipped = false;
    let frame = 'ui.category.upgrade';
    let courtId: string | undefined;
    let previewTexture: string | undefined;
    if (def.kind === 'paddle' && def.paddle) {
      equipped = profile.equippedPaddle === inventoryId;
      frame = `${def.paddle.assetKey}.idle`;
      const paddleKey = def.paddle.assetKey.replace('paddle.', '');
      previewTexture = ARMORY_TEXTURE[paddleKey];
    }
    if (def.kind === 'ball' && def.ball) {
      equipped = profile.equippedBall === inventoryId;
      frame = def.ball.assetKey;
    }
    if (def.kind === 'court' && def.court) {
      equipped = profile.equippedCourt === inventoryId;
      courtId = inventoryId;
      frame = 'ui.category.court';
    }
    if (def.kind === 'familiar' && def.familiar) {
      equipped = profile.equippedFamiliar === def.familiar.id;
      frame = `${def.familiar.previewAssetKey}.idle`;
    }
    const status = (() => {
      if (equipped) return 'Already wielding';
      if (owned) return 'In your hoard';
      if (featuredToday) {
        const countdown = formatRotationCountdown(secondsUntilRotation(Date.now(), utcDate));
        return `Clear today's curse to claim · rotates in ${countdown} (midnight UTC)`;
      }
      return formatExclusiveFeaturedAgain(daysUntil);
    })();
    return {
      id: inventoryId,
      name: def.name,
      description: def.summary,
      price: -1,
      owned,
      equipped,
      frame,
      ...(previewTexture ? { previewTexture } : {}),
      ...(courtId ? { courtId } : {}),
      status,
      actionLabel: equipped ? 'Wielding' : owned ? 'Owned' : 'Exclusive',
      actionDisabled: !owned || equipped,
      itemType: def.kind,
      exclusive: true,
      exclusiveFeaturedToday: featuredToday,
    };
  }

  private displayItem(id: string, name: string, description: string, price: number, owned: boolean, equipped: boolean, frame: string, coins: number): ShopDisplayItem {
    const forSale = !equipped && !owned;
    return {
      id,
      name,
      description,
      price,
      owned,
      equipped,
      frame,
      status: equipped ? 'Already wielding' : owned ? 'In your hoard' : '',
      ...(forSale ? { priceAsCoin: price } : {}),
      actionLabel: equipped ? 'Wielding' : owned ? 'Owned' : 'Buy',
      actionDisabled: equipped || (!owned && coins < price),
    };
  }

  private shopItemBadge(item: ShopDisplayItem): { label: string; color: string } | null {
    if (item.equipped) return { label: 'Wielding', color: UI.success };
    if (!item.exclusive) return null;
    if (item.owned) return { label: 'Owned', color: UI.success };
    if (item.exclusiveFeaturedToday) return { label: 'Today', color: UI.goldSoft };
    return { label: 'Locked', color: UI.accentSoft };
  }

  private async performItemAction(item: ShopDisplayItem) {
    if (item.actionDisabled || this.busy) return;
    if (playerIsGuest()) {
      promptLoginForSave();
      this.errorMessage = 'Sign in to inscribe purchases into the Ledger';
      this.render();
      return;
    }
    this.busy = true;
    this.errorMessage = null;
    this.render();
    try {
      const category = this.category;
      if (category === 'upgrade') await this.purchase('upgrade', item.id);
      else if (item.owned) await this.equip(item.itemType ?? category, item.id);
      else await this.purchase(category, item.id);
    } catch (error) {
      this.errorMessage = error instanceof Error ? error.message : 'The inscription failed';
    } finally {
      this.busy = false;
      this.render();
    }
  }

  private async purchase(itemType: Exclude<ShopCategory, 'exclusive'>, itemId: string) {
    const response = await apiPurchase({ itemType, itemId });
    updateProfile(response.profile);
  }

  private async equip(itemType: CosmeticShopCategory, itemId: string) {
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
      this.render({ keepTransitioning: true });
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
      this.errorMessage = error instanceof Error ? error.message : 'The pit refused you';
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

function buildTodayExclusiveFallback(profile: PlayerProfile, utcDate: string) {
  return buildDailyExclusiveSnapshot(profile, utcDate || new Date().toISOString().slice(0, 10));
}
