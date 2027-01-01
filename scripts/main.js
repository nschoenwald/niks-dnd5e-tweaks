// UI & Visuals
import { enableCursorHints } from "./features/ui-visuals/cursor-hints.js";
import { initBloodDropIcon } from "./features/ui-visuals/blood-drop-icon.js";
import { initItemSheetAttunementTag } from "./features/ui-visuals/item-sheet-attunement-tag.js";
import { initSheetPlusCompendium } from "./features/ui-visuals/sheet-plus-compendium.js";
import { initSpellSlotsLeftToRight } from "./features/ui-visuals/spell-slots-left-to-right.js";
import { initHiddenColumnIndicator } from "./features/ui-visuals/hidden-column-indicator.js";
import { initNpcHpScaler } from "./features/ui-visuals/npc-hp-scaler.js";
import { initNpcSpellcastingBuilder } from "./features/utilities/npc-spellcasting-builder.js";
import { initForceCompendiumBrowser } from "./features/ui-visuals/force-compendium-browser.js";
import { initCompendiumBrowserColumns } from "./features/ui-visuals/compendium-browser-columns.js";
import { initCompendiumBrowserThumbnails } from "./features/ui-visuals/compendium-browser-thumbnails.js";
import { initRollModeHighlight } from "./features/ui-visuals/roll-mode-highlight.js";
import { initChatCardStyling, enableChatCardStyling } from "./features/ui-visuals/chat-card-styling.js";
import { initRollBreakdownDetails } from "./features/ui-visuals/roll-breakdown-details/index.js";
import { initRetroactiveAdvantage } from "./features/ui-visuals/retroactive-advantage.js";
import { initRetroactiveCritical } from "./features/combat-automation/retroactive-critical/index.js";
import { initDiceRerolls } from "./features/combat-automation/rerolls/index.js";
import { initAutoCollapseDamageTrays } from "./features/ui-visuals/auto-collapse-damage-trays.js";

// Canvas & Tokens
import { enableProneRotation } from "./features/canvas-tokens/prone-rotation.js";
import { initFastestMovementAction } from "./features/canvas-tokens/fastest-movement-action.js";
import { initConditionHud } from "./features/canvas-tokens/condition-hud.js";
import { initTemplateGridSnap } from "./features/canvas-tokens/template-grid-snap.js";
import { initGridConeRules } from "./features/canvas-tokens/grid-cone-rules.js";
import { initGridBasedTemplates } from "./features/canvas-tokens/grid-based-templates.js";
import { initTemplateTargeting } from "./features/canvas-tokens/template-targeting.js";
import { initTemplatePlacementHUD } from "./features/canvas-tokens/template-placement-hud.js";
import { initSummonPlacementHUD } from "./features/canvas-tokens/summon-placement-hud.js";
import { initPlaceMembersWarning } from "./features/canvas-tokens/place-members-warning.js";
import { initSummonPermissionNotice } from "./features/canvas-tokens/summon-permission-notice.js";
import { initHideNpcRingFlash } from "./features/canvas-tokens/hide-npc-ring-flash.js";
import { initHoverArmorClass } from "./features/canvas-tokens/hover-armor-class.js";
import { initTeleportTargeting } from "./features/canvas-tokens/teleport-targeting.js";

