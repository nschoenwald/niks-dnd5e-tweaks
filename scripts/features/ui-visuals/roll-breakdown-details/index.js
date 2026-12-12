/**
 * Feature: Detailed Roll Breakdown Overlay
 * Description: Replaces the unlabeled numbers in the roll total popover with a comprehensive breakdown
 *              showing the base die, dice rolls, and where every bonus/penalty originates (e.g. +3 STR,
 *              +2 PB, +1d4 Bless, -2 Exhaustion 1). Supports both d20 checks/saves/attacks and damage rolls.
 *
 * @introduced v14.43.0
 * @updated v14.49.0 (Reuses actor roll data, lazy breakdowns for older messages, gated document listeners)
 * @updated v14.55.1 (midi-qol merged card sections; card summaries use their own message)
 * @updated v14.59.0 (Missing-actor fallback in the damage tray includes the D&D 5e 6.1 `potential` changes)
 * @updated v14.72.1 (Short labels for midi-qol's long flavor tags in the breakdown and midi-qol's formula; ammunition bonus labelled AMMO)
 * @updated v14.72.2 (Attack bonus labelled ATK)
 * @updated v14.118.1 (A damage roll with nothing to break down isn't rendered again on every hover)
 * @updated v14.121.1 (breakdown rebuilt when a message's rolls change)
 * @updated v14.155.1 (split into a folder; Bless, Guidance, Bane, Emboldening Bond and Rage recognized by their item's
 *   identifier first)
 * @updated v14.156.0 (exact bonus sources instead of guesses; notes for advantage / disadvantage reasons, minimums and
 *   maximums, Halfling Lucky and Elven Accuracy; scale values named by their advancement; Alert and the Dexterity
 *   tiebreaker labelled; labels in the viewer's language; damage rolls are no longer split by damage type)
 * @updated v14.164.2 (bonus sources worked out only for the roll that needs them, not on every actor preparation)
 * @updated v14.167.0 (names the feature behind a reroll of Dice Rerolls; a rerolled die of a Savage Attacker pool shows its new value)
 *
 * Files:
 *  - `labels.js`: short labels for modifiers, damage type colors and icons, small roll tests.
 *  - `formula-tagging.js`: tags each formula part while dnd5e builds the roll (`dnd5e.postBuildRollConfig`).
 *  - `bonus-sources.js`: records which effect gave which piece of the bonuses, roll modes and minimums dnd5e combines
 *    (`D20RollModificationField.combineFields`, damage rules) and splits the combined bonus into tagged parts.
 *  - `effect-sources.js`: finds the active effect (or Automated Conditions 5e entry) behind a bonus.
 *  - `breakdown.js`: builds the breakdown rows of a roll (dice, dice pools, modifiers) and sorts them.
 *  - `chat.js`: renders the breakdown into roll tooltips, damage chat cards, the damage tray's calculation and
 *    midi-qol's merged card sections.
 *  - `index.js` (this file): lazy rendering of the popovers and the hooks.
 */
import { log, isFeatureActive } from "../../../context.js";
import { tagRollConfigParts } from "./formula-tagging.js";
import { patchCombineFields } from "./bonus-sources.js";
import { enhanceDamageChatMessageBreakdown, enhanceMidiSectionBreakdowns, patchDamageApplicationCalculateDamage, wrapBasicRollGetTooltip } from "./chat.js";

export { extractCleanDieFlavor } from "./breakdown.js";
export { localizeBreakdownLabel } from "./labels.js";

let isInitialized = false;

/**
 * Server time when the world became ready; messages created after this are eagerly pre-cached on render.
 * Uses server time because ChatMessage timestamps are server-assigned.
 * @type {number}
 */
let _sessionStart = Infinity;

/**
 * Trigger lazy rendering for a popover element if not yet populated.
 * @param {HTMLElement} popoverEl
 * @param {ChatMessage} [message=null]
 */
async function _ensurePopoverBreakdown(popoverEl, message = null) {
    if (!popoverEl?.matches?.(".roll-breakdown[popover]")) return;
    if (popoverEl.querySelector(".nd5t-roll-breakdown")) return;
    if (popoverEl._nd5tBreakdownLoading || popoverEl._nd5tBreakdownSkipped) return;
    popoverEl._nd5tBreakdownLoading = true;
    try {
        // A card summary (a save or check shown inside the card that requested it) belongs to its own
        // message, not the card's: midi-qol's merged card carries damage rolls of its own.
        const chatCard = popoverEl.closest(".card-summary[data-message-id], .chat-message[data-message-id], .message[data-message-id]")
            ?? popoverEl.closest(".chat-message, .message")
            ?? popoverEl.parentElement;
        const msgId = chatCard?.dataset?.messageId;
        const targetMessage = message ?? (msgId ? game.messages?.get(msgId) : null);
        if (targetMessage && chatCard) await enhanceDamageChatMessageBreakdown(targetMessage, chatCard, popoverEl);
        else if (!targetMessage && game.ready && msgId && game.messages && !game.messages.has(msgId)) {
            popoverEl._nd5tBreakdownSkipped = true;
        }
    } finally {
        popoverEl._nd5tBreakdownLoading = false;
    }
}

