/**
 * Layer 4b: Compact Mini-Overworld Entry Drawer.
 *
 * Phase 2: All 13 MWI skill regions are ACTIVE with dedicated Hi-Bit WebP atlases.
 * - Highlights the player's real `liveZone` badge (`LIVE`) separately from any
 *   manually pinned preview (`PREVIEW`).
 */

import { t } from '../core/i18n.ts';
import type { IslandZone } from '../core/state-mirror.ts';
import { getZoneLabel } from '../world/types.ts';

export interface OverworldRegion {
  readonly zone: IslandZone;
  readonly category: 'flagship' | 'gathering' | 'production' | 'arcane';
  readonly status: 'active' | 'upcoming';
  readonly icon: string;
  readonly subtitle: string;
}

export const OVERWORLD_REGIONS: readonly OverworldRegion[] = Object.freeze([
  { zone: 'combat', category: 'flagship', status: 'active', icon: '⚔', subtitle: 'Boss Arena · Hi-Bit WebGL2 Combat' },
  { zone: 'enhancing', category: 'arcane', status: 'active', icon: '✦', subtitle: 'Arcane Sanctuary · Enhancement Altar' },
  { zone: 'alchemy', category: 'arcane', status: 'active', icon: '⚗', subtitle: 'Arcane Sanctuary · Emerald Cauldron' },
  { zone: 'labyrinth', category: 'arcane', status: 'active', icon: '🏛', subtitle: 'Arcane Sanctuary · Shroud Labyrinth' },
  { zone: 'cheesesmithing', category: 'production', status: 'active', icon: '🔨', subtitle: 'Indoor Workshop · Cheese Forge Anvil' },
  { zone: 'crafting', category: 'production', status: 'active', icon: '🏹', subtitle: 'Indoor Workshop · Artisan Workbench' },
  { zone: 'tailoring', category: 'production', status: 'active', icon: '🧵', subtitle: 'Indoor Workshop · Astral Spinning Loom' },
  { zone: 'cooking', category: 'production', status: 'active', icon: '🍳', subtitle: 'Indoor Workshop · Pixel Hearth Stove' },
  { zone: 'brewing', category: 'production', status: 'active', icon: '🍵', subtitle: 'Indoor Workshop · Jade Tea Kiln' },
  { zone: 'milking', category: 'gathering', status: 'active', icon: '🥛', subtitle: 'Wilds & Town · Sacred Pasture' },
  { zone: 'foraging', category: 'gathering', status: 'active', icon: '🌿', subtitle: 'Wilds & Town · Starlit Garden' },
  { zone: 'woodcutting', category: 'gathering', status: 'active', icon: '🪓', subtitle: 'Wilds & Town · Ancient Starlight Grove' },
  { zone: 'market', category: 'arcane', status: 'active', icon: '⚖', subtitle: 'Wilds & Town · Galactic Market Plaza' },
]);

export interface MiniOverworldCallbacks {
  readonly onSelectZone: (zone: IslandZone) => void;
  readonly onClose: () => void;
}

export class MiniOverworldDrawer {
  private readonly callbacks: MiniOverworldCallbacks;
  private rootEl: HTMLDivElement | null = null;
  private titleEl: HTMLDivElement | null = null;
  private subEl: HTMLDivElement | null = null;
  private closeBtnEl: HTMLButtonElement | null = null;
  private open = false;
  private activeZone: IslandZone = 'idle';
  private liveZone: IslandZone = 'idle';
  private pinnedZone: IslandZone | null = null;
  private cardButtons = new Map<IslandZone, HTMLButtonElement>();
  private cardNames = new Map<IslandZone, HTMLSpanElement>();
  private cardBadges = new Map<IslandZone, HTMLSpanElement>();

  constructor(callbacks: MiniOverworldCallbacks) {
    this.callbacks = callbacks;
  }

  public mount(container: HTMLElement): void {
    if (this.rootEl) return;

    const backdrop = document.createElement('div');
    backdrop.id = 'mwi-pw-overworld-drawer';
    backdrop.className = 'mwi-pw-overworld-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-hidden', 'true');
    backdrop.addEventListener('click', (ev) => {
      if (ev.target === backdrop) {
        this.close();
      }
    });

    const panel = document.createElement('div');
    panel.className = 'mwi-pw-overworld-panel';

    const header = document.createElement('div');
    header.className = 'mwi-pw-overworld-header';

    const titleWrap = document.createElement('div');
    const title = document.createElement('div');
    title.className = 'mwi-pw-overworld-title';
    const sub = document.createElement('div');
    sub.className = 'mwi-pw-overworld-sub';
    titleWrap.append(title, sub);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'mwi-pw-hud-btn mwi-pw-hud-btn-close';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', () => this.close());

