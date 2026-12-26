/**
 * Layer 4b: Compact Mini-Overworld Entry Drawer.
 *
 * Replaces the cramped 13-building floating island with a clean,
 * compact world-region drawer/modal accessible from the HUD map button.
 * - Highlights Phase 1 Flagship: Boss Arena (Boss 战阵 · Combat) as ACTIVE.
 * - Organizes the remaining 12 MWI skill scenes cleanly as Upcoming/Preview
 *   placeholders, allowing instant scene switching (exercising GPU texture eviction).
 */

import type { IslandZone } from '../core/state-mirror.ts';
import { ZONE_MAP } from '../world/types.ts';

export interface OverworldRegion {
  readonly zone: IslandZone;
  readonly category: 'flagship' | 'gathering' | 'production' | 'arcane';
  readonly status: 'active' | 'upcoming';
  readonly icon: string;
  readonly subtitle: string;
}

export const OVERWORLD_REGIONS: readonly OverworldRegion[] = Object.freeze([
  {
    zone: 'combat',
    category: 'flagship',
    status: 'active',
    icon: '⚔',
    subtitle: 'Phase 1 Flagship · Hi-Bit WebGL2 Arena',
  },
  { zone: 'milking', category: 'gathering', status: 'upcoming', icon: '🥛', subtitle: 'Upcoming · Sacred Pasture' },
  { zone: 'foraging', category: 'gathering', status: 'upcoming', icon: '🌿', subtitle: 'Upcoming · Starlit Garden' },
  { zone: 'woodcutting', category: 'gathering', status: 'upcoming', icon: '🪓', subtitle: 'Upcoming · Ancient Grove' },
  { zone: 'cheesesmithing', category: 'production', status: 'upcoming', icon: '🔨', subtitle: 'Upcoming · Cheese Forge' },
  { zone: 'crafting', category: 'production', status: 'upcoming', icon: '🏹', subtitle: 'Upcoming · Artisan Bench' },
  { zone: 'tailoring', category: 'production', status: 'upcoming', icon: '🧵', subtitle: 'Upcoming · Astral Loom' },
  { zone: 'cooking', category: 'production', status: 'upcoming', icon: '🍳', subtitle: 'Upcoming · Hearth Kitchen' },
  { zone: 'brewing', category: 'production', status: 'upcoming', icon: '🍵', subtitle: 'Upcoming · Tea Kiln' },
  { zone: 'alchemy', category: 'arcane', status: 'upcoming', icon: '⚗', subtitle: 'Upcoming · Alchemy Lab' },
  { zone: 'enhancing', category: 'arcane', status: 'upcoming', icon: '✦', subtitle: 'Upcoming · Enhancement Altar' },
  { zone: 'labyrinth', category: 'arcane', status: 'upcoming', icon: '🏛', subtitle: 'Upcoming · Shroud Labyrinth' },
  { zone: 'market', category: 'arcane', status: 'upcoming', icon: '⚖', subtitle: 'Upcoming · Galactic Market' },
]);

export interface MiniOverworldCallbacks {
  readonly onSelectZone: (zone: IslandZone) => void;
  readonly onClose: () => void;
}

export class MiniOverworldDrawer {
  private readonly callbacks: MiniOverworldCallbacks;
  private rootEl: HTMLDivElement | null = null;
  private open = false;
  private activeZone: IslandZone = 'combat';
  private liveZone: IslandZone = 'combat';
  private cardButtons = new Map<IslandZone, HTMLButtonElement>();

  constructor(callbacks: MiniOverworldCallbacks) {
    this.callbacks = callbacks;
  }

  public mount(container: HTMLElement): void {
    if (this.rootEl) return;

    const backdrop = document.createElement('div');
    backdrop.id = 'mwi-pw-overworld-drawer';
    backdrop.className = 'mwi-pw-overworld-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-label', 'Mini-Overworld Map');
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
    title.textContent = '🗺 银河像素界 · MINI-OVERWORLD';
    const sub = document.createElement('div');
    sub.className = 'mwi-pw-overworld-sub';
    sub.textContent = 'Phase 1 Flagship: Boss Arena Active · 12 Skill Scenes Queued';
    titleWrap.append(title, sub);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'mwi-pw-hud-btn mwi-pw-hud-btn-close';
    closeBtn.textContent = '✕';
    closeBtn.title = 'Close Mini-Overworld';
    closeBtn.addEventListener('click', () => this.close());

    header.append(titleWrap, closeBtn);

    const grid = document.createElement('div');
    grid.className = 'mwi-pw-overworld-grid';

    for (const region of OVERWORLD_REGIONS) {
      const meta = ZONE_MAP[region.zone];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mwi-pw-region-card mwi-pw-region-${region.status}`;
      btn.setAttribute('data-overworld-zone', region.zone);

      const topRow = document.createElement('div');
      topRow.className = 'mwi-pw-region-top';

      const iconName = document.createElement('span');
      iconName.className = 'mwi-pw-region-name';
      iconName.textContent = `${region.icon} ${meta.labelCn} · ${meta.labelEn}`;

      const badge = document.createElement('span');
      badge.className = `mwi-pw-region-badge mwi-pw-badge-${region.status}`;
      badge.textContent = region.status === 'active' ? 'ACTIVE' : 'UPCOMING';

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
      grid.appendChild(btn);
    }

    panel.append(header, grid);
    backdrop.appendChild(panel);
    container.appendChild(backdrop);

    this.rootEl = backdrop;
    this.syncCards();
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

  public setZones(activeSceneZone: IslandZone, liveMirrorZone: IslandZone): void {
    this.activeZone = activeSceneZone;
    this.liveZone = liveMirrorZone;
    this.syncCards();
  }

  private syncCards(): void {
    for (const [zone, btn] of this.cardButtons) {
      btn.classList.toggle('mwi-pw-region-selected', zone === this.activeZone);
      btn.classList.toggle('mwi-pw-region-live', zone === this.liveZone);
    }
  }

  public destroy(): void {
    this.cardButtons.clear();
    this.rootEl?.remove();
    this.rootEl = null;
  }
}