/**
 * Initialize the Detailed Roll Breakdown Overlay feature.
 */
export function initRollBreakdownDetails() {
    if (isInitialized) return;
    isInitialized = true;

    patchDamageApplicationCalculateDamage();
    patchCombineFields();

    log("Initializing Detailed Roll Breakdown Overlay");

    // Tier 1: Proactive formula tagging during roll construction
    // dnd5e.postBuildRollConfig fires exactly once for all roll types (attacks, damage, checks, saves, tools)
    Hooks.on("dnd5e.postBuildRollConfig", (processConfig, rollConfig, index, hookOptions) => {
        tagRollConfigParts(processConfig, rollConfig, index, hookOptions);
    });

    // Tier 2 & 3: Enhanced breakdown rendering for BasicRoll (d20 rolls, checks, saves)
    wrapBasicRollGetTooltip();

    // Pre-cache breakdown for chat messages created during this session (Foundry V14 hook).
    // Older messages rendered while scrolling back through the log are left to the lazy
    // hover / toggle handlers below, so loading history does not build every breakdown up front.
    Hooks.on("renderChatMessageHTML", (message, html) => {
        if (!game.ready) return;
        if (!isFeatureActive("enableRollBreakdownDetails", "clientEnableRollBreakdownDetails")) return;
        if (!(message?.timestamp >= _sessionStart)) return;
        const popovers = html?.querySelectorAll?.(".roll-breakdown[popover]") ?? [];
        for (const popover of popovers) {
            _ensurePopoverBreakdown(popover, message);
        }
    });

    // A message whose rolls were rewritten (e.g. a reroll by another module) builds its breakdown again
    Hooks.on("updateChatMessage", (message, changes) => {
        if (changes && ("rolls" in changes)) delete message._nd5tBreakdownHtml;
    });

    // midi-qol merged card: its attack and damage sections use midi-qol's own tooltip.
    // dnd5e.renderChatMessage fires after midi-qol has masked what players may not see.
    Hooks.on("dnd5e.renderChatMessage", (message, html) => {
        enhanceMidiSectionBreakdowns(message, html);
    });

    // Pre-cache recent historical messages once the world and messages collection are fully ready
    Hooks.once("ready", () => {
        _sessionStart = (game.time?.serverTime ?? Date.now()) - 5000;
        if (!isFeatureActive("enableRollBreakdownDetails", "clientEnableRollBreakdownDetails")) return;
        const popovers = Array.from(document.querySelectorAll("#chat-log .roll-breakdown[popover]")).slice(-30);
        for (const popover of popovers) {
            _ensurePopoverBreakdown(popover);
        }
    });

    // Pre-cache when chat log renders or loads batches
    Hooks.on("renderChatLog", (app, html) => {
        if (!game.ready) return;
        if (!isFeatureActive("enableRollBreakdownDetails", "clientEnableRollBreakdownDetails")) return;
        const root = html instanceof HTMLElement ? html : html?.[0];
        const popovers = Array.from(root?.querySelectorAll?.(".roll-breakdown[popover]") ?? []).slice(-30);
        for (const popover of popovers) {
            _ensurePopoverBreakdown(popover);
        }
    });

    // Lazy on-demand popover rendering: populate breakdown when opened, clicked, or hovered.
    if (typeof document !== "undefined") {
        document.addEventListener("beforetoggle", (event) => {
            if (event.newState !== "open") return;
            if (!isFeatureActive("enableRollBreakdownDetails", "clientEnableRollBreakdownDetails")) return;
            _ensurePopoverBreakdown(event.target);
        }, { capture: true });

        document.addEventListener("pointerdown", (event) => {
            if (!isFeatureActive("enableRollBreakdownDetails", "clientEnableRollBreakdownDetails")) return;
            const btn = event.target?.closest?.('.icon-row button.dice-roll, .icon-row button[popovertarget], .icon-row [popovertarget]');
            if (!btn) return;
            const targetId = btn.getAttribute?.("popovertarget");
            const popover = btn.popoverTargetElement
                ?? (targetId ? document.getElementById(targetId) : null)
                ?? (btn.nextElementSibling?.matches?.(".roll-breakdown[popover]") ? btn.nextElementSibling : null)
                ?? btn.parentElement?.querySelector?.(".roll-breakdown[popover]");
            if (popover) _ensurePopoverBreakdown(popover);
        }, { capture: true });

        // Pre-cache on hover so opening the popover is instantaneous and flicker-free
        document.addEventListener("pointerover", (event) => {
            if (!isFeatureActive("enableRollBreakdownDetails", "clientEnableRollBreakdownDetails")) return;
            const row = event.target?.closest?.(".icon-row, .chat-message");
            if (!row) return;
            const popovers = row.querySelectorAll?.(".roll-breakdown[popover]") ?? [];
            for (const popover of popovers) _ensurePopoverBreakdown(popover);
        }, { capture: true, passive: true });
    }
}
