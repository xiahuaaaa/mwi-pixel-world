/**
 * Centralized hash-resilient DOM selectors for Milky Way Idle.
 * Uses substring attribute selectors ([class*="..."]) so CSS module hash
 * rotations during game updates do not break the skin or state mirror.
 */

export const MWI_SELECTORS = {
  gamePage: [
    '[class*="GamePage_gamePage"]',
    '[class*="GamePage_"]',
  ],
  header: [
    '[class*="Header_header"]',
    '[class*="Header_"]',
  ],
  headerAction: [
    '[class*="Header_action"]',
    '[class*="Header_currentAction"]',
  ],
  headerActionName: [
    '[class*="Header_actionName"]',
    '[class*="Header_action"] [class*="ActionName_"]',
    '[class*="SkillActionDetail_name"]',
    '[class*="CombatPanel_zoneName"]',
  ],
  characterName: [
    '[class*="Header_characterName"]',
    '[class*="CharacterName_name"]',
    '[class*="CharacterName_"]',
  ],
  progressBar: [
    '[class*="Header_action"] [class*="ProgressBar_"]',
    '[class*="SkillActionDetail_"] [class*="ProgressBar_"]',
    '[class*="ProgressBar_progressBar"]',
    '[class*="ProgressBar_"]',
  ],
  progressFill: [
    '[class*="ProgressBar_fill"]',
    '[class*="ProgressBar_bar"]',
    '[class*="ProgressBar_inner"]',
  ],
  navigationBar: [
    '[class*="NavigationBar_navigationBar"]',
    '[class*="NavigationBar_"]',
  ],
  mainPanel: [
    '[class*="MainPanel_mainPanel"]',
    '[class*="MainPanel_"]',
  ],
  skillActionDetail: [
    '[class*="SkillActionDetail_skillActionDetail"]',
    '[class*="SkillActionDetail_"]',
  ],
  chatPanel: [
    '[class*="Chat_chat"]',
    '[class*="Chat_"]',
  ],
  itemSlot: [
    '[class*="Item_item"]',
  ],
  button: [
    '[class*="Button_button"]',
  ],
  modal: [
    '[class*="Modal_modal"]',
  ],
  tabs: [
    '[class*="TabsComponent_"]',
  ],
  lootEntry: [
    '[class*="LootLog_entry"]',
    '[class*="Loot_item"]',
    '[data-mwi-loot]',
  ],
  xpEntry: [
    '[class*="XpTracker_entry"]',
    '[data-mwi-xp]',
  ],
} as const;

/**
 * Queries the first matching element from an ordered list of resilient selectors.
 */
export function queryFirst<T extends Element = HTMLElement>(
  selectors: readonly string[],
  root: ParentNode = document,
): T | null {
  for (const selector of selectors) {
    try {
      const el = root.querySelector<T>(selector);
      if (el) return el;
    } catch {
      // Ignore malformed selector in older engines
    }
  }
  return null;
}
