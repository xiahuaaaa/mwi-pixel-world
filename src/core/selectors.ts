/**
 * Centralized hash-resilient DOM selectors for Milky Way Idle.
 * Uses substring attribute selectors ([class*="..."]) so CSS module hash
 * rotations during game updates do not break the read-only state mirror.
 */

export const MWI_SELECTORS = {
  reactRoot: ['#root', '[class*="GamePage_gamePage"]', '[class*="GamePage_"]'],
  gamePage: [
    '[class*="GamePage_gamePage"]',
    '[class*="GamePage_"]',
  ],
  header: [
    '[class*="Header_header__"]',
    '[class*="Header_header"]',
    '[class*="Header_"]',
  ],
  headerLeftHeader: ['[class*="Header_leftHeader"]'],
  headerNavLogo: ['[class*="Header_navLogoAndPlayerCount"]'],
  headerActionInfo: ['[class*="Header_actionInfo"]'],
  headerMyActions: ['[class*="Header_myActions"]'],
  headerCommunityBuffs: ['[class*="Header_communityBuffs"]'],
  personalBuffs: ['[class*="PersonalBuffs_personalBuffs"]'],
  personalBuffsCount: ['[class*="PersonalBuffs_count"]'],
  headerRightHeader: ['[class*="Header_rightHeader"]'],
  questModalContainer: ['[class*="QuestModal_questModalContainer"]'],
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
  combatMonsterName: [
    '[class*="CombatUnit_name"]',
    '[class*="CombatPanel_monsterName"]',
    '[class*="Monster_name"]',
    '[data-mwi-monster]',
  ],
  battlePanel: [
    '[class*="BattlePanel_battleArea"]',
    '[class*="BattlePanel_"]',
    '[class*="CombatPanel_combatPanel"]',
  ],
  battlePlayersArea: [
    '[class*="BattlePanel_playersArea"]',
    '[class*="BattlePanel_players"]',
    '[data-mwi-allies]',
  ],
  battleMonstersArea: [
    '[class*="BattlePanel_monstersArea"]',
    '[class*="BattlePanel_monsters"]',
    '[data-mwi-enemies]',
  ],
  combatUnit: [
    '[class*="CombatUnit_combatUnit"]',
    '[class*="CombatUnit_unit"]',
    '[data-mwi-combat-unit]',
  ],
  combatUnitName: [
    '[class*="CombatUnit_name"]',
    '[class*="CharacterName_name"]',
    '[data-mwi-unit-name]',
  ],
  combatUnitHp: [
    '[class*="CombatUnit_hp"]',
    '[class*="HitpointsBar_"]',
    '[data-mwi-unit-hp]',
  ],
  combatUnitMp: [
    '[class*="CombatUnit_mp"]',
    '[class*="ManapointsBar_"]',
    '[data-mwi-unit-mp]',
  ],
  combatUnitCastName: [
    '[class*="ProgressBar_text"]',
    '[class*="CombatUnit_cast"]',
    '[class*="CombatUnit_ability"]',
    '[class*="CombatUnit_action"]',
    '[data-mwi-unit-cast]',
  ],
  combatUnitSplatsContainer: [
    '[class*="CombatUnit_splatsContainer"]',
  ],
  combatUnitSplat: [
    '[class*="CombatUnit_splat"]',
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
    '[class*="ProgressBar_innerBar"]',
    '[class*="ProgressBar_fill"]',
    '[class*="ProgressBar_bar"]',
    '[class*="ProgressBar_inner"]',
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
  combatPlayerHp: [
    '[class*="CombatUnit_player"] [class*="HitpointsBar_"]',
    '[data-mwi-player-hp]',
  ],
  combatMonsterHp: [
    '[class*="CombatUnit_monster"] [class*="HitpointsBar_"]',
    '[data-mwi-boss-hp]',
  ],
  combatDamagePopup: [
    '[class*="CombatUnit_damage"]',
    '[data-mwi-damage]',
  ],
  equippedWeapon: [
    '[class*="EquipmentPanel_mainHand"]',
    '[data-mwi-weapon]',
  ],
  equippedArmor: [
    '[class*="EquipmentPanel_body"]',
    '[data-mwi-armor]',
  ],
  labyrinthPanel: [
    '[class*="LabyrinthPanel_"]',
    '[data-mwi-labyrinth]',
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
