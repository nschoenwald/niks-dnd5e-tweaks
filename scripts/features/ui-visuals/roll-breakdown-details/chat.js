/**
 * Detailed Roll Breakdown Overlay: Renders the breakdown into chat cards, the damage tray and midi-qol's card sections.
 * Part of the feature in `./index.js` (history and overview there).
 */
import { log, isFeatureActive } from "../../../context.js";
import { patchMethod } from "../../../utils/patch-helper.js";
import { PURE_DAMAGE_ICON, getDamageTypeColor, normalizeFormulaLabels } from "./labels.js";
import { getDetailedRollBreakdown, sortBreakdownDiceRows, sortBreakdownModifiers } from "./breakdown.js";

/**
 * Wrap BasicRoll#getTooltip to render the detailed breakdown overlay when enabled.
 */
export function wrapBasicRollGetTooltip() {
    patchMethod(
        "CONFIG.Dice.BasicRoll.prototype.getTooltip",
        async function(wrapped, ...args) {
            if (!isFeatureActive("enableRollBreakdownDetails", "clientEnableRollBreakdownDetails")) {
                return wrapped(...args);
            }

            try {
                const breakdownData = await getDetailedRollBreakdown(this);
                if (breakdownData) {
                    return await foundry.applications.handlebars.renderTemplate(
                        "modules/niks-dnd5e-tweaks/templates/chat/roll-breakdown-details.hbs",
                        breakdownData
                    );
                }
            } catch (err) {
                console.error("Nik's DnD5e Tweaks | Error rendering detailed roll breakdown:", err);
            }

            return wrapped(...args);
        },
        "MIXED"
    );
}

/**
 * Handler for DamageApplicationElement#calculateDamage to guard against undefined actor references.
 */
function _onCalculateDamage(wrapped, actor, options = {}) {
    if (!actor?.calculateDamage) {
        const noChanges = () => ({
            modification: new Set(),
            resistance: new Set(),
            vulnerability: new Set(),
            immunity: new Set(),
            threshold: false
        });
        // D&D 5e also reads `potential` (the target's right-click menu)
        return {
            active: noChanges(),
            potential: noChanges(),
            temp: 0,
            tempMax: 0,
            total: 0
        };
    }
    return wrapped(actor, options);
}

let _damageApplicationPatched = false;

/**
 * Patch DamageApplicationElement#calculateDamage to guard against undefined actor references.
 * In DnD5e 6.x, if an unlinked token or missing actor is targeted, calculateDamage throws:
 * "TypeError: Cannot read properties of undefined (reading 'calculateDamage')"
 * causing chat render loops and console errors.
 */
export function patchDamageApplicationCalculateDamage() {
    if (_damageApplicationPatched) return;
    const target = "dnd5e.applications.components.DamageApplicationElement.prototype.calculateDamage";
    const applyPatch = () => {
        if (_damageApplicationPatched) return;
        _damageApplicationPatched = true;
        patchMethod(target, _onCalculateDamage, "MIXED");
        log("Patched DamageApplicationElement#calculateDamage for actor safety");
    };

    if (foundry.utils.getProperty(globalThis, target)) {
        applyPatch();
    } else if (customElements.whenDefined) {
        customElements.whenDefined("damage-application").then(() => {
            applyPatch();
        });
    }
}

/**
 * Intercepts damage chat messages and injects the Detailed Roll Breakdown overlay
 * into .icon-row > .roll-breakdown[popover].
 *
 * In DnD5e 6.x, damage-card.hbs statically renders {{> "dnd5e.damage-breakdown" }}
 * directly inside .roll-breakdown[popover] without calling roll.getTooltip().
 * This function consolidates damage rolls by damage type, sorting all dice at the top
 * (starting with base weapon damage) and modifiers below (starting with ability modifiers,
 * then alphabetical).
 *
 * @param {ChatMessage5e} message
 * @param {HTMLElement|JQuery} html
 */
export async function enhanceDamageChatMessageBreakdown(message, html, targetPopover = null) {
    if (!isFeatureActive("enableRollBreakdownDetails", "clientEnableRollBreakdownDetails")) return;
    if (!message?.rolls?.length) {
        if (targetPopover) targetPopover._nd5tBreakdownSkipped = true;
        return;
    }

    const isDamageMsg = message.system?.constructor?.name === "DamageMessageData"
        || (CONFIG.ChatMessage?.dataModels?.damage && message.system instanceof CONFIG.ChatMessage.dataModels.damage);
    const damageRolls = message.rolls.filter(r => (CONFIG.Dice?.DamageRoll && r instanceof CONFIG.Dice.DamageRoll) || isDamageMsg);
    if (!damageRolls.length) {
        if (targetPopover) targetPopover._nd5tBreakdownSkipped = true;
        return;
    }

    const root = html instanceof HTMLElement ? html : html?.[0];
    if (!root) return;

    const breakdownEl = targetPopover ?? root.querySelector(".roll-breakdown[popover]");
    if (!breakdownEl) return;

    // Avoid duplicate work if already enhanced
    if (breakdownEl.querySelector(".nd5t-roll-breakdown")) return;

    // Fast-path: use cached rendered HTML if available
    if (message._nd5tBreakdownHtml) {
        breakdownEl.innerHTML = message._nd5tBreakdownHtml;
        return;
    }

    const rendered = await _renderDamageBreakdown(message, damageRolls);
    if (!rendered) {
        // Nothing to show: don't render it again on every hover
        breakdownEl._nd5tBreakdownSkipped = true;
        return;
    }
    message._nd5tBreakdownHtml = rendered;
    breakdownEl.innerHTML = rendered;
}