// Combat & Automation
import { initAutoRollInitiative } from "./features/combat-automation/auto-roll-initiative.js";
import { initLegendaryActionPlaceholders } from "./features/combat-automation/legendary-action-placeholders/index.js";
import { initAutoRollSaveDamage } from "./features/combat-automation/auto-roll-save-damage.js";
import { initHealerFeat } from "./features/combat-automation/healer-feat.js";
import { initRestFeatures } from "./features/combat-automation/rest-features/index.js";
import { initLifeDomain } from "./features/combat-automation/life-domain.js";
import { initArcaneWard } from "./features/combat-automation/arcane-ward.js";
import { initAutoRollAttackDamage } from "./features/combat-automation/auto-roll-attack-damage.js";
import { initPlayerDamagePrompt } from "./features/combat-automation/player-damage-prompt.js";
import { initHealingContextMenu } from "./features/combat-automation/healing-context-menu.js";
import { initSaveGatedEffects } from "./features/combat-automation/save-gated-effects.js";
import { initAttackEffectsOnDamage } from "./features/combat-automation/attack-effects-on-damage.js";
import { initRepeatSaves } from "./features/combat-automation/repeat-saves.js";
import { initConcentrationAreas } from "./features/combat-automation/concentration-areas.js";
import { initPlayersRollOwnSaves } from "./features/combat-automation/players-roll-own-saves.js";
import { initSelfEffectApplication } from "./features/combat-automation/self-effect-application.js";
import { initSelfTargetCorrection } from "./features/combat-automation/self-target-correction.js";
import { initRemoveInstantaneousTemplates } from "./features/combat-automation/remove-instantaneous-templates.js";
import { initAutoRollConcentration } from "./features/combat-automation/auto-roll-concentration.js";
import { initMageSlayerConcentration } from "./features/combat-automation/mage-slayer-concentration.js";
import { initMagicResistance } from "./features/combat-automation/magic-resistance.js";
import { initGuidingBolt } from "./features/combat-automation/guiding-bolt.js";
import { initCombatMarks } from "./features/combat-automation/combat-marks.js";
import { initBloodiedAdvantage } from "./features/combat-automation/bloodied-advantage.js";
import { initPackTactics } from "./features/combat-automation/pack-tactics.js";
import { initDodgingExpiry } from "./features/combat-automation/dodging-expiry.js";
import { initConditionSaveAdvantage } from "./features/combat-automation/condition-save-advantage.js";
import { initTargetActivityChoice } from "./features/combat-automation/target-activity-choice.js";
import { initInitiativeRecovery } from "./features/combat-automation/initiative-recovery.js";
import { initAmmunitionRecovery } from "./features/combat-automation/ammunition-recovery.js";
import { initLastChargeRoll } from "./features/utilities/last-charge-roll.js";
import { initThrownWeaponRemoval } from "./features/combat-automation/thrown-weapon-removal.js";
import { initCircleOfPower, registerCircleOfPowerTypes } from "./features/combat-automation/circle-of-power.js";
import { initHolyAura } from "./features/combat-automation/holy-aura.js";
import { initEvasion } from "./features/combat-automation/evasion.js";
import { initDeathWard } from "./features/combat-automation/death-ward.js";
import { initCompanionLevelSync } from "./features/combat-automation/companion-level-sync.js";
import { initSummonInitiative } from "./features/combat-automation/summon-initiative.js";
import { initAlertInitiativeSwap } from "./features/combat-automation/alert-initiative-swap.js";
import { initInitiativeSync } from "./features/combat-automation/initiative-sync.js";
import { initLevelChangeResources } from "./features/utilities/level-change-resources.js";
import { initDamageAtZeroHP } from "./features/combat-automation/damage-at-zero-hp.js";
import { initDeathBursts } from "./features/combat-automation/death-bursts.js";
import { initUndeadFortitude } from "./features/combat-automation/undead-fortitude.js";
import { initAbilityDrain } from "./features/combat-automation/ability-drain.js";
import { initDamageHooks } from "./features/combat-automation/damage-hooks/index.js";
import { initProneRules } from "./features/combat-automation/prone-rules.js";
import { initConditionImmunityNotice } from "./features/combat-automation/condition-immunity-notice.js";
import { initConditionRollModes } from "./features/combat-automation/condition-roll-modes.js";
import { initRangedCloseCombat } from "./features/combat-automation/ranged-close-combat.js";
import { initLongRangeDisadvantage } from "./features/combat-automation/long-range-disadvantage.js";
import { initRecklessAttack } from "./features/combat-automation/reckless-attack.js";
import { initBrutalStrike } from "./features/combat-automation/brutal-strike/index.js";
import { initNoTargetWarning } from "./features/combat-automation/no-target-warning/index.js";
import { initProjectileTargeting } from "./features/combat-automation/projectile-targeting/index.js";
import { initIndomitableMight } from "./features/combat-automation/indomitable-might.js";
import { initBladesongBladework } from "./features/combat-automation/bladesong-bladework.js";
import { initAutoEndConcentration } from "./features/combat-automation/auto-end-concentration.js";
import { initAutoEndClassFeatures } from "./features/combat-automation/auto-end-class-features.js";
import { initDisableActiveEffectExpiry } from "./features/combat-automation/disable-active-effect-expiry.js";
import { initAutoStatusZeroHP } from "./features/combat-automation/auto-status-zero-hp.js";
import { initDeathSavePrompt } from "./features/combat-automation/death-save-prompt.js";
import { initSecretDeathSaves } from "./features/combat-automation/secret-death-saves.js";
import { initSuppressBloodiedDead } from "./features/combat-automation/suppress-bloodied-dead.js";
import { initCombatExpTracker } from "./features/combat-automation/combat-exp-tracker.js";
import { initEncounterDifficulty } from "./features/combat-automation/encounter-difficulty.js";
import { initPreventGroupActorRolls } from "./features/combat-automation/prevent-group-actor-rolls.js";
import { initAggregateShortRestRolls } from "./features/combat-automation/aggregate-short-rest-rolls.js";
import { initDamageFeats } from "./features/combat-automation/damage-feats/index.js";
import { initWeaponMasteries } from "./features/combat-automation/weapon-masteries/index.js";
import { initConditionalDamage } from "./features/combat-automation/conditional-damage/index.js";
import { initGreatWeaponFighting } from "./features/combat-automation/great-weapon-fighting.js";
import { initElementalAdept } from "./features/combat-automation/elemental-adept.js";
import { initAutomaticDamageRules } from "./features/combat-automation/automatic-damage-rules.js";
import { registerAreaSpellTypes, initAreaSpells } from "./features/combat-automation/area-spells/index.js";

