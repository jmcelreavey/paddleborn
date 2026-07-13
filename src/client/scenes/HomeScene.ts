import { Scene } from 'phaser';
import { ARENA_RULES, CONTRACTS, ENEMY_ARCHETYPES } from '../../shared/daily';
import {
  buildDailyExclusiveSnapshot,
  DAILY_EXCLUSIVE_ROTATION,
  DAILY_EXCLUSIVES,
  daysUntilExclusive,
  exclusiveInventoryId,
  exclusiveOwned,
  secondsUntilRotation,
  resolveCourtSkin,
  resolveBallSkin,
  resolvePaddleSkin,
  type DailyExclusiveDef,
  type DailyExclusiveId,
} from '../../shared/dailyExclusives';
import { ballLore, courtLore, paddleLore } from '../../shared/catalogLore';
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
import { applyMenuCamera, bookLayout, panelContentSpacing, view, type BookLayout, type PanelContentSpacing } from '../layout';
import { addMenuBackdrop } from '../render/menuBackdrop';
import { addAtlasImage } from '../render/atlasFrame';
import { addCourtPreview } from '../render/courtBackground';
import { addMenuHeaderRule, addPaddlebornLogo, addCoinLabel, addPlayerStatus, centerLogoOnX } from '../render/brand';
import { addUiText, fitUiTextWidth } from '../render/typography';
import {
  addCodexSurface,
  addDarkButton,
  addDarkItemSlot,
  addDarkPanel,
  addMenuColumnSurface,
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

export class HomeScene extends Scene {
  private mode: 'menu' | 'shop' = 'menu';
  private category: ShopCategory = 'paddle';
  private selectedItemId: string | null = null;
  private shopPage = 0;
  private ownedOnly = false;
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
    addMenuBackdrop(this, { courtId: profile.equippedCourt });
    addCodexSurface(this, layout.centerX, layout.centerY, v.portrait ? layout.width : 744, v.portrait ? layout.height : 438);
    if (this.mode === 'menu') {
      if (v.portrait) this.renderPortraitMenu(profile, layout);
      else this.renderMenu(profile);
    } else if (v.portrait) this.renderPortraitShop(profile, layout);
    else this.renderShop(profile);
    sharpenSceneText(this);
  }

  private readonly desktopMenuBottom = 471;
  private readonly desktopBountyPreview = 72;
  private readonly portraitBountyPreview = 72;
  private readonly portraitSectionGap = 16;

  private unifiedCardChrome(portrait: boolean) {
    const spacing = panelContentSpacing(portrait);
    return {
      dividerGap: spacing.blockGap,
      sectionInset: spacing.blockGap,
    };
  }

  private desktopRightColumnFooterReserved() {
    return 12 + 34 + 8;
  }

  private desktopTodayPanelPlan(profile: PlayerProfile, act: DailyActCard, panelW: number) {
    const previewSize = this.desktopBountyPreview;
    const rightColumnTop = 108;
    const maxTodayH = this.desktopMenuBottom - 12 - rightColumnTop - this.desktopRightColumnFooterReserved();
    const bountyCaption = this.todayBountyCaption(profile);
    const fullLines = this.todayPanelLineDefs(profile, act, false, false);
    const fullH = this.measureTodayPanelHeight(panelW, fullLines, false, previewSize, undefined, true, bountyCaption);
    if (fullH <= maxTodayH) {
      return { lines: fullLines, panelH: fullH, previewSize, bountyCaption };
    }
    const tightLines = this.todayPanelLineDefs(profile, act, false, true);
    const tightH = this.measureTodayPanelHeight(panelW, tightLines, false, previewSize, undefined, true, bountyCaption);
    return { lines: tightLines, panelH: Math.min(tightH, maxTodayH), previewSize, bountyCaption };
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
      const cardH = this.renderTodayHomeCard(profile, act, todayPlan, infoX, rightY, infoW, todayPlan.panelH, false);
      rightY += cardH + sectionGap;
    }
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

  private portraitMaxTodaySectionHeight(
    height: number,
    hasToday: boolean,
    hasError: boolean,
    profile: PlayerProfile,
  ) {
    const primaryH = 56;
    const primaryGap = 12;
    const chipH = 36;
    const headerBlock = this.portraitHeaderHeight(profile);
    const menuBlock = 2 * primaryH + primaryGap + 10 + chipH;
    const footerBlock = (hasError ? 30 : 0) + 42 + 20;
    const gaps = this.portraitSectionGap * 2 + (hasToday ? this.portraitSectionGap : 0);
    const fixed = headerBlock + menuBlock + footerBlock + gaps;
    return Math.max(100, height - fixed - 32);
  }

  private portraitTodayPanelPlan(profile: PlayerProfile, act: DailyActCard, panelW: number, maxTodayH: number) {
    const previewSize = this.portraitBountyPreview;
    const bountyCaption = this.todayBountyCaption(profile);
    const fullLines = this.todayPanelLineDefs(profile, act, true, false);
    const fullH = this.measureTodayPanelHeight(panelW, fullLines, true, previewSize, 0, true, bountyCaption);
    if (fullH <= maxTodayH) {
      return { lines: fullLines, panelH: fullH, previewSize, bountyCaption };
    }
    const tightLines = this.todayPanelLineDefs(profile, act, true, true);
    const tightH = this.measureTodayPanelHeight(panelW, tightLines, true, previewSize, 0, true, bountyCaption);
    return { lines: tightLines, panelH: Math.min(tightH, maxTodayH), previewSize, bountyCaption };
  }

  private portraitMenuBlockHeight(
    hasToday: boolean,
    hasError: boolean,
    todaySectionH: number,
    profile: PlayerProfile,
  ) {
    const primaryH = 56;
    const primaryGap = 12;
    const chipH = 36;
    const headerBlock = this.portraitHeaderHeight(profile);
    const menuBlock = 2 * primaryH + primaryGap + 10 + chipH;
    const todayCardH = hasToday ? todaySectionH : 0;
    const footerBlock = (hasError ? 30 : 0) + 42 + 20;
    const gaps = this.portraitSectionGap * 2;
    const lowerBlock = menuBlock + gaps + todayCardH + footerBlock;
    return {
      total: headerBlock + lowerBlock,
      headerBlock,
      lowerBlock,
      menuButtonHeight: primaryH,
      menuButtonGap: primaryGap,
      sectionGap: this.portraitSectionGap,
      todaySectionH,
      todayCardH,
      chipH,
    };
  }

  private todayBountyCaption(
    profile: PlayerProfile,
  ): { text: string; role: 'caption' | 'micro'; color: string } {
    const utcDate = gameState.boot?.init.utcDate ?? '';
    const exclusive = gameState.boot?.init.dailyExclusive ?? buildTodayExclusiveFallback(profile, utcDate);
    return {
      text: exclusive.owned
        ? `Bounty secured: ${exclusive.name}`
        : `Today's bounty: ${exclusive.name}`,
      role: 'caption',
      color: exclusive.owned ? UI.success : UI.goldSoft,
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
    // Curse block first; bounty caption sits under the preview (see stackTodayPanel).
    const lines: Array<{ text: string; role: 'caption' | 'heading' | 'micro'; color: string }> = [
      { text: "Today's curse", role: 'caption', color: UI.goldSoft },
      { text: ARENA_RULES[act.arenaRule].name, role: arenaRole, color: UI.cream },
      { text: enemyContract, role: 'micro', color: UI.muted },
      { text: streak.label, role: 'micro', color: streak.clearedToday ? UI.success : UI.goldSoft },
      { text: dailyLeaderboardStatus(standing?.rank ?? null, standing?.score ?? null), role: 'micro', color: UI.muted },
    ];
    if (compact || tight) {
      if (!exclusive.owned) {
        lines.push({ text: 'Clear today\'s curse to unlock', role: 'micro', color: UI.accentSoft });
      }
      lines.push({ text: `Rotates in ${countdown}`, role: 'micro', color: UI.muted });
    } else {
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
    embedded = false,
    bountyCaption?: { text: string; role: 'caption' | 'micro'; color: string },
  ) {
    const spacing = panelContentSpacing(compact);
    const chrome = embedded ? this.unifiedCardChrome(compact) : null;
    const padX = spacing.insetX;
    const padTop = spacing.insetY + (chrome?.sectionInset ?? 0);
    const padBottom = spacing.insetY + (chrome?.sectionInset ?? 0);
    const previewGap = previewSize > 0 ? spacing.blockGap : 0;
    const textW = panelW - padX * 2;
    let textH = 0;
    const caption = previewSize > 0
      ? (bountyCaption ?? { text: "Today's bounty", role: 'caption' as const, color: UI.goldSoft })
      : null;
    if (caption) {
      const probe = addUiText(this, -10000, -10000, caption.text, caption.role, {
        color: caption.color,
        align: 'center',
        maxWidth: textW,
      });
      textH += probe.height + spacing.lineGap;
      probe.destroy();
    }
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (!line) continue;
      const probe = addUiText(this, -10000, -10000, line.text, line.role, {
        color: line.color,
        align: 'center',
        maxWidth: textW,
      });
      textH += probe.height;
      probe.destroy();
      if (i < lines.length - 1) textH += this.todayLineGap(line.role, spacing);
    }
    let contentH: number;
    if (previewSize > 0) {
      contentH = padTop + padBottom + previewSize + previewGap + textH;
    } else {
      contentH = padTop + padBottom + textH;
    }
    return Math.max(contentH, embedded ? 0 : (minHeight ?? (compact ? 168 : 140)));
  }

  private renderPortraitMenu(profile: PlayerProfile, layout: BookLayout) {
    const { centerX, width, top, height } = layout;
    const buttonWidth = Math.min(340, width - 72);
    const act = gameState.boot?.init.daily.acts[0];
    const hasToday = Boolean(act);
    const hasError = Boolean(this.errorMessage);
    const maxTodayH = this.portraitMaxTodaySectionHeight(height, hasToday, hasError, profile);
    const todayPlan = act ? this.portraitTodayPanelPlan(profile, act, buttonWidth, maxTodayH) : null;
    const todaySectionH = todayPlan?.panelH ?? 0;
    const metrics = this.portraitMenuBlockHeight(hasToday, hasError, todaySectionH, profile);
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

    const primaryH = metrics.menuButtonHeight;
    const primaryGap = metrics.menuButtonGap;
    addDarkButton(this, centerX, lowerTop + primaryH / 2, 'Descend', () => this.startRun('standard'), buttonWidth, primaryH, this.busy);
    addDarkButton(this, centerX, lowerTop + primaryH + primaryGap + primaryH / 2, "Today's curse", () => this.startRun('daily'), buttonWidth, primaryH, this.busy);

    const chipY = lowerTop + 2 * primaryH + primaryGap + 10 + metrics.chipH / 2;
    const chipGap = 8;
    const chipW = Math.floor((buttonWidth - chipGap * 2) / 3);
    const chipStart = centerX - buttonWidth / 2 + chipW / 2;
    const chips = [
      ['Armory', () => this.turnPage(() => { this.mode = 'shop'; this.selectedItemId = null; this.shopPage = 0; this.ownedOnly = false; })],
      ['Hall', () => this.scene.start('LeaderboardScene')],
      ['Vault', () => this.scene.start('TrophyScene')],
    ] as const;
    chips.forEach(([label, action], index) => {
      addDarkButton(this, chipStart + index * (chipW + chipGap), chipY, label, action, chipW, metrics.chipH, this.busy);
    });
    y = chipY + metrics.chipH / 2 + metrics.sectionGap;

    if (act && todayPlan) {
      const cardTop = y;
      const cardH = this.renderTodayHomeCard(profile, act, todayPlan, centerX, cardTop, buttonWidth, todaySectionH, true);
      y += cardH + metrics.sectionGap;
    }

    if (this.errorMessage) {
      addUiText(this, centerX, y, this.errorMessage, 'caption', { color: UI.accentSoft, align: 'center', wordWrap: { width: buttonWidth } }).setOrigin(0.5).setDepth(3);
      y += 30;
    }
    if (this.busy) this.renderBusyStatus(centerX, y + 8, buttonWidth);
    addDarkButton(this, centerX, y + 21, gameAudio.isMuted ? 'Sound off' : 'Sound on', () => { gameAudio.toggleMute(); this.render(); }, Math.min(230, buttonWidth * 0.45), 42);
  }

  private renderTodayHomeCard(
    profile: PlayerProfile,
    act: DailyActCard,
    todayPlan: {
      lines: Array<{ text: string; role: 'caption' | 'heading' | 'micro'; color: string }>;
      panelH: number;
      previewSize: number;
      bountyCaption: { text: string; role: 'caption' | 'micro'; color: string };
    },
    centerX: number,
    cardTop: number,
    panelW: number,
    todaySectionH: number,
    portrait: boolean,
  ) {
    const compact = portrait;
    const measuredTodayH = this.measureTodayPanelHeight(
      panelW,
      todayPlan.lines,
      compact,
      todayPlan.previewSize,
      compact ? 0 : undefined,
      true,
      todayPlan.bountyCaption,
    );
    const actualTodayH = Math.max(todaySectionH, measuredTodayH);
    const cardH = actualTodayH;
    addDarkPanel(this, centerX, cardTop + cardH / 2, panelW, cardH, 1);

    const todayCenterY = cardTop + actualTodayH / 2;
    this.stackTodayPanel(
      profile,
      act,
      centerX,
      todayCenterY,
      panelW,
      actualTodayH,
      compact,
      todayPlan.previewSize,
      todayPlan.lines,
      true,
      todayPlan.bountyCaption,
    );
    return cardH;
  }

  private todayLineGap(
    role: 'caption' | 'heading' | 'micro',
    spacing: PanelContentSpacing,
  ) {
    return role === 'caption' || role === 'heading' ? spacing.blockGap : spacing.lineGap;
  }

  private stackTodayPanel(
    profile: PlayerProfile,
    act: DailyActCard,
    centerX: number,
    panelY: number,
    panelW: number,
    minPanelH: number,
    compact = false,
    desktopPreviewSize = 72,
    lineDefs?: Array<{ text: string; role: 'caption' | 'heading' | 'micro'; color: string }>,
    skipPanel = false,
    bountyCaption?: { text: string; role: 'caption' | 'micro'; color: string },
  ): number {
    const spacing = panelContentSpacing(compact);
    const chrome = skipPanel ? this.unifiedCardChrome(compact) : null;
    const padX = spacing.insetX;
    const padTop = spacing.insetY + (chrome?.sectionInset ?? 0);
    const previewSize = compact ? this.portraitBountyPreview : desktopPreviewSize;
    const previewGap = previewSize > 0 ? spacing.blockGap : 0;
    const utcDate = gameState.boot?.init.utcDate ?? '';
    const exclusive = gameState.boot?.init.dailyExclusive ?? buildTodayExclusiveFallback(profile, utcDate);
    const todayW = panelW - padX * 2;
    const lines = lineDefs ?? this.todayPanelLineDefs(profile, act, compact);
    const caption = bountyCaption ?? this.todayBountyCaption(profile);
    const measured = this.measureTodayPanelHeight(
      panelW,
      lines,
      compact,
      previewSize,
      skipPanel ? 0 : undefined,
      skipPanel,
      caption,
    );
    const panelH = Math.max(minPanelH, measured);
    if (!skipPanel) addDarkPanel(this, centerX, panelY, panelW, panelH, 1);
    const panelTop = panelY - panelH / 2;
    let y = panelTop + padTop;
    if (previewSize > 0) {
      const previewX = centerX;
      const previewY = y + previewSize / 2;
      this.drawBountyPreview(exclusive.id, previewX, previewY, previewSize, exclusive.owned);
      y += previewSize + previewGap;
      const captionText = addUiText(this, centerX, y, caption.text, caption.role, {
        color: caption.color,
        align: 'center',
        maxWidth: todayW,
        lineSpacing: compact ? 2 : 4,
      }).setOrigin(0.5, 0).setDepth(3);
      y += captionText.height + spacing.lineGap;
    }
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      if (!line) continue;
      const text = addUiText(this, centerX, y, line.text, line.role, {
        color: line.color,
        align: 'center',
        maxWidth: todayW,
        lineSpacing: compact ? 2 : 4,
      }).setOrigin(0.5, 0).setDepth(3);
      y += text.height;
      if (i < lines.length - 1) y += this.todayLineGap(line.role, spacing);
    }
    return panelH;
  }

  /** Soft luminous mat so dark LoRA subjects read on the dark today panel. */
  private drawBountyPreviewMat(x: number, y: number, size: number) {
    const g = this.add.graphics().setDepth(2);
    const radius = size * 0.52;
    g.fillStyle(0xf8f0dc, 0.22);
    g.fillCircle(x, y, radius);
    g.fillStyle(0xf5d878, 0.14);
    g.fillCircle(x, y, radius * 0.78);
    g.fillStyle(0x1a2830, 0.35);
    g.fillCircle(x, y, radius * 0.62);
    g.lineStyle(2, 0xf5d878, 0.55);
    g.strokeCircle(x, y, radius);
  }

  /** Corner padlock — never covers the reward art. */
  private drawLockBadge(x: number, y: number, iconSize: number) {
    const lockScale = Math.max(9, Math.round(iconSize * 0.22));
    const bodyW = lockScale * 0.72;
    const bodyH = lockScale * 0.52;
    const shackleW = bodyW * 0.9;
    const shackleH = lockScale * 0.42;
    const accent = 0xd06070;
    const badgeX = x + iconSize * 0.36;
    const badgeY = y + iconSize * 0.36;
    const g = this.add.graphics().setDepth(5);
    g.fillStyle(0x0d1820, 0.88);
    g.fillCircle(badgeX, badgeY, lockScale * 0.58);
    g.lineStyle(1.25, 0x4a3038, 0.95);
    g.strokeCircle(badgeX, badgeY, lockScale * 0.58);
    const bodyTop = badgeY + lockScale * 0.04;
    g.fillStyle(accent, 0.95);
    g.fillRoundedRect(badgeX - bodyW / 2, bodyTop, bodyW, bodyH, 2);
    g.lineStyle(1.75, accent, 1);
    g.strokeRoundedRect(
      badgeX - shackleW / 2,
      bodyTop - shackleH + 3,
      shackleW,
      shackleH,
      shackleW / 2,
    );
    const keyholeY = bodyTop + bodyH * 0.42;
    g.fillStyle(0x0d1820, 1);
    g.fillCircle(badgeX, keyholeY, Math.max(1.5, lockScale * 0.07));
    g.fillRect(badgeX - 1, keyholeY, 2, bodyH * 0.26);
  }

  private drawBountyPreview(
    exclusiveId: DailyExclusiveId,
    x: number,
    y: number,
    size: number,
    owned: boolean,
  ) {
    this.drawBountyPreviewMat(x, y, size);
    const def = DAILY_EXCLUSIVES[exclusiveId];
    const frame = this.exclusivePreviewFrame(def);
    // Keep locked art readable — lock badge carries the locked state.
    if (frame.courtId) {
      const court = COURT_SKINS[frame.courtId] ?? resolveCourtSkin(frame.courtId);
      if (court) {
        addCourtPreview(this, court, x, y, size, 3, 1);
      }
    } else if (frame.frame) {
      addAtlasImage(this, x, y, frame.frame, size, 3, undefined, { knockout: true });
    }
    if (!owned) {
      this.drawLockBadge(x, y, size);
    }
  }

  private exclusivePreviewFrame(def: DailyExclusiveDef): { frame?: string; courtId?: string } {
    if (def.kind === 'paddle' && def.paddle) return { frame: `${def.paddle.assetKey}.idle` };
    if (def.kind === 'ball' && def.ball) return { frame: def.ball.assetKey };
    if (def.kind === 'court' && def.court) return { courtId: def.id };
    if (def.kind === 'familiar' && def.familiar) return { frame: `${def.familiar.previewAssetKey}.idle` };
    return {};
  }

  private renderShop(profile: PlayerProfile) {
    const spacing = panelContentSpacing(false);
    const contentLeft = 48;
    const contentRight = 752;
    const contentWidth = contentRight - contentLeft;
    addUiText(this, 56, 50, 'Armory', 'title', { color: UI.cream }).setOrigin(0, 0.5);
    addCoinLabel(this, 742, 50, profile.coins, { suffix: 'coins', align: 'right' });
    if (playerIsGuest()) {
      addUiText(this, 398, 50, 'Sign in to keep your hoard', 'micro', { color: UI.goldSoft }).setOrigin(0.5);
    }

    const stripIconSize = 42;
    const ownedW = 88;
    const ownedH = 28;
    const tabH = 34;
    // Same chrome row as the strip, but reserve full row height so Owned never sits on Runes.
    const chromeY = 108;
    this.drawEquippedStrip(profile, contentLeft + (contentWidth - ownedW - spacing.blockGap) / 2, chromeY, {
      iconSize: stripIconSize,
      iconGap: spacing.blockGap + 4,
      labelGap: spacing.blockGap + 2,
    });
    addDarkButton(this, contentRight - ownedW / 2, chromeY, this.ownedOnly ? 'Owned' : 'All', () => {
      this.ownedOnly = !this.ownedOnly;
      this.shopPage = 0;
      this.selectedItemId = null;
      this.render();
    }, ownedW, ownedH, this.busy || this.category === 'upgrade', this.ownedOnly, true);
    const chromeBottom = chromeY + Math.max(stripIconSize, ownedH) / 2;
    const tabY = chromeBottom + spacing.blockGap + tabH / 2;
    this.drawShopCategoryTabs(contentLeft, tabY, contentWidth, tabH, spacing);
    const listStartY = tabY + tabH / 2 + spacing.blockGap + 17;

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
    const listSlotCenterX = 644;
    const listSlotW = 198;
    const listSlotRight = listSlotCenterX + listSlotW / 2;
    const listNameX = 592;
    if (selected) {
      const detailPanelTop = 300 - 280 / 2;
      addDarkPanel(this, detailPanelX, 300, detailPanelW, 280, 1);
      const preview = this.drawItemPreview(selected, 170, 288, 140);
      const detailTextW = detailPanelRight - detailX - spacing.insetX;
      const textTop = detailPanelTop + spacing.insetY;
      const nameText = addUiText(this, detailX, textTop, selected.name, 'title', { color: UI.cream, maxWidth: detailTextW }).setOrigin(0, 0).setDepth(3);
      const descText = addUiText(this, detailX, nameText.y + nameText.height + spacing.blockGap, selected.description, 'body', { color: UI.muted, lineSpacing: 6, maxWidth: detailTextW }).setOrigin(0, 0).setDepth(3);
      const statusY = descText.y + descText.height + spacing.blockGap;
      if (selected.priceAsCoin !== undefined) {
        addCoinLabel(this, detailX, statusY, selected.priceAsCoin, { suffix: 'coins', align: 'left' });
      } else if (selected.status && !selected.equipped) {
        // Equipped items already show a list badge + disabled "Wielding" button — skip duplicate status chrome.
        addUiText(this, detailX, statusY, selected.status, 'caption', { color: UI.goldSoft, maxWidth: detailTextW, lineSpacing: 4 }).setOrigin(0, 0).setDepth(3);
      }
      const buttonY = Math.max(400, statusY + spacing.blockGap + 22);
      addDarkButton(this, 404, buttonY, this.busy ? 'Inscribing...' : selected.actionLabel, () => this.performItemAction(selected), 184, 40, selected.actionDisabled || this.busy);
      if (preview && !reducedMotion()) this.tweens.add({ targets: preview, y: preview.y - 6, yoyo: true, repeat: -1, duration: 820, ease: 'Sine.InOut' });
    }
    pageItems.forEach((item, index) => {
      const rowY = listStartY + index * 40;
      addDarkItemSlot(this, listSlotCenterX, rowY, listSlotW, 34, () => { this.selectedItemId = item.id; this.render(); }, item.id === selected?.id);
      this.drawItemPreview(item, 566, rowY, 30);
      const badge = this.shopItemBadge(item);
      const badgeText = badge
        ? addUiText(this, listSlotRight - 12, rowY, badge.label, 'micro', { color: badge.color, fontStyle: 'bold' }).setOrigin(1, 0.5).setDepth(4)
        : undefined;
      const badgeReserve = badgeText ? badgeText.width + 12 : 0;
      fitUiTextWidth(
        addUiText(this, listNameX, rowY, item.name, 'caption', { color: UI.cream }),
        Math.max(36, listSlotRight - 12 - listNameX - badgeReserve),
        0.7,
      ).setOrigin(0, 0.5).setDepth(4);
    });
    if (pageCount > 1) {
      addDarkButton(this, 576, 430, 'Prev', () => this.turnPage(() => { this.shopPage = Math.max(0, this.shopPage - 1); this.selectedItemId = null; }), 88, 34, this.shopPage === 0 || this.busy);
      addUiText(this, 644, 430, `${this.shopPage + 1}/${pageCount}`, 'caption', { color: UI.muted }).setOrigin(0.5);
      addDarkButton(this, 712, 430, 'Next', () => this.turnPage(() => { this.shopPage = Math.min(pageCount - 1, this.shopPage + 1); this.selectedItemId = null; }), 88, 34, this.shopPage >= pageCount - 1 || this.busy);
    }
    addDarkButton(this, 136, 432, 'Back', () => this.turnPage(() => { this.mode = 'menu'; }), 100, 34, this.busy);
  }

  private renderPortraitShop(profile: PlayerProfile, layout: BookLayout) {
    const { centerX, left, width, top, height } = layout;
    const y = (frac: number) => top + height * frac;
    const spacing = panelContentSpacing(true);
    addUiText(this, left + 42, y(0.04), 'Armory', 'title', { color: UI.cream }).setOrigin(0, 0.5);
    addCoinLabel(this, left + width - 42, y(0.04), profile.coins, { suffix: 'coins', align: 'right' });
    if (playerIsGuest()) {
      addUiText(this, centerX, y(0.075), 'Sign in to keep your hoard', 'micro', { color: UI.goldSoft }).setOrigin(0.5);
    }

    const stripIconSize = Math.round(Math.min(48, Math.max(40, height * 0.042)));
    const ownedH = 30;
    const ownedW = Math.min(160, width * 0.4);
    const tabH = 40;
    const wearingY = y(0.105);
    this.drawEquippedStrip(profile, centerX, wearingY, {
      iconSize: stripIconSize,
      iconGap: spacing.blockGap + 4,
      labelGap: spacing.blockGap + 2,
    });
    // Own row under the strip — clear gap before category tabs.
    const ownedY = wearingY + stripIconSize / 2 + spacing.blockGap + ownedH / 2;
    addDarkButton(this, centerX, ownedY, this.ownedOnly ? 'Owned only' : 'Show all', () => {
      this.ownedOnly = !this.ownedOnly;
      this.shopPage = 0;
      this.selectedItemId = null;
      this.render();
    }, ownedW, ownedH, this.busy || this.category === 'upgrade', this.ownedOnly, true);
    const tabY = ownedY + ownedH / 2 + spacing.blockGap + tabH / 2;
    const tabAreaLeft = left + spacing.insetX;
    const tabAreaWidth = width - spacing.insetX * 2;
    this.drawShopCategoryTabs(tabAreaLeft, tabY, tabAreaWidth, tabH, spacing);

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
    const chromeBottom = tabY + tabH / 2;
    const detailPanelH = height * 0.32;
    const detailCy = Math.max(y(0.31), chromeBottom + spacing.blockGap + detailPanelH / 2);
    if (selected) {
      addDarkPanel(this, centerX, detailCy, detailPanelW, detailPanelH, 1);
      const preview = this.drawItemPreview(selected, previewX, detailCy - height * 0.01, Math.min(210, height * 0.16));
      const panelTop = detailCy - detailPanelH / 2;
      const detailTextW = detailPanelRight - detailX - spacing.insetX;
      const textTop = panelTop + spacing.insetY;
      const nameText = addUiText(this, detailX, textTop, selected.name, 'title', { color: UI.cream, maxWidth: detailTextW }).setOrigin(0, 0).setDepth(3);
      const descText = addUiText(this, detailX, nameText.y + nameText.height + spacing.blockGap, selected.description, 'body', { color: UI.muted, lineSpacing: 6, maxWidth: detailTextW }).setOrigin(0, 0).setDepth(3);
      const statusY = descText.y + descText.height + spacing.blockGap;
      if (selected.priceAsCoin !== undefined) {
        addCoinLabel(this, detailX, statusY, selected.priceAsCoin, { suffix: 'coins', align: 'left' });
      } else if (selected.status && !selected.equipped) {
        addUiText(this, detailX, statusY, selected.status, 'caption', { color: UI.goldSoft, maxWidth: detailTextW, lineSpacing: 4 }).setOrigin(0, 0).setDepth(3);
      }
      if (this.errorMessage) addUiText(this, detailX, statusY + 26, this.errorMessage, 'micro', { color: UI.accentSoft, maxWidth: detailTextW }).setOrigin(0, 0).setDepth(3);
      const buttonY = Math.max(detailCy + detailPanelH * 0.28, statusY + spacing.blockGap + 24);
      addDarkButton(this, detailX + detailTextW / 2, buttonY, this.busy ? 'Inscribing...' : selected.actionLabel, () => this.performItemAction(selected), Math.min(260, detailTextW), 46, selected.actionDisabled || this.busy);
      if (preview && !reducedMotion()) {
        this.tweens.add({ targets: preview, y: preview.y - 8, yoyo: true, repeat: -1, duration: 840, ease: 'Sine.InOut' });
      }
    }
    const lootHeaderY = Math.max(y(0.51), detailCy + detailPanelH / 2 + spacing.blockGap + 12);
    addUiText(this, left + 42, lootHeaderY, 'Loot pile', 'heading', { color: UI.cream }).setOrigin(0, 0.5);
    const columnWidth = (width - 108) / 2;
    const lootStartY = lootHeaderY + spacing.blockGap + height * 0.04;
    pageItems.forEach((item, index) => {
      const x = left + 54 + columnWidth / 2 + (index % 2) * columnWidth;
      const rowY = lootStartY + Math.floor(index / 2) * height * 0.085;
      const slotRight = x + (columnWidth - 14) / 2 - 10;
      const nameX = x - columnWidth * 0.11;
      const badge = this.shopItemBadge(item);
      addDarkItemSlot(this, x, rowY, columnWidth - 14, height * 0.065, () => { this.selectedItemId = item.id; this.render(); }, item.id === selected?.id);
      this.drawItemPreview(item, x - columnWidth * 0.3, rowY, Math.min(72, height * 0.055));
      const badgeText = badge
        ? addUiText(this, slotRight, rowY, badge.label, 'micro', { color: badge.color, fontStyle: 'bold' }).setOrigin(1, 0.5).setDepth(4)
        : undefined;
      const badgeReserve = badgeText ? badgeText.width + 10 : 0;
      fitUiTextWidth(
        addUiText(this, nameX, rowY, item.name, 'caption', { color: UI.cream }),
        Math.max(40, slotRight - nameX - badgeReserve),
        0.7,
      ).setOrigin(0, 0.5).setDepth(4);
    });
    if (pageCount > 1) {
      addDarkButton(this, centerX - 94, y(0.84), 'Prev', () => this.turnPage(() => { this.shopPage = Math.max(0, this.shopPage - 1); this.selectedItemId = null; }), 88, 40, this.shopPage === 0 || this.busy);
      addUiText(this, centerX, y(0.84), `${this.shopPage + 1}/${pageCount}`, 'caption', { color: UI.muted }).setOrigin(0.5);
      addDarkButton(this, centerX + 94, y(0.84), 'Next', () => this.turnPage(() => { this.shopPage = Math.min(pageCount - 1, this.shopPage + 1); this.selectedItemId = null; }), 88, 40, this.shopPage >= pageCount - 1 || this.busy);
    }
    addDarkButton(this, centerX, y(0.93), 'Back', () => this.turnPage(() => { this.mode = 'menu'; }), Math.min(240, width * 0.42), 42, this.busy);
  }

  /** Equal-width category tabs with consistent gaps inside the panel content area. */
  private drawShopCategoryTabs(
    left: number,
    top: number,
    width: number,
    tabH: number,
    spacing: PanelContentSpacing,
  ) {
    const tabCount = SHOP_CATEGORIES.length;
    const tabGap = spacing.lineGap;
    const tabW = (width - tabGap * (tabCount - 1)) / tabCount;
    SHOP_CATEGORIES.forEach(([category, label], index) => {
      const x = left + tabW / 2 + index * (tabW + tabGap);
      addDarkButton(this, x, top, label, () => this.turnPage(() => {
        this.category = category;
        this.selectedItemId = null;
        this.shopPage = 0;
      }), tabW, tabH, this.busy, category === this.category, true);
    });
  }

  private drawItemPreview(item: ShopDisplayItem, x: number, y: number, size: number) {
    if (item.courtId && item.frame === 'ui.category.court') {
      const court = COURT_SKINS[item.courtId] ?? resolveCourtSkin(item.courtId);
      if (!court) return undefined;
      return addCourtPreview(this, court, x, y, size, 2);
    }
    if (item.frame.startsWith('court.')) {
      const court = COURT_SKINS[item.id] ?? resolveCourtSkin(item.id);
      if (court) return addCourtPreview(this, court, x, y, size, 2);
    }
    // Runtime knockout covers any LoRA plate that still ships opaque blacks.
    return addAtlasImage(this, x, y, item.frame, size, 2, undefined, { knockout: true });
  }

  private shopItems(profile: PlayerProfile): ShopDisplayItem[] {
    const items = this.allShopItems(profile);
    if (!this.ownedOnly || this.category === 'upgrade') return items;
    return items.filter((item) => item.owned);
  }

  private allShopItems(profile: PlayerProfile): ShopDisplayItem[] {
    if (this.category === 'paddle') return [
      ...Object.values(PADDLE_SKINS).map((item) => {
      const owned = profile.ownedPaddles.includes(item.id);
      const equipped = profile.equippedPaddle === item.id;
      return this.displayItem(item.id, item.name, paddleLore(item.id), item.price, owned, equipped, `${item.assetKey}.idle`, profile.coins);
      }),
      ...this.exclusiveItemsForCategory(profile, 'paddle'),
    ];
    if (this.category === 'ball') return [
      ...Object.values(BALL_SKINS).map((item) => {
      const owned = profile.ownedBalls.includes(item.id);
      const equipped = profile.equippedBall === item.id;
      return this.displayItem(item.id, item.name, ballLore(item.id), item.price, owned, equipped, item.assetKey, profile.coins);
      }),
      ...this.exclusiveItemsForCategory(profile, 'ball'),
    ];
    if (this.category === 'court') return [
      ...Object.values(COURT_SKINS).map((item) => {
      const owned = profile.ownedCourts.includes(item.id);
      const equipped = profile.equippedCourt === item.id;
      return this.displayItem(item.id, item.name, courtLore(item.id), item.price, owned, equipped, item.assetKey, profile.coins);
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

  private drawEquippedStrip(
    profile: PlayerProfile,
    centerX: number,
    y: number,
    options: { iconSize?: number; iconGap?: number; labelGap?: number } = {},
  ) {
    const paddle = PADDLE_SKINS[profile.equippedPaddle] ?? resolvePaddleSkin(profile.equippedPaddle);
    const ball = BALL_SKINS[profile.equippedBall] ?? resolveBallSkin(profile.equippedBall);
    const court = COURT_SKINS[profile.equippedCourt] ?? resolveCourtSkin(profile.equippedCourt);
    const familiar = FAMILIARS[profile.equippedFamiliar] ?? FAMILIARS.mossbit!;
    const size = options.iconSize ?? 42;
    const gap = options.iconGap ?? 14;
    const labelGap = options.labelGap ?? 12;
    const frames: Array<{ frame: string; courtId?: string }> = [
      { frame: `${(paddle ?? { assetKey: 'paddle.classic' }).assetKey}.idle` },
      { frame: (ball ?? { assetKey: 'ball.classic' }).assetKey },
      { frame: court ? court.assetKey : 'court.midnight', courtId: profile.equippedCourt },
      { frame: `${familiar.previewAssetKey}.idle` },
    ];
    const iconsW = frames.length * size + (frames.length - 1) * gap;
    const label = addUiText(this, 0, y, 'Wearing', 'micro', { color: UI.muted }).setOrigin(0, 0.5).setDepth(3);
    const totalW = label.width + labelGap + iconsW;
    const startX = centerX - totalW / 2;
    label.setX(startX);
    const iconsLeft = startX + label.width + labelGap;
    frames.forEach((slot, index) => {
      const x = iconsLeft + size / 2 + index * (size + gap);
      if (slot.courtId) {
        const skin = COURT_SKINS[slot.courtId] ?? resolveCourtSkin(slot.courtId);
        if (skin) {
          addCourtPreview(this, skin, x, y, size, 3);
          return;
        }
      }
      addAtlasImage(this, x, y, slot.frame, size, 3, undefined, { knockout: true });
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
    if (def.kind === 'paddle' && def.paddle) {
      equipped = profile.equippedPaddle === inventoryId;
      frame = `${def.paddle.assetKey}.idle`;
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
      if (equipped) return '';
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
      status: equipped ? '' : owned ? 'In your hoard' : '',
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