/**
 * Render the damage breakdown for a set of damage rolls: one section per damage type, dice at the
 * top (base weapon damage first), modifiers below.
 *
 * @param {ChatMessage5e} message
 * @param {DamageRoll[]} damageRolls
 * @returns {Promise<string|null>} The rendered HTML, or null when there is nothing to show.
 */
async function _renderDamageBreakdown(message, damageRolls) {
    try {
        const item = (typeof message.getAssociatedItem === "function" ? message.getAssociatedItem() : null)
            ?? message.item
            ?? null;
        const isWeapon = item?.type === "weapon";
        const actor = (typeof message.getAssociatedActor === "function" ? message.getAssociatedActor() : null)
            ?? message.actor
            ?? (message.speaker ? ChatMessage.getSpeakerActor(message.speaker) : null)
            ?? null;
        const typeMap = new Map();
        const claimedEffectIds = new Set();

        const ensureTypeGroup = (rawType) => {
            const cleanType = (typeof rawType === "string") ? rawType.trim().toLowerCase() : "";
            const isUntyped = !cleanType || cleanType === "untyped" || cleanType === "none" || cleanType === "pure";
            const damageType = isUntyped ? "untyped" : cleanType;

            if (!typeMap.has(damageType)) {
                const typeConfig = CONFIG.DND5E?.damageTypes?.[damageType] ?? CONFIG.DND5E?.healingTypes?.[damageType] ?? null;
                const pureLabel = game.i18n?.localize?.("ND5T.DamageType.Pure") || "Pure";
                const typeLabel = typeConfig?.labelShort ?? typeConfig?.label ?? (isUntyped ? pureLabel.toUpperCase() : damageType.toUpperCase());
                const typeIcon = typeConfig?.icon ?? (isUntyped ? PURE_DAMAGE_ICON : null);
                const typeColor = getDamageTypeColor(damageType);

                typeMap.set(damageType, {
                    damageType,
                    typeLabel,
                    typeIcon,
                    typeColor,
                    diceRows: [],
                    modifiers: [],
                    sectionTotal: 0
                });
            }
            return typeMap.get(damageType);
        };

        for (let i = 0; i < damageRolls.length; i++) {
            const roll = damageRolls[i];
            if (!roll.parent) roll.parent = message;

            const isBase = Boolean(roll.options?.base || roll.base || (isWeapon && i === 0));
            const data = await getDetailedRollBreakdown(roll, { isBase, actor, item, claimedEffectIds });
            if (!data) continue;

            const rollDamageType = (typeof roll.options?.type === "string") ? roll.options.type.trim().toLowerCase() : "";

            // Check if this roll has mixed damage types across its dice or modifiers
            const hasMultipleTypesInRoll = (data.diceRows ?? []).some(d => d.damageType && d.damageType.toLowerCase() !== rollDamageType)
                || (data.modifiers ?? []).some(m => m.damageType && m.damageType.toLowerCase() !== rollDamageType);

            if (!hasMultipleTypesInRoll) {
                // Standard case: all terms belong to roll's damage type
                const group = ensureTypeGroup(rollDamageType);
                if (data.diceRows?.length) group.diceRows.push(...data.diceRows);
                if (data.modifiers?.length) group.modifiers.push(...data.modifiers);
                group.sectionTotal += Number(roll.total ?? 0);
            } else {
                // Partitioned case: distribute dice and modifiers into their respective damage types
                for (const dieRow of data.diceRows ?? []) {
                    const targetType = (dieRow.damageType ? dieRow.damageType.toLowerCase() : null) || rollDamageType;
                    const group = ensureTypeGroup(targetType);
                    group.diceRows.push(dieRow);
                    group.sectionTotal += Number(dieRow.total ?? 0);
                }
                for (const mod of data.modifiers ?? []) {
                    const targetType = (mod.damageType ? mod.damageType.toLowerCase() : null) || rollDamageType;
                    const group = ensureTypeGroup(targetType);
                    group.modifiers.push(mod);
                    group.sectionTotal += Number(mod.signedTotal ?? 0);
                }
            }
        }

        if (!typeMap.size) return null;

        const totalLabel = game.i18n?.localize ? (game.i18n.localize("DND5E.PropertyTotal") || game.i18n.localize("ND5T.RollBreakdownDetails.Total") || "Total") : "Total";

        const sections = Array.from(typeMap.values()).map(group => {
            const sortedDice = sortBreakdownDiceRows(group.diceRows);
            const sortedMods = sortBreakdownModifiers(group.modifiers);
            return {
                damageType: group.damageType,
                typeLabel: group.typeLabel,
                typeTotalLabel: `${group.typeLabel} ${totalLabel}`,
                typeIcon: group.typeIcon,
                typeColor: group.typeColor,
                baseDie: sortedDice[0] ?? null,
                diceRows: sortedDice,
                modifiers: sortedMods,
                sectionTotal: group.sectionTotal
            };
        });

        const grandTotal = damageRolls.reduce((sum, r) => sum + Math.max(0, Number(r.total ?? 0)), 0);

        const rendered = await foundry.applications.handlebars.renderTemplate(
            "modules/niks-dnd5e-tweaks/templates/chat/roll-breakdown-details.hbs",
            {
                isDamageCard: true,
                sections,
                hasMultipleSections: sections.length > 1,
                total: grandTotal,
                totalLabel
            }
        );

        return rendered;
    } catch (err) {
        console.error("Nik's DnD5e Tweaks | Error enhancing damage chat message breakdown:", err);
        return null;
    }
}