// Utilities
import { initActorItemDragBehavior } from "./features/utilities/actor-item-drag-behavior.js";
import { initLanguageFilter } from "./features/utilities/language-filter.js";
import { getCreatureFlags, initAutomationSection } from "./features/utilities/automation-section/index.js";
import { initSpellListManager, startSpellLists } from "./features/utilities/spell-lists/index.js";
import { initUnlinkCompendiumSource } from "./features/utilities/unlink-compendium-source.js";
import { initSpellScrollImage } from "./features/utilities/spell-scroll-image.js";

// Patches
import { initFixSkillTooltipOverlap } from "./features/patches/fix-skill-tooltip-overlap.js";
import { initFixPactSpellScaling } from "./features/patches/fix-pact-spell-scaling.js";
import { initFixDamageTrayGroupingKey } from "./features/patches/fix-damage-tray-grouping-key.js";
import { initFixTokenHPBarAnimation } from "./features/patches/fix-token-hp-bar-animation.js";
import { initFixFreeCastSpellScaling } from "./features/patches/fix-free-cast-spell-scaling.js";
import { initFixUntypedHealing } from "./features/patches/fix-untyped-healing.js";
import { initFixRegionEffectDeletedToken } from "./features/patches/fix-region-effect-deleted-token.js";
import { initFixRollDialogOffscreen } from "./features/patches/fix-roll-dialog-offscreen.js";
import { initFixHofBladeworkBatch } from "./features/patches/fix-hof-bladework-batch.js";
import { initFixPrivateRollTags } from "./features/patches/fix-private-roll-tags.js";
import { initFixBrowserLevelPrerequisite } from "./features/patches/fix-browser-level-prerequisite.js";
import { initFixTeleportDamageActivity } from "./features/patches/fix-teleport-damage-activity.js";
import { initFixDuplicateAppliedEffects } from "./features/patches/fix-duplicate-applied-effects.js";
import { initFixChangedRollOutcomes } from "./features/patches/fix-changed-roll-outcomes.js";
import { initFixRulerElevationNaN } from "./features/patches/fix-ruler-elevation-nan.js";

// Nik's Foundry Tweaks: dashboard registration and extensions
import { coreApi, registerWithCore, warnIfCoreMissing } from "./core-integration.js";

// Module context
import { MODULE_ID, log, debug, getSetting, isFeatureActive, clearSettingsCache } from "./context.js";
import { registerSettings } from "./settings-registration.js";
import { initSocketRouter } from "./utils/socket-router.js";
import { runMigrations } from "./migration.js";
import { isFeatureOnForUser, migratePersonalOptOuts } from "./utils/personal-override.js";