    header.append(titleWrap, closeBtn);

    const grid = document.createElement('div');
    grid.className = 'mwi-pw-overworld-grid';

    for (const region of OVERWORLD_REGIONS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mwi-pw-region-card mwi-pw-region-${region.status}`;
      btn.setAttribute('data-overworld-zone', region.zone);

      const topRow = document.createElement('div');
      topRow.className = 'mwi-pw-region-top';

      const iconName = document.createElement('span');
      iconName.className = 'mwi-pw-region-name';
      iconName.textContent = `${region.icon} ${getZoneLabel(region.zone)}`;

      const badge = document.createElement('span');
      badge.className = 'mwi-pw-region-badge mwi-pw-badge-active';
      badge.textContent = 'ACTIVE';

      topRow.append(iconName, badge);

      const desc = document.createElement('div');
      desc.className = 'mwi-pw-region-desc';
      desc.textContent = region.subtitle;

      btn.append(topRow, desc);
      btn.addEventListener('click', () => {
        this.callbacks.onSelectZone(region.zone);
        this.close();
      });

      this.cardButtons.set(region.zone, btn);
      this.cardNames.set(region.zone, iconName);
      this.cardBadges.set(region.zone, badge);
      grid.appendChild(btn);
    }

    panel.append(header, grid);
    backdrop.appendChild(panel);
    container.appendChild(backdrop);

    this.rootEl = backdrop;
    this.titleEl = title;
    this.subEl = sub;
    this.closeBtnEl = closeBtn;
    this.syncLocale();
    this.syncCards();
  }

  public syncLocale(): void {
    this.rootEl?.setAttribute('aria-label', t('世界地图', 'World Map'));
    if (this.titleEl) {
      this.titleEl.textContent = t('🗺 银河像素界 · 世界地图', '🗺 MWI · BIFROST WORLD MAP');
    }
    if (this.subEl) {
      this.subEl.textContent = t(
        '全部 13 个生活与战斗场景已就绪 · 1:1 实时同步当前活动',
        'All 13 MWI Skill Scenes Active · 1:1 Auto-Synced with Live Activity',
      );
    }
    if (this.closeBtnEl) {
      this.closeBtnEl.title = t('关闭世界地图', 'Close World Map');
    }
    for (const region of OVERWORLD_REGIONS) {
      const nameEl = this.cardNames.get(region.zone);
      if (nameEl) {
        nameEl.textContent = `${region.icon} ${getZoneLabel(region.zone)}`;
      }
    }
  }

  public isOpen(): boolean {
    return this.open;
  }

  public openDrawer(): void {
    this.open = true;
    this.rootEl?.classList.add('mwi-pw-overworld-open');
    this.rootEl?.setAttribute('aria-hidden', 'false');
    this.syncCards();
  }

  public close(): void {
    if (!this.open) return;
    this.open = false;
    this.rootEl?.classList.remove('mwi-pw-overworld-open');
    this.rootEl?.setAttribute('aria-hidden', 'true');
    this.callbacks.onClose();
  }

  public toggle(): boolean {
    if (this.open) {
      this.close();
    } else {
      this.openDrawer();
    }
    return this.open;
  }

  public setZones(
    activeSceneZone: IslandZone,
    liveMirrorZone: IslandZone,
    pinnedSceneZone: IslandZone | null = null,
  ): void {
    this.activeZone = activeSceneZone;
    this.liveZone = liveMirrorZone;
    this.pinnedZone = pinnedSceneZone;
    this.syncCards();
  }

  private syncCards(): void {
    for (const [zone, btn] of this.cardButtons) {
      const isLive = zone === this.liveZone;
      const isPreview = this.pinnedZone !== null && zone === this.activeZone && !isLive;

      btn.classList.toggle('mwi-pw-region-selected', zone === this.activeZone);
      btn.classList.toggle('mwi-pw-region-live', isLive);
      btn.classList.toggle('mwi-pw-region-preview', isPreview);

      const badge = this.cardBadges.get(zone);
      if (badge) {
        if (isLive) {
          badge.className = 'mwi-pw-region-badge mwi-pw-badge-live';
          badge.textContent = 'LIVE';
        } else if (isPreview) {
          badge.className = 'mwi-pw-region-badge mwi-pw-badge-preview';
          badge.textContent = 'PREVIEW';
        } else {
          badge.className = 'mwi-pw-region-badge mwi-pw-badge-active';
          badge.textContent = 'ACTIVE';
        }
      }
    }
  }

  public destroy(): void {
    this.cardButtons.clear();
    this.cardBadges.clear();
    this.rootEl?.remove();
    this.rootEl = null;
  }
}