/**
 * midi-qol's merged card sections: the `.dice-roll` class of each section and the `rollType`
 * midi-qol stores on the rolls shown in it (`options.midi-qol.rollType`).
 */
const MIDI_SECTIONS = [
    { selector: ".midi-attack-roll", rollType: "attack" },
    { selector: ".midi-damage-roll", rollType: "defaultDamage", isDamage: true },
    { selector: ".midi-other-damage-roll", rollType: "otherDamage", isDamage: true }
];

/**
 * Show the detailed breakdown in the attack and damage sections of midi-qol's merged card.
 *
 * midi-qol renders those sections with its own tooltip template instead of `roll.getTooltip()`, so
 * the overlay never reached them. Only the content of an existing `.dice-tooltip` is replaced:
 * midi-qol removes the tooltip for players when its settings hide roll details (and dnd5e.renderChatMessage
 * fires after that masking), so nothing hidden comes back. midi-qol's own notes on where
 * advantage and bonuses came from are kept at the top.
 *
 * @param {ChatMessage5e} message
 * @param {HTMLElement} html
 */
export async function enhanceMidiSectionBreakdowns(message, html) {
    if (!isFeatureActive("enableRollBreakdownDetails", "clientEnableRollBreakdownDetails")) return;
    const root = html instanceof HTMLElement ? html : html?.[0];
    const results = root?.querySelector?.(".midi-results");
    if (!results || !message?.rolls?.length) return;

    // midi-qol prints `roll.formula` with its long labels (3[Strength] + 3[Proficiency]); show our short tags.
    for (const formulaEl of results.querySelectorAll(".dice-roll .dice-formula")) {
        const text = formulaEl.textContent;
        const short = normalizeFormulaLabels(text);
        if (short !== text) formulaEl.textContent = short;
    }

    message._nd5tMidiBreakdowns ??= new Map();
    for (const { selector, rollType, isDamage } of MIDI_SECTIONS) {
        const tooltip = results.querySelector(`.dice-roll${selector} .dice-tooltip`);
        if (!tooltip || tooltip.querySelector(".nd5t-roll-breakdown")) continue;
        const rolls = message.rolls.filter(r => foundry.utils.getProperty(r, "options.midi-qol.rollType") === rollType);
        if (!rolls.length) continue;

        // The card re-renders at every workflow step; reuse the breakdown while its rolls are unchanged.
        const key = `${rollType}:${rolls.map(r => `${r.formula}=${r.total}`).join("|")}`;
        let rendered = message._nd5tMidiBreakdowns.get(key);
        if (rendered === undefined) {
            try {
                if (isDamage) rendered = await _renderDamageBreakdown(message, rolls);
                else {
                    const data = await getDetailedRollBreakdown(rolls[0]);
                    rendered = data ? await foundry.applications.handlebars.renderTemplate(
                        "modules/niks-dnd5e-tweaks/templates/chat/roll-breakdown-details.hbs", data) : null;
                }
            } catch (err) {
                console.error("Nik's DnD5e Tweaks | Error rendering midi-qol section breakdown:", err);
                rendered = null;
            }
            message._nd5tMidiBreakdowns.set(key, rendered);
        }
        if (!rendered) continue;

        const template = document.createElement("template");
        template.innerHTML = rendered;
        const ours = template.content.querySelector(".dice-tooltip");
        if (!ours) continue;
        // Keep midi-qol's formula and attribution notes; its dice parts are what ours replaces.
        const notes = Array.from(tooltip.querySelectorAll(":scope > section.tooltip-part:not(:has(.dice))"));
        ours.prepend(...notes);
        tooltip.replaceWith(ours);
    }
}