// Re-exported for backwards compatibility. Feature files import these from context.js.
export { MODULE_ID, log, debug, getSetting, isFeatureActive, clearSettingsCache };

// Register with Nik's Foundry Tweaks. Must run at the top level: core calls the hook during its own init.
registerWithCore();

/**
 * Personal opt-outs (Boolean) replaced by personal overrides ("world" / "on" / "off") in 14.71.4.
 * Old key → new key. See `utils/personal-override.js`.
 */
const PERSONAL_OVERRIDE_MIGRATIONS = Object.freeze({
    clientEnableSheetPlusCompendium: "clientSheetPlusCompendium",
    clientEnableCursorHints: "clientCursorHints",
    clientEnableRollModeHighlight: "clientRollModeHighlight",
    clientEnableChatCardStyling: "clientChatCardStyling",
    clientEnableItemSheetAttunementTag: "clientItemSheetAttunementTag",
    clientEnableTemplateControlsHUD: "clientTemplateControlsHUD",
    clientEnableSummonControlsHUD: "clientSummonControlsHUD",
    clientEnableConditionHud: "clientConditionHud"
});

Hooks.once("init", () => {

    // Public API: opens the shared dashboard of Nik's Foundry Tweaks at a setting (kept for macros), and the
    // creature flags for the attribute picker of Nik's DnD5e Effects Helper.
    const moduleData = game.modules.get(MODULE_ID);
    if (moduleData) {
        moduleData.api = {
            openSettings: (key) => coreApi()?.openSettings(key),
            getCreatureFlags
        };
    }

    // Settings: registered from the dashboard schema (settings-registration.js)
    registerSettings();

    // Personal opt-outs that became Use World Setting / On / Off in 14.71.4, before any feature reads them
    migratePersonalOptOuts(PERSONAL_OVERRIDE_MIGRATIONS);

    // Initialize features that need to catch early hooks (like controls or sidebar renders)
    initBloodDropIcon();
    initRollBreakdownDetails();
    initFixPactSpellScaling();

    // Patches of data preparation: world actors are prepared between init and setup, so patching later would leave
    // them prepared without the patch until their next update (or need a second preparation of every actor)
    initSuppressBloodiedDead();
    initBladesongBladework();

    // Region / activity behavior types must be registered before data models are prepared
    registerAreaSpellTypes();
    registerCircleOfPowerTypes();
});

