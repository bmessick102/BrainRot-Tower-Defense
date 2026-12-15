// The How to Play Basics and Upgrades tabs' pictures (v0.22.2, Brady: one sprite sheet, so they load fast and all
// at once). scripts/prepare-art.mjs packs these pictures, each fitted to a 96 px cell, into
// public/assets/images/ui/ui_tipsheet.webp and writes where each sits to src/tipSheetMeta.js; the sheet is a core
// image, so it's there before How to Play opens (src/tipSheet.js draws from it). A picture added to one of those tabs
// goes on this list too (tests/v0222-tipsheet.test.js checks the tabs against it).
// Plain data and assetKeys only, so the art script can import it.
import { TEX, statIconKey, MASTERY_ICON, PERK_PATH_ICON, buildingLevelKey } from './assetKeys.js';

/** A building picture as the tabs show it: its type's art for that level (assetPlan.js artTierOf's tiers). */
export const tipBuildingKey = (type, tier = 1) => buildingLevelKey(type, tier);

export const TIP_SHEET_KEY = 'ui_tipsheet';

export const TIP_SHEET_KEYS = [
  // Basics
  TEX.shopButton, statIconKey('range'), TEX.editButton, TEX.feastReady, TEX.achievementIcon, TEX.settingsButton,
  TEX.startButton, statIconKey('speed'), TEX.siegeTrophy, statIconKey('time'), statIconKey('star'),
  tipBuildingKey('mine'), statIconKey('gold_capacity'), tipBuildingKey('storage'), TEX.researchPoint,
  statIconKey('shake_capacity'), tipBuildingKey('shakeStorage'), statIconKey('gnomes'),
  // Upgrades
  statIconKey('hp'), tipBuildingKey('townHall'), 'ui_capacity_defense', 'bld_wall_lv3', 'bld_wall_lv1', TEX.coin,
  tipBuildingKey('rvlab', 2), PERK_PATH_ICON, tipBuildingKey('cannon', 3), TEX.researchReady,
  'ui_merge_gear', MASTERY_ICON, TEX.overdrive
];
