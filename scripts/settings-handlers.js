/**
 * What happens when a setting changes: the `onChange` handlers of the settings registered from the dashboard schema
 * (`settings-registration.js`), by setting key. Settings without an entry need no handler (features read them when
 * they run) or reload the page (`requiresReload` in the schema).
 *
 * @introduced v14.120.1 (moved out of main.js)
 * @updated v14.149.0 (Retroactive Advantage redraws its controls when its settings change)
 */
import { isFeatureOnForUser } from "./utils/personal-override.js";
import { refreshSpellSlotSheets } from "./features/ui-visuals/spell-slots-left-to-right.js";
import { refreshHiddenColumnIndicators } from "./features/ui-visuals/hidden-column-indicator.js";
import { refreshCompendiumBrowsers } from "./features/ui-visuals/compendium-browser-columns.js";
import { refreshBladesongActors } from "./features/combat-automation/bladesong-bladework.js";
import { refreshPlayersRollOwnSavesMarks } from "./features/combat-automation/players-roll-own-saves.js";
import { enableCursorHints, disableCursorHints } from "./features/ui-visuals/cursor-hints.js";
import { enableChatCardStyling, disableChatCardStyling } from "./features/ui-visuals/chat-card-styling.js";
import { refreshAllPactSpellScaling } from "./features/patches/fix-pact-spell-scaling.js";
import { initItemSheetAttunementTag, disableItemSheetAttunementTag } from "./features/ui-visuals/item-sheet-attunement-tag.js";
import { refreshConditionHud } from "./features/canvas-tokens/condition-hud.js";
import { initNpcHpScaler, disableNpcHpScaler } from "./features/ui-visuals/npc-hp-scaler.js";
import { initNpcSpellcastingBuilder, disableNpcSpellcastingBuilder } from "./features/utilities/npc-spellcasting-builder.js";
import { refreshAutomationSections } from "./features/utilities/automation-section/index.js";
import { refreshSpellLists } from "./features/utilities/spell-lists/index.js";
import { enableProneRotation, disableProneRotation, refreshProneRotation } from "./features/canvas-tokens/prone-rotation.js";
import { refreshFastestMovementActions } from "./features/canvas-tokens/fastest-movement-action.js";
import { refreshGridCones } from "./features/canvas-tokens/grid-cone-rules.js";
import { onDisableActiveEffectExpiryChanged } from "./features/combat-automation/disable-active-effect-expiry.js";
import { resetDamageTrayCollapse } from "./features/ui-visuals/auto-collapse-damage-trays.js";
import { isActorDead, removeBloodiedEffect } from "./features/combat-automation/suppress-bloodied-dead.js";
import { refreshRetroactiveAdvantage } from "./features/ui-visuals/retroactive-advantage.js";
import { refreshRetroactiveCritical } from "./features/combat-automation/retroactive-critical/index.js";
import { refreshEncounterDifficulty } from "./features/combat-automation/encounter-difficulty.js";
import { refreshSecretDeathSaves } from "./features/combat-automation/secret-death-saves.js";

/** Spell Slots Expend Left to Right: world setting and personal override. */
function onSpellSlotsChange() {
    isFeatureOnForUser("enableSpellSlotsLeftToRight", "clientSpellSlotsLeftToRight", { refresh: true });
    refreshSpellSlotSheets();
}

/** Hidden Column Indicator: world setting and personal override. */
function onHiddenColumnIndicatorChange() {
    isFeatureOnForUser("enableHiddenColumnIndicator", "clientHiddenColumnIndicator", { refresh: true });
    refreshHiddenColumnIndicators();
}

/** Compendium Browser Columns: world setting and personal override. */
function onCompendiumColumnsChange() {
    isFeatureOnForUser("enableCompendiumBrowserColumns", "clientCompendiumBrowserColumns", { refresh: true });
    refreshCompendiumBrowsers();
}

/** Cursor & Keyboard Hints: world setting and personal override. */
function onCursorHintsChange() {
    if (isFeatureOnForUser("enableCursorHints", "clientCursorHints", { refresh: true })) enableCursorHints();
    else disableCursorHints();
}

/** Chat Card Styling: world setting and personal override. */
function onChatCardStylingChange() {
    if (isFeatureOnForUser("enableChatCardStyling", "clientChatCardStyling", { refresh: true })) enableChatCardStyling();
    else disableChatCardStyling();
}

/** Item Sheet Attunement Tag: world setting and personal override. */
function onAttunementTagChange() {
    if (isFeatureOnForUser("enableItemSheetAttunementTag", "clientItemSheetAttunementTag", { refresh: true })) initItemSheetAttunementTag();
    else disableItemSheetAttunementTag();
}