Hooks.once("setup", () => {
    // Initialize features that need to catch early hooks (like controls or sidebar renders)
    initForceCompendiumBrowser();

    // Register settings for features that manage their own state
    initAutoRollInitiative();
    initSummonInitiative();
    initAlertInitiativeSwap();
    initInitiativeSync();
    initDeathSavePrompt();
    initSecretDeathSaves();
    initAutoStatusZeroHP();
    initLegendaryActionPlaceholders();
    initTemplateGridSnap();
    initGridConeRules();
    // Before Template Targeting and the Template HUD, so their placeRegion wrappers see the grid-based shapes
    initGridBasedTemplates();
    initHideNpcRingFlash();
    initHoverArmorClass();
    initHealingContextMenu();
    initAutoRollSaveDamage();
    initHealerFeat();
    initRestFeatures();
    initLifeDomain();
    initArcaneWard();
    initAutoRollAttackDamage();
    initPlayerDamagePrompt();
    initAutoEndConcentration();
    initAutoEndClassFeatures();
    initDisableActiveEffectExpiry();
    initAutoRollConcentration();
    initMageSlayerConcentration();
    initMagicResistance();
    initGuidingBolt();
    initCombatMarks();
    initPackTactics();
    initBloodiedAdvantage();
    initDodgingExpiry();
    initTargetActivityChoice();
    initInitiativeRecovery();
    initCircleOfPower();
    initHolyAura();
    initEvasion();
    // Before Undead Fortitude: a creature with both keeps 1 HP from the ward without rolling
    initDeathWard();
    initCompanionLevelSync();
    initLevelChangeResources();
    initUndeadFortitude();
    // After Death Ward and Undead Fortitude: the maximum reduction works on their changed update
    initDamageHooks();
    // After everything that changes the applied damage
    initDamageAtZeroHP();
    initDeathBursts();
    initSelfEffectApplication();
    initSaveGatedEffects();
    initAbilityDrain();
    initAttackEffectsOnDamage();
    initRepeatSaves();
    // After Repeat Saves: a prompt's save is tagged before its conditions are read
    initConditionSaveAdvantage();
    initConcentrationAreas();
    initPlayersRollOwnSaves();
    initSelfTargetCorrection();
    initRemoveInstantaneousTemplates();
    initSheetPlusCompendium();
    initSpellSlotsLeftToRight();
    initHiddenColumnIndicator();
    initCompendiumBrowserColumns();
    initCompendiumBrowserThumbnails();
    initNpcHpScaler();
    initNpcSpellcastingBuilder();
    initItemSheetAttunementTag();
    initTemplateTargeting();

    initCombatExpTracker();
    initEncounterDifficulty();
    initAmmunitionRecovery();
    initThrownWeaponRemoval();
    initAggregateShortRestRolls();

    // Bug fixes
    initFixSkillTooltipOverlap();
    initFixDamageTrayGroupingKey();
    initFixTokenHPBarAnimation();
    initFixFreeCastSpellScaling();
    initFixUntypedHealing();
    initFixRegionEffectDeletedToken();
    initFixRollDialogOffscreen();
    initFixHofBladeworkBatch();
    initFixPrivateRollTags();
    initFixBrowserLevelPrerequisite();
    initFixTeleportDamageActivity();
    initFixDuplicateAppliedEffects();
    initFixChangedRollOutcomes();
    initFixRulerElevationNaN();

    // Utilities
    initActorItemDragBehavior();
    initLanguageFilter();
    initUnlinkCompendiumSource();
    initSpellListManager();
    // After the Spell List Manager: its section comes first on the Details tab
    initAutomationSection();
    initSpellScrollImage();
    initLastChargeRoll();

    // UI helpers
    initRollModeHighlight();
    initChatCardStyling();
    initRetroactiveAdvantage();
    initDiceRerolls();
    initRetroactiveCritical();
    initAutoCollapseDamageTrays();
    initTemplatePlacementHUD();
    initSummonPlacementHUD();
    initPlaceMembersWarning();
    initSummonPermissionNotice();
    initTeleportTargeting();
    initPreventGroupActorRolls();
    initWeaponMasteries();
    initDamageFeats();
    initProneRules();
    initConditionImmunityNotice();
    initFastestMovementAction();
    initConditionRollModes();
    // Before Ranged Attacks in Close Combat: it may switch a thrown weapon's attack mode, which that check reads
    initLongRangeDisadvantage();
    initRangedCloseCombat();
    initRecklessAttack();
    // After Reckless Attack: its hooks must run first, and Brutal Strike plugs into its dialog and prompt
    initBrutalStrike();
    initNoTargetWarning();
    initProjectileTargeting();
    initIndomitableMight();
    initConditionHud();
    // Before Conditional Damage: Savage Attacker builds its dice pool from the dice Great Weapon Fighting modified
    initGreatWeaponFighting();
    initElementalAdept();
    initAutomaticDamageRules();
    initConditionalDamage();
    initAreaSpells();
});

Hooks.once("ready", async () => {
    // Socket router first: features register the messages they handle themselves (scripts/utils/socket-router.js),
    // and nothing below may keep it from listening
    initSocketRouter();

    warnIfCoreMissing();

    // Features that can run at ready or need the game to be fully loaded
    if (isFeatureOnForUser("enableCursorHints", "clientCursorHints", { refresh: true })) enableCursorHints();
    if (game.settings.get(MODULE_ID, "enableProneRotation")) enableProneRotation();
    if (isFeatureOnForUser("enableChatCardStyling", "clientChatCardStyling", { refresh: true })) enableChatCardStyling();
    startSpellLists();

    // One-time migrations (active GM only, so two connected GMs never run them at once). Last, and they never
    // throw, so a failing step can't keep the features above from starting.
    if (game.user.isActiveGM) await runMigrations();
});