/** Item Sheet Attunement Tag placement: redraw the tags if the feature is on. */
function onAttunementTagPlacementChange() {
    if (isFeatureOnForUser("enableItemSheetAttunementTag", "clientItemSheetAttunementTag", { refresh: true })) initItemSheetAttunementTag();
}

/**
 * Suppress Bloodied While Dead: remove the Bloodied marker from dead creatures on the canvas, or let dnd5e set it
 * again when the setting is turned off. Active GM only.
 * @param {boolean} value
 */
function onSuppressBloodiedWhileDeadChange(value) {
    if (!game.user?.isActiveGM) return;
    for (const token of canvas.tokens?.placeables ?? []) {
        const actor = token.actor;
        if (!actor) continue;
        if (value) {
            if (isActorDead(actor)) removeBloodiedEffect(actor);
        } else {
            if (typeof actor.updateBloodied === "function") actor.updateBloodied();
        }
    }
}

/** @type {Record<string, (value: unknown) => void>} Setting key → onChange handler. */
export const SETTING_HANDLERS = Object.freeze({
    // Personal settings
    clientSpellSlotsLeftToRight: onSpellSlotsChange,
    clientCompendiumBrowserColumns: onCompendiumColumnsChange,
    clientHiddenColumnIndicator: onHiddenColumnIndicatorChange,
    clientCursorHints: onCursorHintsChange,
    clientChatCardStyling: onChatCardStylingChange,
    clientItemSheetAttunementTag: onAttunementTagChange,
    clientConditionHud: () => refreshConditionHud(),

    // World settings
    enableChatCardStyling: onChatCardStylingChange,
    enableAutoCollapseHostileDamageTrays: resetDamageTrayCollapse,
    enableAutoCollapsePlayerDamageTrays: resetDamageTrayCollapse,
    enableCursorHints: onCursorHintsChange,
    enablePactSpellFormulaScaling: () => refreshAllPactSpellScaling(),
    enableItemSheetAttunementTag: onAttunementTagChange,
    itemSheetAttunementTag_placement: onAttunementTagPlacementChange,
    enableSpellSlotsLeftToRight: onSpellSlotsChange,
    enableHiddenColumnIndicator: onHiddenColumnIndicatorChange,
    enableNpcHpScaling: (value) => {
        if (value) initNpcHpScaler();
        else disableNpcHpScaler();
    },
    enableAutomationSection: () => refreshAutomationSections(),
    enableSpellListManager: () => refreshSpellLists(),
    enableNpcSpellcastingBuilder: (value) => {
        if (value) initNpcSpellcastingBuilder();
        else disableNpcSpellcastingBuilder();
    },
    enableCompendiumBrowserColumns: onCompendiumColumnsChange,
    enableConditionHud: () => refreshConditionHud(),
    hudHiddenStatuses: () => refreshConditionHud(),
    enableProneRotation: (value) => {
        if (value) enableProneRotation();
        else disableProneRotation();
    },
    proneRotationAngle: () => refreshProneRotation(),
    deadRotationAngle: () => refreshProneRotation(),
    enableFastestMovementAction: () => refreshFastestMovementActions(),
    enableGridConeRules: () => refreshGridCones(),
    enablePlayersRollOwnSaves: () => refreshPlayersRollOwnSavesMarks(),
    playersRollOwnSavesOffline: () => refreshPlayersRollOwnSavesMarks(),
    enableBladesongBladework: () => refreshBladesongActors(),
    disableActiveEffectExpiry: (value) => onDisableActiveEffectExpiryChanged(value),
    enableSuppressBloodiedWhileDead: onSuppressBloodiedWhileDeadChange,
    enableRetroactiveAdvantage: () => refreshRetroactiveAdvantage(),
    clientEnableRetroactiveAdvantage: () => refreshRetroactiveAdvantage(),
    retroactiveAdvantageStyle: () => refreshRetroactiveAdvantage(),
    retroactiveAdvantageHoverOnly: () => {
        refreshRetroactiveAdvantage();
        refreshRetroactiveCritical();
    },
    enableRetroactiveCritical: () => refreshRetroactiveCritical(),
    enableEncounterDifficulty: () => refreshEncounterDifficulty(),
    enableSecretDeathSaves: () => refreshSecretDeathSaves(),
    secretDeathSaves_mode: () => refreshSecretDeathSaves(),
    secretDeathSaves_npcs: () => refreshSecretDeathSaves()
});
